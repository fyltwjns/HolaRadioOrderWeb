const storageService = require('../services/storageService');
const { exportOrdersToCSV } = require('../utils/exportHelper');
const { formatDateVN, getStatusBadge } = require('../utils/helpers');
const appConfig = require('../config/appConfig');

class AdminController {
    /**
     * Render the admin management dashboard for MC & Ban nhạc của Câu lạc bộ Nghệ thuật
     */
    async renderAdmin(req, res) {
        try {
            const { status, search } = req.query;
            let orders = await storageService.getAllOrders();
            const stats = await storageService.getStatistics();

            // Filter by status if provided
            if (status && status !== 'all') {
                orders = orders.filter(o => o.status === status);
            }

            // Filter by search query (song, teacher, sender)
            if (search && search.trim()) {
                const q = search.trim().toLowerCase();
                orders = orders.filter(o => 
                    (o.songTitle && o.songTitle.toLowerCase().includes(q)) ||
                    (o.recipientTeacher && o.recipientTeacher.toLowerCase().includes(q)) ||
                    (o.senderName && o.senderName.toLowerCase().includes(q)) ||
                    (o.letterContent && o.letterContent.toLowerCase().includes(q))
                );
            }

            res.render('admin', {
                pageTitle: 'Quản Trị Hola Radio - Danh Sách Tâm Thư & Order Bài Hát',
                config: appConfig,
                orders,
                stats,
                currentStatus: status || 'all',
                searchQuery: search || '',
                formatDateVN,
                getStatusBadge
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

            res.redirect('/admin');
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

            res.redirect('/admin');
        } catch (error) {
            console.error('Error deleting order:', error);
            res.status(500).send('Lỗi khi xóa đơn.');
        }
    }

    /**
     * Export all submissions to CSV with UTF-8 BOM
     */
    async exportCSV(req, res) {
        try {
            const orders = await storageService.getAllOrders();
            const csv = exportOrdersToCSV(orders);

            const filename = `HolaRadio_TamThu_OrderBaiHat_2011_${new Date().toISOString().slice(0, 10)}.csv`;

            res.setHeader('Content-Type', 'text/csv; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.send(csv);
        } catch (error) {
            console.error('Error exporting CSV:', error);
            res.status(500).send('Lỗi khi xuất file CSV.');
        }
    }
}

module.exports = new AdminController();
