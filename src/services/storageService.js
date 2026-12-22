const path = require('path');
const appConfig = require('../config/appConfig');
const OrderModel = require('../models/orderModel');
const JsonCollectionStore = require('./jsonCollectionStore');

class StorageService {
    constructor() {
        this.store = new JsonCollectionStore({
            Model: OrderModel,
            filePath: appConfig.dataPath,
            seedPath: path.join(__dirname, '../../data/orders.json'),
            redisKey: 'hola_radio:orders',
            redisUrl: appConfig.redisRestUrl,
            redisToken: appConfig.redisRestToken,
            blobPrefix: 'orders/',
            blobToken: appConfig.blobReadWriteToken
        });
        this.filePath = this.store.filePath;
    }

    async getAllOrders() {
        return this.store.getAll();
    }

    async getOrderById(id) {
        return this.store.getById(id);
    }

    async addOrder(orderData) {
        return this.store.add(orderData);
    }

    async updateOrder(id, updates = {}) {
        return this.store.update(id, (existing) => {
            if (updates.status !== undefined) existing.status = updates.status;
            if (updates.notes !== undefined) existing.notes = updates.notes;
        });
    }

    async deleteOrder(id) {
        return this.store.delete(id);
    }

    async getPublicSummary() {
        return {
            total: await this.store.getCount()
        };
    }

    async getStatistics() {
        const orders = await this.getAllOrders();
        return {
            total: orders.length,
            pending: orders.filter(o => o.status === 'pending').length,
            selected: orders.filter(o => o.status === 'selected').length,
            played: orders.filter(o => o.status === 'played').length,
            broadcastable: orders.filter(o => o.allowBroadcast).length,
            recentSongs: orders.slice(0, 5).map(o => ({
                songTitle: o.songTitle,
                songArtist: o.songArtist,
                sender: o.senderName,
                recipient: o.recipientTeacher
            }))
        };
    }
}

module.exports = new StorageService();
