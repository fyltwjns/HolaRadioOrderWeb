const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');

// Home page with Hero & Form
router.get('/', (req, res) => orderController.renderIndex(req, res));

// Submit letter & song order
router.post('/submit', (req, res) => orderController.submitOrder(req, res));

// Submit music performance registration (Đăng ký giao lưu âm nhạc)
router.post('/submit-performance', (req, res) => orderController.submitPerformance(req, res));

// Thank-you confirmation page
router.get('/thank-you', (req, res) => orderController.renderThankYou(req, res));

// Public statistics API
router.get('/api/stats', (req, res) => orderController.getStats(req, res));

module.exports = router;
