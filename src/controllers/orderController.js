const storageService = require('../services/storageService');
const OrderModel = require('../models/orderModel');
const appConfig = require('../config/appConfig');

const POPULAR_TEACHER_SONGS = [
    { title: 'Mong Ước Kỷ Niệm Xưa', artist: 'Xuân Phương', tag: 'Kỷ niệm mái trường' },
    { title: 'Bụi Phấn', artist: 'Vũ Hoàng - Lê Văn Lộc', tag: 'Tri ân kinh điển' },
    { title: 'Người Thầy', artist: 'Nguyễn Nhất Huy', tag: 'Xúc động' },
    { title: 'Bài Học Đầu Tiên', artist: 'Trương Xuân Mẫn', tag: 'Tuổi thơ' },
    { title: 'Khi Tóc Thầy Bạc Trắng', artist: 'Trần Đức', tag: 'Biết ơn sâu sắc' },
    { title: 'Nhớ Ơn Thầy Cô', artist: 'Nguyễn Ngọc Thiện', tag: 'Rộn ràng' },
    { title: 'Con Đường Đến Trường', artist: 'Nguyễn Ngọc Thiện', tag: 'Thanh xuân KTX' },
    { title: 'Thời Học Sinh', artist: 'Vũ Ngọc Bích', tag: 'Ký ức bạn bè' }
];

class OrderController {
    /**
     * Render the main landing page with Hero section and Order Form
     */
    async renderIndex(req, res) {
        try {
            const stats = await storageService.getStatistics();
            res.render('index', {
                pageTitle: `${appConfig.appName} - Gửi Tâm Thư & Order Bài Hát`,
                config: appConfig,
                popularSongs: POPULAR_TEACHER_SONGS,
                stats,
                formData: {},
                errors: []
            });
        } catch (error) {
            console.error('Error rendering index:', error);
            res.status(500).send('Đã xảy ra lỗi máy chủ. Vui lòng thử lại sau.');
        }
    }

    /**
     * Handle form submission (HTML Form and AJAX JSON support)
     */
    async submitOrder(req, res) {
        try {
            const orderInstance = new OrderModel(req.body);
            const validation = orderInstance.validate();

            const isAjax = req.xhr || req.headers.accept?.indexOf('json') > -1 || req.headers['content-type']?.includes('application/json');

            if (!validation.isValid) {
                if (isAjax) {
                    return res.status(400).json({
                        success: false,
                        errors: validation.errors
                    });
                }
                const stats = await storageService.getStatistics();
                return res.status(400).render('index', {
                    pageTitle: `${appConfig.appName} - Gửi Tâm Thư & Order Bài Hát`,
                    config: appConfig,
                    popularSongs: POPULAR_TEACHER_SONGS,
                    stats,
                    formData: req.body,
                    errors: validation.errors
                });
            }

            const savedOrder = await storageService.addOrder(orderInstance);

            if (isAjax) {
                return res.status(201).json({
                    success: true,
                    message: 'Tâm thư và bài hát đã được gửi thành công đến BTC Hola Radio!',
                    orderId: savedOrder.id,
                    redirectUrl: `/thank-you?id=${savedOrder.id}`
                });
            }

            // Normal form submit redirects to thank-you page
            res.redirect(`/thank-you?id=${savedOrder.id}`);
        } catch (error) {
            console.error('Error submitting order:', error);
            if (req.xhr) {
                return res.status(500).json({ success: false, errors: ['Đã có lỗi xảy ra khi lưu đơn. Vui lòng thử lại.'] });
            }
            res.status(500).send('Đã xảy ra lỗi khi xử lý gửi thư.');
        }
    }

    /**
     * Render Thank You confirmation page
     */
    async renderThankYou(req, res) {
        try {
            const orderId = req.query.id;
            let order = null;
            if (orderId) {
                order = await storageService.getOrderById(orderId);
            }

            res.render('thank-you', {
                pageTitle: 'Cảm Ơn Bạn Đã Gửi Tâm Thư | Hola Radio',
                config: appConfig,
                order
            });
        } catch (error) {
            console.error('Error rendering thank-you page:', error);
            res.redirect('/');
        }
    }

    /**
     * Public stats endpoint for dynamic counters
     */
    async getStats(req, res) {
        try {
            const stats = await storageService.getStatistics();
            res.json(stats);
        } catch (error) {
            res.status(500).json({ error: 'Failed to fetch stats' });
        }
    }
}

module.exports = new OrderController();
