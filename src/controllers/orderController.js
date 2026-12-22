const storageService = require('../services/storageService');
const performanceStorageService = require('../services/performanceStorageService');
const OrderModel = require('../models/orderModel');
const PerformanceModel = require('../models/performanceModel');
const appConfig = require('../config/appConfig');
const { getPerformanceTypeLabel } = require('../utils/helpers');

const POPULAR_CHRISTMAS_SONGS = [
    { title: 'Last Christmas', artist: 'Wham! (Acoustic Cover)', tag: 'Kinh điển Noel' },
    { title: 'All I Want For Christmas Is You', artist: 'Mariah Carey', tag: 'Rộn ràng Giáng Sinh' },
    { title: 'Mistletoe', artist: 'Justin Bieber', tag: 'Ngọt ngào Acoustic' },
    { title: 'Hai Mùa Noel', artist: 'Nguyễn Vũ', tag: 'Hoài niệm ấm áp' },
    { title: 'Snowman', artist: 'Sia', tag: 'Lãng mạn mùa đông' },
    { title: 'Gió Đông', artist: 'Phạm Toàn Thắng', tag: 'Tâm trạng KTX' },
    { title: 'Jingle Bell Rock', artist: 'Bobby Helms', tag: 'Sôi động sân khấu' },
    { title: 'Giáng Sinh An Lành', artist: 'Acoustic KTX B,C', tag: 'Quây quần bạn bè' }
];

class OrderController {
    /**
     * Render the main landing page with Hero section, Order Form & Performance Form
     */
    async renderIndex(req, res) {
        try {
            res.set?.('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            const [stats, perfStats] = await Promise.all([
                storageService.getPublicSummary(),
                performanceStorageService.getPublicSummary()
            ]);

            res.render('index', {
                pageTitle: `${appConfig.appName} - Gửi Tâm Thư & Đăng Ký Giao Lưu Âm Nhạc`,
                config: appConfig,
                popularSongs: POPULAR_CHRISTMAS_SONGS,
                stats,
                perfStats,
                activeTab: req.query?.tab || 'order',
                formData: {},
                perfFormData: {},
                errors: [],
                perfErrors: []
            });
        } catch (error) {
            console.error('Error rendering index:', error);
            res.status(500).send('Đã xảy ra lỗi máy chủ. Vui lòng thử lại sau.');
        }
    }

    /**
     * Handle order submission (HTML Form and AJAX JSON support)
     */
    async submitOrder(req, res) {
        try {
            const orderInstance = new OrderModel(req.body);
            const validation = orderInstance.validate();
            const wantPerform = Boolean(req.body.wantPerform === true || req.body.wantPerform === 'true' || req.body.wantPerform === 'on');

            let perfInstance = null;
            const combinedErrors = [...validation.errors];

            if (wantPerform) {
                const resolvedPerformerName = (req.body.perfPerformerName || '').trim()
                    || (!orderInstance.isAnonymous ? orderInstance.senderName : '');
                const resolvedContact = (req.body.perfPerformerContact || '').trim()
                    || (req.body.senderContact || '').trim();
                const resolvedSongTitle = (req.body.perfSongTitle || '').trim()
                    || orderInstance.songTitle;
                const resolvedSongArtist = (req.body.perfSongArtist || '').trim()
                    || ((req.body.perfSongTitle || '').trim() ? '' : orderInstance.songArtist);

                perfInstance = new PerformanceModel({
                    performerName: resolvedPerformerName,
                    performerClass: req.body.senderClass || '',
                    performerContact: resolvedContact,
                    memberCount: req.body.perfMemberCount || 'solo',
                    songTitle: resolvedSongTitle,
                    songArtist: resolvedSongArtist,
                    performanceType: req.body.perfPerformanceType || 'acoustic',
                    techRequest: req.body.perfTechRequest || '',
                    sampleLink: req.body.perfSampleLink || '',
                    note: req.body.perfNote || ''
                });
                const perfValidation = perfInstance.validate();
                if (!perfValidation.isValid) {
                    combinedErrors.push(...perfValidation.errors);
                }
            }

            const isAjax = req.xhr || req.headers.accept?.indexOf('json') > -1 || req.headers['content-type']?.includes('application/json');

            if (combinedErrors.length > 0) {
                if (isAjax) {
                    return res.status(400).json({
                        success: false,
                        errors: combinedErrors
                    });
                }
                const stats = await storageService.getStatistics();
                const perfStats = await performanceStorageService.getStatistics();
                return res.status(400).render('index', {
                    pageTitle: `${appConfig.appName} - Gửi Tâm Thư & Order Bài Hát`,
                    config: appConfig,
                    popularSongs: POPULAR_CHRISTMAS_SONGS,
                    stats,
                    perfStats,
                    activeTab: 'order',
                    formData: req.body,
                    perfFormData: {},
                    errors: combinedErrors,
                    perfErrors: []
                });
            }

            const savedOrder = await storageService.addOrder(orderInstance);
            let savedPerf = null;
            if (wantPerform && perfInstance) {
                savedPerf = await performanceStorageService.addPerformance(perfInstance);
            }

            const redirectUrl = savedPerf
                ? `/thank-you?id=${savedOrder.id}&perfId=${savedPerf.id}&type=order`
                : `/thank-you?id=${savedOrder.id}&type=order`;

            if (isAjax) {
                return res.status(201).json({
                    success: true,
                    message: savedPerf
                        ? 'Gửi tâm thư và đăng ký giao lưu sân khấu thành công!'
                        : 'Tâm thư và bài hát đã được gửi thành công đến BTC Hola Radio!',
                    orderId: savedOrder.id,
                    perfId: savedPerf ? savedPerf.id : undefined,
                    redirectUrl
                });
            }

            res.redirect(redirectUrl);
        } catch (error) {
            console.error('Error submitting order:', error);
            if (req.xhr) {
                return res.status(500).json({ success: false, errors: ['Đã có lỗi xảy ra khi lưu đơn. Vui lòng thử lại.'] });
            }
            res.status(500).send('Đã xảy ra lỗi khi xử lý gửi thư.');
        }
    }

    /**
     * Handle performance registration submission
     */
    async submitPerformance(req, res) {
        try {
            const perfInstance = new PerformanceModel(req.body);
            const validation = perfInstance.validate();

            const isAjax = req.xhr || req.headers.accept?.indexOf('json') > -1 || req.headers['content-type']?.includes('application/json');

            if (!validation.isValid) {
                if (isAjax) {
                    return res.status(400).json({
                        success: false,
                        errors: validation.errors
                    });
                }
                const stats = await storageService.getStatistics();
                const perfStats = await performanceStorageService.getStatistics();
                return res.status(400).render('index', {
                    pageTitle: `${appConfig.appName} - Đăng Ký Giao Lưu Âm Nhạc`,
                    config: appConfig,
                    popularSongs: POPULAR_CHRISTMAS_SONGS,
                    stats,
                    perfStats,
                    activeTab: 'performance',
                    formData: {},
                    perfFormData: req.body,
                    errors: [],
                    perfErrors: validation.errors
                });
            }

            const savedPerf = await performanceStorageService.addPerformance(perfInstance);

            if (isAjax) {
                return res.status(201).json({
                    success: true,
                    message: 'Đăng ký tiết mục giao lưu thành công! BTC sẽ liên hệ bạn để soundcheck.',
                    perfId: savedPerf.id,
                    redirectUrl: `/thank-you?id=${savedPerf.id}&type=performance`
                });
            }

            res.redirect(`/thank-you?id=${savedPerf.id}&type=performance`);
        } catch (error) {
            console.error('Error submitting performance:', error);
            if (req.xhr) {
                return res.status(500).json({ success: false, errors: ['Đã có lỗi xảy ra khi gửi đăng ký. Vui lòng thử lại.'] });
            }
            res.status(500).send('Đã xảy ra lỗi khi xử lý đăng ký giao lưu.');
        }
    }

    /**
     * Render Thank You confirmation page
     */
    async renderThankYou(req, res) {
        try {
            const { id, perfId, type } = req.query || {};
            let order = null;
            let performance = null;

            if (type === 'performance' && id) {
                performance = await performanceStorageService.getPerformanceById(id);
            } else {
                if (id) {
                    order = await storageService.getOrderById(id);
                }
                if (perfId) {
                    performance = await performanceStorageService.getPerformanceById(perfId);
                }
            }

            res.render('thank-you', {
                pageTitle: type === 'performance' 
                    ? 'Đăng Ký Tiết Mục Giao Lưu Thành Công | Hola Radio' 
                    : 'Cảm Ơn Bạn Đã Gửi Tâm Thư | Hola Radio',
                config: appConfig,
                type: type || 'order',
                order,
                performance,
                getPerformanceTypeLabel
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
            res.set?.('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            const [stats, perfStats] = await Promise.all([
                storageService.getPublicSummary(),
                performanceStorageService.getPublicSummary()
            ]);
            res.json({ orders: stats, performances: perfStats });
        } catch (error) {
            res.status(500).json({ error: 'Failed to fetch stats' });
        }
    }
}

module.exports = new OrderController();
