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
     * Ensure the storage directory and file exist with initial seed data
     */
    initStorage() {
        const dir = path.dirname(this.filePath);
        if (!fsSync.existsSync(dir)) {
            fsSync.mkdirSync(dir, { recursive: true });
        }

        if (!fsSync.existsSync(this.filePath)) {
            // Seed sample orders based on the script context
            const seedOrders = [
                {
                    id: 'ORDER_SEED_01',
                    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
                    isAnonymous: false,
                    senderName: 'Lê Hoàng Nam',
                    senderClass: 'Phòng 302 KTX B',
                    senderContact: 'nam.lh@student.edu.vn',
                    recipientTeacher: 'Cô Nguyễn Minh Huệ - Trưởng BQL KTX B-C',
                    letterTitle: 'Lời cảm ơn người mẹ thứ hai tại KTX',
                    letterContent: 'Gửi cô Minh Huệ kính mến! Những ngày đầu mới bước chân vào KTX, chúng em còn bỡ ngỡ và nhớ nhà rất nhiều. Chính sự quan tâm ân cần, từng lời nhắc nhở sinh hoạt của cô đã giúp chúng em cảm nhận KTX thực sự là một mái ấm. Nhân ngày 20/11, chúng em xin kính chúc cô luôn dồi dào sức khỏe và mãi giữ nụ cười đôn hậu!',
                    allowBroadcast: true,
                    songTitle: 'Mong Ước Kỷ Niệm Xưa',
                    songArtist: 'Xuân Phương',
                    songMeaning: 'Bài hát gợi nhắc lại những tháng ngày thanh xuân tươi đẹp và tình cảm ấm áp dưới mái nhà KTX.',
                    bandNote: 'Nhờ ban nhạc CLB Đa Nghệ Đoàn thể hiện bản acoustic thật cảm xúc nhé!',
                    status: 'selected',
                    notes: 'Lá thư số 1 được MC chọn đọc mở màn phần giao lưu'
                },
                {
                    id: 'ORDER_SEED_02',
                    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
                    isAnonymous: true,
                    senderName: 'Một bạn sinh viên giấu tên',
                    senderClass: 'K18 Khoa Công nghệ Thông tin',
                    senderContact: '',
                    recipientTeacher: 'Thầy Trần Văn Dũng - Giảng viên Lập trình',
                    letterTitle: 'Cảm ơn Thầy vì những dòng code và bài học làm người',
                    letterContent: 'Em từng là một sinh viên rất nản lòng khi đối mặt với những môn thuật toán khó nhằn. Thầy không chỉ kiên nhẫn giảng giải từng đoạn code sau giờ học mà còn dạy em cách tư duy và sự kiên trì khi đối diện với thử thách. Chúc thầy luôn nhiệt huyết trên bục giảng!',
                    allowBroadcast: true,
                    songTitle: 'Người Thầy',
                    songArtist: 'Nguyễn Nhất Huy',
                    songMeaning: 'Dành tặng cho sự tận tụy thầm lặng của người thầy đã chắp cánh ước mơ cho chúng em.',
                    bandNote: 'Band chơi đoạn điệp khúc bùng nổ một chút nhé ạ, em cảm ơn rất nhiều!',
                    status: 'pending',
                    notes: 'Ứng viên sáng giá cho thư số 2'
                },
                {
                    id: 'ORDER_SEED_03',
                    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
                    isAnonymous: false,
                    senderName: 'Nguyễn Thảo Nguyên & Tập thể SV KTX C',
                    senderClass: 'K19 KTX C',
                    senderContact: 'thaonguyen.ktx@gmail.com',
                    recipientTeacher: 'Toàn thể các Thầy Cô giáo và Cán bộ Nhà trường',
                    letterTitle: 'Tri ân những người lái đò thầm lặng',
                    letterContent: 'Nhân ngày 20/11, kính chúc tất cả quý thầy cô ngập tràn niềm vui, hạnh phúc và luôn là ngọn hải đăng soi sáng con đường tri thức cho các thế hệ học trò!',
                    allowBroadcast: true,
                    songTitle: 'Bụi Phấn',
                    songArtist: 'Vũ Hoàng - Lê Văn Lộc',
                    songMeaning: 'Giai điệu thân thương không thể thiếu trong ngày 20 tháng 11.',
                    bandNote: 'Mời cả sân trường hòa giọng cùng band nhé!',
                    status: 'pending',
                    notes: ''
                }
            ];

            fsSync.writeFileSync(this.filePath, JSON.stringify(seedOrders, null, 2), 'utf-8');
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
