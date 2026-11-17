const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');
const PerformanceModel = require('../models/performanceModel');

class PerformanceStorageService {
    constructor() {
        const isVercel = Boolean(process.env.VERCEL);
        this.filePath = isVercel
            ? path.join('/tmp', 'performances.json')
            : path.join(__dirname, '../../data/performances.json');
        this.initStorage();
    }

    /**
     * Ensure storage directory and file exist
     */
    initStorage() {
        try {
            const dir = path.dirname(this.filePath);
            if (!fsSync.existsSync(dir)) {
                fsSync.mkdirSync(dir, { recursive: true });
            }

            if (!fsSync.existsSync(this.filePath)) {
                const seedPath = path.join(__dirname, '../../data/performances.json');
                let initialData = '[]';
                if (fsSync.existsSync(seedPath)) {
                    initialData = fsSync.readFileSync(seedPath, 'utf-8');
                }
                fsSync.writeFileSync(this.filePath, initialData, 'utf-8');
            }
        } catch (err) {
            console.error('Error initializing performance storage:', err);
        }
    }

    /**
     * Get all performance registrations
     * @returns {Promise<PerformanceModel[]>}
     */
    async getAllPerformances() {
        try {
            const data = await fs.readFile(this.filePath, 'utf-8');
            const parsed = JSON.parse(data);
            return parsed.map(item => new PerformanceModel(item)).reverse(); // Latest first
        } catch (error) {
            console.error('Error reading performances:', error);
            return [];
        }
    }

    /**
     * Get performance by ID
     * @param {string} id 
     * @returns {Promise<PerformanceModel|null>}
     */
    async getPerformanceById(id) {
        const list = await this.getAllPerformances();
        return list.find(p => p.id === id) || null;
    }

    /**
     * Add new performance registration
     * @param {Object} data 
     * @returns {Promise<PerformanceModel>}
     */
    async addPerformance(data) {
        const instance = new PerformanceModel(data);
        const list = await this.getAllPerformances();
        const chronological = list.reverse();
        chronological.push(instance);

        await fs.writeFile(this.filePath, JSON.stringify(chronological, null, 2), 'utf-8');
        return instance;
    }

    /**
     * Update performance status, scheduledTime, or notes
     * @param {string} id 
     * @param {Object} updates 
     * @returns {Promise<PerformanceModel|null>}
     */
    async updatePerformance(id, updates = {}) {
        const list = await this.getAllPerformances();
        const chronological = list.reverse();
        const index = chronological.findIndex(p => p.id === id);

        if (index === -1) return null;

        const item = chronological[index];
        if (updates.status !== undefined) item.status = updates.status;
        if (updates.scheduledTime !== undefined) item.scheduledTime = updates.scheduledTime;
        if (updates.adminNotes !== undefined) item.adminNotes = updates.adminNotes;

        await fs.writeFile(this.filePath, JSON.stringify(chronological, null, 2), 'utf-8');
        return item;
    }

    /**
     * Delete performance
     * @param {string} id 
     * @returns {Promise<boolean>}
     */
    async deletePerformance(id) {
        const list = await this.getAllPerformances();
        const chronological = list.reverse();
        const filtered = chronological.filter(p => p.id !== id);

        if (filtered.length === chronological.length) return false;

        await fs.writeFile(this.filePath, JSON.stringify(filtered, null, 2), 'utf-8');
        return true;
    }

    /**
     * Get statistics
     */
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
