const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const { verifyToken, requireRole } = require('../middlewares/authMiddleware');

// Công khai (Xem menu quầy nước)
router.get('/', serviceController.getAllServices);

// Admin & Staff tạo món, chỉnh sửa, bật/tắt và xóa món (Phase 15)
router.post('/', verifyToken, requireRole(['admin']), serviceController.createService);
router.put('/:id', verifyToken, requireRole(['admin', 'staff']), serviceController.updateService);
router.patch('/:id/toggle-status', verifyToken, requireRole(['admin', 'staff']), serviceController.toggleServiceStatus);
router.delete('/:id', verifyToken, requireRole(['admin']), serviceController.deleteService);

// Gọi món và xem hóa đơn theo ca đá
router.post('/order', verifyToken, serviceController.addServiceToBooking);
router.get('/order/:bookingId', verifyToken, serviceController.getBookingServices);

module.exports = router;