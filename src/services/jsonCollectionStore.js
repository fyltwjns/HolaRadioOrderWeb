const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');

const BLOB_COUNT_CACHE_TTL_MS = 10_000;

/**
 * Shared persistent collection store supporting:
 * 1) Upstash Redis / Vercel KV REST API (atomic hash per record ID)
 * 2) Vercel Private Blob store (@vercel/blob with access: 'private', useCache: false)
 * 3) Local JSON file storage with async write-queue serialization
 */
class JsonCollectionStore {
    constructor({
        Model,
        filePath,
        seedPath,
        redisKey,
        redisUrl = '',
        redisToken = '',
        fetchImpl = global.fetch,
        blobPrefix = '',
        blobToken = '',
        blobClient = null
    }) {
        this.Model = Model;
        this.filePath = filePath;
        this.seedPath = seedPath;
        this.redisKey = redisKey;
        this.redisUrl = String(redisUrl || '').trim().replace(/\/+$/, '');
        this.redisToken = String(redisToken || '').trim();
        this.fetchImpl = fetchImpl;
        this.blobPrefix = String(blobPrefix || '');
        this.blobToken = String(blobToken || '').trim();
        this._blobClient = blobClient;
        this._writeChain = Promise.resolve();
        this._blobItemCache = new Map();
        this._blobCountCache = { value: null, expiresAt: 0 };

        if (this.redisUrl && this.redisToken) {
            this.driver = 'upstash-redis';
        } else if (this.blobToken && this.blobPrefix) {
            this.driver = 'vercel-blob';
        } else {
            this.driver = 'local-file';
            if (this.filePath) {
                this._initFileStorage();
            }
        }
    }

    _getBlobSdk() {
        if (!this._blobClient) {
            this._blobClient = require('@vercel/blob');
        }
        return this._blobClient;
    }

    _blobPathname(id) {
        return `${this.blobPrefix}${id}.json`;
    }

    _blobTag(meta) {
        return `${meta?.etag || ''}:${meta?.uploadedAt || ''}`;
    }

    _invalidateBlobCount() {
        this._blobCountCache = { value: null, expiresAt: 0 };
    }

    _initFileStorage() {
        try {
            const dir = path.dirname(this.filePath);
            if (!fsSync.existsSync(dir)) {
                fsSync.mkdirSync(dir, { recursive: true });
            }

            if (!fsSync.existsSync(this.filePath)) {
                let initialData = '[]';
                if (this.seedPath && fsSync.existsSync(this.seedPath)) {
                    initialData = fsSync.readFileSync(this.seedPath, 'utf-8');
                }
                fsSync.writeFileSync(this.filePath, initialData, 'utf-8');
            }
        } catch (err) {
            console.error(`Error initializing storage at ${this.filePath}:`, err);
        }
    }

    _enqueueFileWrite(task) {
        const next = this._writeChain.then(task, task);
        this._writeChain = next.catch(() => {});
        return next;
    }

    async _redisCommand(command) {
        if (typeof this.fetchImpl !== 'function') {
            throw new Error('Global fetch is unavailable for Upstash Redis REST requests.');
        }

        const res = await this.fetchImpl(this.redisUrl, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${this.redisToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(command)
        });

        if (!res.ok) {
            throw new Error(`Upstash Redis HTTP ${res.status}`);
        }

        const payload = await res.json();
        if (payload && payload.error) {
            throw new Error(`Upstash Redis error: ${payload.error}`);
        }
        return payload ? payload.result : null;
    }

    _parseHashValues(result) {
        const items = [];
        if (!result) return items;

        if (Array.isArray(result)) {
            for (let i = 1; i < result.length; i += 2) {
                items.push(result[i]);
            }
            return items;
        }

        if (typeof result === 'object') {
            return Object.values(result);
        }

        return items;
    }

    _sortNewestFirst(models) {
        return models.sort((a, b) => {
            const ta = Date.parse(a.createdAt || '') || 0;
            const tb = Date.parse(b.createdAt || '') || 0;
            if (tb !== ta) return tb - ta;
            return String(b.id || '').localeCompare(String(a.id || ''));
        });
    }

    _instantiateAndSortNewestFirst(rawItems) {
        const models = [];
        for (const raw of rawItems) {
            try {
                const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
                if (obj && typeof obj === 'object') {
                    models.push(new this.Model(obj));
                }
            } catch (err) {
                console.error('Skipping corrupted record:', err);
            }
        }
        return this._sortNewestFirst(models);
    }

    async _listAllBlobMeta() {
        const sdk = this._getBlobSdk();
        const metas = [];
        let cursor;
        do {
            const page = await sdk.list({
                prefix: this.blobPrefix,
                limit: 1000,
                cursor,
                token: this.blobToken
            });
            for (const blob of page.blobs || []) {
                if (blob.pathname && blob.pathname.endsWith('.json')) {
                    metas.push(blob);
                }
            }
            cursor = page.hasMore ? page.cursor : undefined;
        } while (cursor);
        return metas;
    }

    async _readPrivateBlob(pathname) {
        const sdk = this._getBlobSdk();
        try {
            const result = await sdk.get(pathname, {
                access: 'private',
                useCache: false,
                token: this.blobToken
            });
            if (!result || result.statusCode !== 200 || !result.stream) {
                return null;
            }
            const parsed = await new Response(result.stream).json();
            return new this.Model(parsed);
        } catch (err) {
            if (err && (err.name === 'BlobNotFoundError' || err.statusCode === 404)) {
                return null;
            }
            throw err;
        }
    }

    async _readLocalChronological() {
        try {
            const data = await fs.readFile(this.filePath, 'utf-8');
            const parsed = JSON.parse(data);
            return Array.isArray(parsed) ? parsed.map(item => new this.Model(item)) : [];
        } catch (err) {
            console.error(`Error reading ${this.filePath}:`, err);
            return [];
        }
    }

    async _writeLocalChronological(items) {
        await fs.writeFile(this.filePath, JSON.stringify(items, null, 2), 'utf-8');
    }

    async getCount() {
        if (this.driver === 'vercel-blob') {
            if (this._blobCountCache.value !== null && Date.now() < this._blobCountCache.expiresAt) {
                return this._blobCountCache.value;
            }
            const metas = await this._listAllBlobMeta();
            this._blobCountCache = {
                value: metas.length,
                expiresAt: Date.now() + BLOB_COUNT_CACHE_TTL_MS
            };
            return metas.length;
        }

        if (this.driver === 'upstash-redis') {
            const count = await this._redisCommand(['HLEN', this.redisKey]);
            return Number(count) || 0;
        }

        const chronological = await this._readLocalChronological();
        return chronological.length;
    }

    async getAll() {
        if (this.driver === 'upstash-redis') {
            const result = await this._redisCommand(['HGETALL', this.redisKey]);
            return this._instantiateAndSortNewestFirst(this._parseHashValues(result));
        }

        if (this.driver === 'vercel-blob') {
            const metas = await this._listAllBlobMeta();
            this._blobCountCache = {
                value: metas.length,
                expiresAt: Date.now() + BLOB_COUNT_CACHE_TTL_MS
            };

            const activePaths = new Set(metas.map(m => m.pathname));
            for (const cachedPath of this._blobItemCache.keys()) {
                if (!activePaths.has(cachedPath)) {
                    this._blobItemCache.delete(cachedPath);
                }
            }

            const models = [];
            const batchSize = 10;
            for (let i = 0; i < metas.length; i += batchSize) {
                const slice = metas.slice(i, i + batchSize);
                const resolved = await Promise.all(slice.map(async (meta) => {
                    const tag = this._blobTag(meta);
                    const cached = this._blobItemCache.get(meta.pathname);
                    if (cached && cached.tag === tag) {
                        return cached.model;
                    }
                    const model = await this._readPrivateBlob(meta.pathname);
                    if (model) {
                        this._blobItemCache.set(meta.pathname, { tag, model });
                    }
                    return model;
                }));
                for (const item of resolved) {
                    if (item) models.push(item);
                }
            }

            return this._sortNewestFirst(models);
        }

        const chronological = await this._readLocalChronological();
        return [...chronological].reverse();
    }

    async getById(id) {
        if (!id) return null;

        if (this.driver === 'upstash-redis') {
            const raw = await this._redisCommand(['HGET', this.redisKey, String(id)]);
            if (!raw) return null;
            const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
            return new this.Model(parsed);
        }

        if (this.driver === 'vercel-blob') {
            const pathname = this._blobPathname(id);
            const cached = this._blobItemCache.get(pathname);
            if (cached && cached.model) {
                return cached.model;
            }
            const model = await this._readPrivateBlob(pathname);
            if (model) {
                this._blobItemCache.set(pathname, { tag: '', model });
            }
            return model;
        }

        const chronological = await this._readLocalChronological();
        return chronological.find(item => item.id === id) || null;
    }

    async add(data) {
        const instance = new this.Model(data);

        if (this.driver === 'upstash-redis') {
            await this._redisCommand(['HSET', this.redisKey, instance.id, JSON.stringify(instance)]);
            return instance;
        }

        if (this.driver === 'vercel-blob') {
            const sdk = this._getBlobSdk();
            const pathname = this._blobPathname(instance.id);
            const uploaded = await sdk.put(pathname, JSON.stringify(instance), {
                access: 'private',
                contentType: 'application/json',
                addRandomSuffix: false,
                allowOverwrite: true,
                token: this.blobToken
            });
            this._blobItemCache.set(pathname, { tag: this._blobTag(uploaded), model: instance });
            this._invalidateBlobCount();
            return instance;
        }

        return this._enqueueFileWrite(async () => {
            const chronological = await this._readLocalChronological();
            chronological.push(instance);
            await this._writeLocalChronological(chronological);
            return instance;
        });
    }

    async update(id, mutator) {
        if (!id) return null;

        if (this.driver === 'upstash-redis') {
            const existing = await this.getById(id);
            if (!existing) return null;
            mutator(existing);
            await this._redisCommand(['HSET', this.redisKey, existing.id, JSON.stringify(existing)]);
            return existing;
        }

        if (this.driver === 'vercel-blob') {
            const pathname = this._blobPathname(id);
            const existing = await this._readPrivateBlob(pathname);
            if (!existing) return null;
            mutator(existing);
            const sdk = this._getBlobSdk();
            const uploaded = await sdk.put(pathname, JSON.stringify(existing), {
                access: 'private',
                contentType: 'application/json',
                addRandomSuffix: false,
                allowOverwrite: true,
                token: this.blobToken
            });
            this._blobItemCache.set(pathname, { tag: this._blobTag(uploaded), model: existing });
            return existing;
        }

        return this._enqueueFileWrite(async () => {
            const chronological = await this._readLocalChronological();
            const index = chronological.findIndex(item => item.id === id);
            if (index === -1) return null;

            const existing = chronological[index];
            mutator(existing);
            await this._writeLocalChronological(chronological);
            return existing;
        });
    }

    async delete(id) {
        if (!id) return false;

        if (this.driver === 'upstash-redis') {
            const removed = await this._redisCommand(['HDEL', this.redisKey, String(id)]);
            return Number(removed) > 0;
        }

        if (this.driver === 'vercel-blob') {
            const pathname = this._blobPathname(id);
            const existing = await this._readPrivateBlob(pathname);
            if (!existing) return false;
            const sdk = this._getBlobSdk();
            await sdk.del(pathname, { token: this.blobToken });
            this._blobItemCache.delete(pathname);
            this._invalidateBlobCount();
            return true;
        }

        return this._enqueueFileWrite(async () => {
            const chronological = await this._readLocalChronological();
            const filtered = chronological.filter(item => item.id !== id);
            if (filtered.length === chronological.length) return false;
            await this._writeLocalChronological(filtered);
            return true;
        });
    }
}

module.exports = JsonCollectionStore;
