const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');

// Admin / MC Dashboard
router.get('/', (req, res) => adminController.renderAdmin(req, res));

// Update status / notes of an order
router.post('/status/:id', (req, res) => adminController.updateStatus(req, res));

// Delete an order
router.post('/delete/:id', (req, res) => adminController.deleteOrder(req, res));

// Export all orders to CSV
router.get('/export/csv', (req, res) => adminController.exportCSV(req, res));

// Performance Management Routes
router.post('/performance/status/:id', (req, res) => adminController.updatePerformanceStatus(req, res));
router.post('/performance/delete/:id', (req, res) => adminController.deletePerformance(req, res));
router.get('/export/performances-csv', (req, res) => adminController.exportPerformancesCSV(req, res));

module.exports = router;
