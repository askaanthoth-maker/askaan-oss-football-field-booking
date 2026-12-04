const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const eventController = require('../controllers/eventController');
const { verifyToken, requireRole } = require('../middlewares/authMiddleware');

const uploadDir = path.join(__dirname, '../uploads/events');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `event-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 }
});

// Công khai (Web Khách + Mobile App)
router.get('/', eventController.getPublicEvents);

// Quản trị (Admin / Staff)
router.get('/admin', verifyToken, requireRole(['admin', 'staff']), eventController.getAllEventsAdmin);
router.post('/', verifyToken, requireRole(['admin']), upload.single('image'), eventController.createEvent);
router.put('/:id', verifyToken, requireRole(['admin']), upload.single('image'), eventController.updateEvent);
router.patch('/:id/toggle', verifyToken, requireRole(['admin']), eventController.toggleEventActive);
router.delete('/:id', verifyToken, requireRole(['admin']), eventController.deleteEvent);

module.exports = router;
