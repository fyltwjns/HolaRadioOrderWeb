const path = require('path');
require('dotenv').config();

const isVercel = Boolean(process.env.VERCEL);
const redisRestUrl = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '')
    .trim()
    .replace(/\/+$/, '');
const redisRestToken = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '').trim();
const blobReadWriteToken = (process.env.BLOB_READ_WRITE_TOKEN || '').trim();
const hasRemoteStore = Boolean((redisRestUrl && redisRestToken) || blobReadWriteToken);

const defaultDataPath = isVercel
    ? path.join('/tmp', 'orders.json')
    : path.join(__dirname, '../../data/orders.json');

const defaultPerfDataPath = isVercel
    ? path.join('/tmp', 'performances.json')
    : path.join(__dirname, '../../data/performances.json');

const storageDriver = (redisRestUrl && redisRestToken)
    ? 'upstash-redis'
    : (blobReadWriteToken ? 'vercel-blob' : (isVercel ? 'vercel-ephemeral-tmp' : 'local-file'));

if (storageDriver === 'vercel-ephemeral-tmp') {
    console.warn('[Hola Radio] Warning: Running on Vercel without BLOB_READ_WRITE_TOKEN or UPSTASH_REDIS_REST_URL/TOKEN. Submissions use ephemeral /tmp storage.');
}

const appConfig = {
    appName: 'Hola Radio • Số 2: Giáng Sinh Ấm Áp',
    eventTitle: 'Đêm Giao Lưu Âm Nhạc & Hòm Thư Giáng Sinh',
    organizer: 'CLB Nghệ Thuật KTX B,C',
    eventDate: '23/12/2026',
    eventTime: '19h00',
    soundcheckTime: '18h30',
    eventLocation: 'Sân Ký túc xá B - C, Hòa Lạc',
    port: process.env.PORT || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',
    dataPath: defaultDataPath,
    perfDataPath: defaultPerfDataPath,
    isVercel,
    redisRestUrl,
    redisRestToken,
    blobReadWriteToken,
    hasRemoteStore,
    storageDriver,
    adminSecret: process.env.ADMIN_SECRET || '9876'
};

module.exports = appConfig;
