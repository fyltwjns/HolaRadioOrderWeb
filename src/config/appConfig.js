const path = require('path');
require('dotenv').config();

const appConfig = {
    appName: 'Hola Radio - Tri Ân Thầy Cô 20/11',
    eventTitle: 'Đêm Giao Lưu Âm Nhạc & Tri Ân Thầy Cô',
    organizer: 'CLB Nghệ thuật Đa Nghệ Đoàn - CLB Âm nhạc KTX B-C',
    eventDate: '17/11/2026',
    eventLocation: 'Sân Ký túc xá B - C, Hòa Lạc',
    port: process.env.PORT || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',
    dataPath: path.join(__dirname, '../../data/orders.json'),
    adminSecret: process.env.ADMIN_SECRET || 'holaradio2011'
};

module.exports = appConfig;
