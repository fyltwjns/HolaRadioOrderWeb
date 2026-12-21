const path = require('path');
require('dotenv').config();

const isVercel = Boolean(process.env.VERCEL);
const defaultDataPath = isVercel 
    ? path.join('/tmp', 'orders.json') 
    : path.join(__dirname, '../../data/orders.json');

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
    isVercel,
    adminSecret: process.env.ADMIN_SECRET || 'holaradio2012'
};

module.exports = appConfig;
