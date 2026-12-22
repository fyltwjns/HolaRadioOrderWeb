const storageService = require('../services/storageService');
const performanceStorageService = require('../services/performanceStorageService');
const { exportOrdersToCSV, exportPerformancesToCSV } = require('../utils/exportHelper');
const { formatDateVN, getStatusBadge, getPerformanceStatusBadge, getPerformanceTypeLabel } = require('../utils/helpers');
const appConfig = require('../config/appConfig');
const {
    verifyAdminPassword,
    isAdminAuthenticated,
    setAdminCookie,
    clearAdminCookie,
    sanitizeAdminRedirect
} = require('../middlewares/adminAuth');

class AdminController {
    /**
     * Render admin login form
     */
    renderLogin(req, res) {
        res.set?.('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        const nextUrl = sanitizeAdminRedirect(req.query?.redirect);
        if (isAdminAuthenticated(req)) {
            return res.redirect(nextUrl);
        }
        return res.render('admin-login', {
            pageTitle: 'Đăng Nhập Quản Trị - Hola Radio Số 2',
            config: appConfig,
            redirectTo: nextUrl,
            error: null
        });
    }

    /**
     * Authenticate admin user and issue signed session cookie
     */
    login(req, res) {
        res.set?.('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
        const nextUrl = sanitizeAdminRedirect(req.body?.redirect || req.query?.redirect);

        if (!verifyAdminPassword(password)) {
            return res.status(401).render('admin-login', {
                pageTitle: 'Đăng Nhập Quản Trị - Hola Radio Số 2',
                config: appConfig,
                redirectTo: nextUrl,
                error: 'Mật khẩu không chính xác. Vui lòng thử lại.'
            });
        }

        setAdminCookie(req, res);
        return res.redirect(nextUrl);
    }

    /**
     * Clear admin authentication cookie
     */
    logout(req, res) {
        clearAdminCookie(req, res);
        return res.redirect('/admin/login');
    }

    /**
     * Render the admin management dashboard for MC & Ban tổ chức
     */
    async renderAdmin(req, res) {
        try {
            res.set?.('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            const { tab = 'orders', status = 'all', search = '' } = req.query || {};
            let orders = await storageService.getAllOrders();
            let performances = await performanceStorageService.getAllPerformances();
            const stats = await storageService.getStatistics();
            const perfStats = await performanceStorageService.getStatistics();

            // Filter orders by status
            if (status !== 'all') {
                orders = orders.filter(o => o.status === status);
                performances = performances.filter(p => p.status === status);
            }

            // Filter by search query
            if (search && search.trim()) {
                const q = search.trim().toLowerCase();
                orders = orders.filter(o => 
                    (o.songTitle && o.songTitle.toLowerCase().includes(q)) ||
                    (o.recipientTeacher && o.recipientTeacher.toLowerCase().includes(q)) ||
                    (o.senderName && o.senderName.toLowerCase().includes(q)) ||
                    (o.letterContent && o.letterContent.toLowerCase().includes(q))
                );
                performances = performances.filter(p =>
                    (p.performerName && p.performerName.toLowerCase().includes(q)) ||
                    (p.songTitle && p.songTitle.toLowerCase().includes(q)) ||
                    (p.performerClass && p.performerClass.toLowerCase().includes(q)) ||
                    (p.performerContact && p.performerContact.toLowerCase().includes(q))
                );
            }

            res.render('admin', {
                pageTitle: 'Quản Trị Hola Radio Số 2 (Giáng Sinh) - Tâm Thư & Giao Lưu',
                config: appConfig,
                activeTab: tab,
                orders,
                performances,
                stats,
                perfStats,
                currentStatus: status,
                searchQuery: search,
                formatDateVN,
                getStatusBadge,
                getPerformanceStatusBadge,
                getPerformanceTypeLabel
            });
        } catch (error) {
            console.error('Error in admin dashboard:', error);
            res.status(500).send('Lỗi máy chủ khi tải trang quản trị.');
        }
    }

    /**
     * Update order status or MC notes
     */
    async updateStatus(req, res) {
        try {
            const { id } = req.params;
            const { status, notes } = req.body;

            const updated = await storageService.updateOrder(id, { status, notes });
            if (!updated) {
                return res.status(404).json({ success: false, message: 'Không tìm thấy đơn.' });
            }

            if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
                return res.json({ success: true, order: updated });
            }

            res.redirect('/admin?tab=orders');
        } catch (error) {
            console.error('Error updating order status:', error);
            res.status(500).json({ success: false, message: 'Lỗi cập nhật trạng thái.' });
        }
    }

    /**
     * Delete order
     */
    async deleteOrder(req, res) {
        try {
            const { id } = req.params;
            const success = await storageService.deleteOrder(id);
            
            if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
                return res.json({ success });
            }

            res.redirect('/admin?tab=orders');
        } catch (error) {
            console.error('Error deleting order:', error);
            res.status(500).send('Lỗi khi xóa đơn.');
        }
    }

    /**
     * Update performance status or schedule
     */
    async updatePerformanceStatus(req, res) {
        try {
            const { id } = req.params;
            const { status, scheduledTime, adminNotes } = req.body;

            const updated = await performanceStorageService.updatePerformance(id, { status, scheduledTime, adminNotes });
            if (!updated) {
                return res.status(404).json({ success: false, message: 'Không tìm thấy tiết mục.' });
            }

            if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
                return res.json({ success: true, performance: updated });
            }

            res.redirect('/admin?tab=performances');
        } catch (error) {
            console.error('Error updating performance status:', error);
            res.status(500).json({ success: false, message: 'Lỗi cập nhật tiết mục.' });
        }
    }

    /**
     * Delete performance
     */
    async deletePerformance(req, res) {
        try {
            const { id } = req.params;
            const success = await performanceStorageService.deletePerformance(id);
            
            if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
                return res.json({ success });
            }

            res.redirect('/admin?tab=performances');
        } catch (error) {
            console.error('Error deleting performance:', error);
            res.status(500).send('Lỗi khi xóa tiết mục.');
        }
    }

    /**
     * Export all submissions to CSV with UTF-8 BOM
     */
    async exportCSV(req, res) {
        try {
            const orders = await storageService.getAllOrders();
            const csv = exportOrdersToCSV(orders);
            const filename = `HolaRadio_TamThu_GiangSinh_Noel_${new Date().toISOString().slice(0, 10)}.csv`;

            res.setHeader('Content-Type', 'text/csv; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.send(csv);
        } catch (error) {
            console.error('Error exporting CSV:', error);
            res.status(500).send('Lỗi khi xuất file CSV.');
        }
    }

    /**
     * Export all performance registrations to CSV
     */
    async exportPerformancesCSV(req, res) {
        try {
            const list = await performanceStorageService.getAllPerformances();
            const csv = exportPerformancesToCSV(list);
            const filename = `HolaRadio_DangKy_GiaoLuu_SanKhau_${new Date().toISOString().slice(0, 10)}.csv`;

            res.setHeader('Content-Type', 'text/csv; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.send(csv);
        } catch (error) {
            console.error('Error exporting performances CSV:', error);
            res.status(500).send('Lỗi khi xuất file CSV giao lưu.');
        }
    }
}

module.exports = new AdminController();
