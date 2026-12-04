const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/authMiddleware');
const notificationController = require('../controllers/notificationController');

router.get('/', verifyToken, notificationController.getNotifications);
router.patch('/read-all', verifyToken, notificationController.markAllNotificationsRead);
router.patch('/:id/read', verifyToken, notificationController.markNotificationRead);

module.exports = router;
