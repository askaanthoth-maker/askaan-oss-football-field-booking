const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyToken, requireRole } = require('../middlewares/authMiddleware');

// Tuyến đường nội bộ (Admin & Staff)
router.post('/login', authController.login);
router.get('/profile', verifyToken, authController.getProfile);
router.get('/me', verifyToken, authController.getProfile);

// Quản lý nhân viên (Admin & Staff xem ca trực)
router.get('/staff', verifyToken, requireRole(['admin', 'staff']), authController.getAllStaff);
router.post('/create-staff', verifyToken, requireRole(['admin']), authController.createStaff);
router.patch('/staff/:id/shift', verifyToken, requireRole(['admin']), authController.updateStaffShift);
router.delete('/staff/:id', verifyToken, requireRole(['admin']), authController.deleteStaff);

// Quản lý tài khoản khách hàng (Admin: Danh sách, Khóa/Mở, Loại hội viên, Xóa)
router.get('/customers', verifyToken, requireRole(['admin']), authController.getAllCustomers);
router.patch('/customers/:id/toggle-status', verifyToken, requireRole(['admin']), authController.toggleCustomerStatus);
router.patch('/customers/:id/membership', verifyToken, requireRole(['admin']), authController.updateCustomerMembership);
router.delete('/customers/:id', verifyToken, requireRole(['admin']), authController.deleteCustomer);

// Cấu hình quy tắc Hội viên 4 bậc (ST-22: Công khai đọc, Admin sửa & đồng bộ hạng)
router.get('/membership-tiers', authController.getMembershipTiers);
router.put('/membership-tiers', verifyToken, requireRole(['admin']), authController.updateMembershipTiers);
router.post('/membership-tiers/recalculate', verifyToken, requireRole(['admin']), authController.recalculateCustomerMemberships);

// Tuyến đường khách hàng (Web & Mobile App)
router.post('/register', authController.customerRegister);
router.post('/customer/register', authController.customerRegister);
router.post('/customer/login', authController.customerLogin);

// Tuyến đường Quên mật khẩu & Đặt lại mật khẩu bằng OTP (Phase 13)
router.post('/forgot-password/send-otp', authController.sendForgotPasswordOtp);
router.post('/forgot-password/verify-otp', authController.verifyForgotPasswordOtp);
router.post('/forgot-password/reset', authController.resetForgotPassword);
router.post('/staff-reset-customer-password', verifyToken, requireRole(['admin', 'staff']), authController.staffResetCustomerPassword);

// Tuyến đường Đổi mật khẩu chủ động trong phiên (Phase 19)
router.post('/change-password', verifyToken, authController.changePassword);

module.exports = router;