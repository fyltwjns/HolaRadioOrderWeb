const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');
const appConfig = require('../config/appConfig');
const OrderModel = require('../models/orderModel');

class StorageService {
    constructor() {
        this.filePath = appConfig.dataPath;
        this.initStorage();
    }

    /**
     * Ensure the storage directory and file exist (clean production state)
     */
    initStorage() {
        try {
            const dir = path.dirname(this.filePath);
            if (!fsSync.existsSync(dir)) {
                fsSync.mkdirSync(dir, { recursive: true });
            }

            if (!fsSync.existsSync(this.filePath)) {
                const seedPath = path.join(__dirname, '../../data/orders.json');
                let initialData = '[]';
                if (fsSync.existsSync(seedPath)) {
                    initialData = fsSync.readFileSync(seedPath, 'utf-8');
                }
                fsSync.writeFileSync(this.filePath, initialData, 'utf-8');
            }
        } catch (err) {
            console.error('Error initializing storage:', err);
        }
    }

    /**
     * Get all orders
     * @returns {Promise<OrderModel[]>}
     */
    async getAllOrders() {
        try {
            const data = await fs.readFile(this.filePath, 'utf-8');
            const parsed = JSON.parse(data);
            return parsed.map(item => new OrderModel(item)).reverse(); // Latest first
        } catch (error) {
            console.error('Error reading orders from file:', error);
            return [];
        }
    }

    /**
     * Get order by ID
     * @param {string} id 
     * @returns {Promise<OrderModel|null>}
     */
    async getOrderById(id) {
        const orders = await this.getAllOrders();
        return orders.find(o => o.id === id) || null;
    }

    /**
     * Add a new order
     * @param {OrderModel} order 
     * @returns {Promise<OrderModel>}
     */
    async addOrder(orderData) {
        const order = new OrderModel(orderData);
        const orders = await this.getAllOrders();
        // Since getAllOrders returns reversed, restore original chronological order before saving
        const chronological = orders.reverse();
        chronological.push(order);

        await fs.writeFile(this.filePath, JSON.stringify(chronological, null, 2), 'utf-8');
        return order;
    }

    /**
     * Update order status or notes
     * @param {string} id 
     * @param {Object} updates 
     * @returns {Promise<OrderModel|null>}
     */
    async updateOrder(id, updates = {}) {
        const orders = await this.getAllOrders();
        const chronological = orders.reverse();
        const index = chronological.findIndex(o => o.id === id);

        if (index === -1) {
            return null;
        }

        const existing = chronological[index];
        if (updates.status !== undefined) existing.status = updates.status;
        if (updates.notes !== undefined) existing.notes = updates.notes;

        await fs.writeFile(this.filePath, JSON.stringify(chronological, null, 2), 'utf-8');
        return existing;
    }

    /**
     * Delete an order
     * @param {string} id 
     * @returns {Promise<boolean>}
     */
    async deleteOrder(id) {
        const orders = await this.getAllOrders();
        const chronological = orders.reverse();
        const filtered = chronological.filter(o => o.id !== id);

        if (filtered.length === chronological.length) {
            return false;
        }

        await fs.writeFile(this.filePath, JSON.stringify(filtered, null, 2), 'utf-8');
        return true;
    }

    /**
     * Get statistics summary
     */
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
