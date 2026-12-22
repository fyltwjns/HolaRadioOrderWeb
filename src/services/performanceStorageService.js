const path = require('path');
const appConfig = require('../config/appConfig');
const PerformanceModel = require('../models/performanceModel');
const JsonCollectionStore = require('./jsonCollectionStore');

class PerformanceStorageService {
    constructor() {
        this.store = new JsonCollectionStore({
            Model: PerformanceModel,
            filePath: appConfig.perfDataPath,
            seedPath: path.join(__dirname, '../../data/performances.json'),
            redisKey: 'hola_radio:performances',
            redisUrl: appConfig.redisRestUrl,
            redisToken: appConfig.redisRestToken,
            blobPrefix: 'performances/',
            blobToken: appConfig.blobReadWriteToken
        });
        this.filePath = this.store.filePath;
    }

    async getAllPerformances() {
        return this.store.getAll();
    }

    async getPerformanceById(id) {
        return this.store.getById(id);
    }

    async addPerformance(data) {
        return this.store.add(data);
    }

    async updatePerformance(id, updates = {}) {
        return this.store.update(id, (item) => {
            if (updates.status !== undefined) item.status = updates.status;
            if (updates.scheduledTime !== undefined) item.scheduledTime = updates.scheduledTime;
            if (updates.adminNotes !== undefined) item.adminNotes = updates.adminNotes;
        });
    }

    async deletePerformance(id) {
        return this.store.delete(id);
    }

    async getPublicSummary() {
        return {
            total: await this.store.getCount()
        };
    }

    async getStatistics() {
        const list = await this.getAllPerformances();
        return {
            total: list.length,
            pending: list.filter(p => p.status === 'pending').length,
            approved: list.filter(p => p.status === 'approved').length,
            completed: list.filter(p => p.status === 'completed').length
        };
    }
}

module.exports = new PerformanceStorageService();
