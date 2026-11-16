const express = require('express');
const router = express.Router();
const paymentSettingsController = require('../controllers/paymentSettingsController');
const { verifyToken, requireRole } = require('../middlewares/authMiddleware');

// Công khai: Lấy thông tin thanh toán & cấu hình mã QR
router.get('/', paymentSettingsController.getPaymentSettings);

// Dành riêng cho Admin: Cập nhật thông tin tài khoản & mã QR
router.put('/', verifyToken, requireRole(['admin']), paymentSettingsController.updatePaymentSettings);

module.exports = router;
