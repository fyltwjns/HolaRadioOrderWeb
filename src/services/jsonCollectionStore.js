const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');

/**
 * Shared persistent collection store supporting:
 * 1) Upstash Redis / Vercel KV REST API (atomic hash per record ID for Vercel serverless)
 * 2) Local JSON file storage with async write-queue serialization (for local/VPS usage)
 */
class JsonCollectionStore {
    constructor({
        Model,
        filePath,
        seedPath,
        redisKey,
        redisUrl = '',
        redisToken = '',
        fetchImpl = global.fetch
    }) {
        this.Model = Model;
        this.filePath = filePath;
        this.seedPath = seedPath;
        this.redisKey = redisKey;
        this.redisUrl = String(redisUrl || '').trim().replace(/\/+$/, '');
        this.redisToken = String(redisToken || '').trim();
        this.fetchImpl = fetchImpl;
        this.driver = (this.redisUrl && this.redisToken) ? 'upstash-redis' : 'local-file';
        this._writeChain = Promise.resolve();

        if (this.driver === 'local-file' && this.filePath) {
            this._initFileStorage();
        }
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

        return models.sort((a, b) => {
            const ta = Date.parse(a.createdAt || '') || 0;
            const tb = Date.parse(b.createdAt || '') || 0;
            if (tb !== ta) return tb - ta;
            return String(b.id || '').localeCompare(String(a.id || ''));
        });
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

    async getAll() {
        if (this.driver === 'upstash-redis') {
            const result = await this._redisCommand(['HGETALL', this.redisKey]);
            return this._instantiateAndSortNewestFirst(this._parseHashValues(result));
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

        const chronological = await this._readLocalChronological();
        return chronological.find(item => item.id === id) || null;
    }

    async add(data) {
        const instance = new this.Model(data);

        if (this.driver === 'upstash-redis') {
            await this._redisCommand(['HSET', this.redisKey, instance.id, JSON.stringify(instance)]);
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
