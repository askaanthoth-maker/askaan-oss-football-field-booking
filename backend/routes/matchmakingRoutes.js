const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const {
  getMatchPosts,
  createMatchPost,
  closeMatchPost,
  deleteMatchPost
} = require('../controllers/matchmakingController');
const { verifyToken } = require('../middlewares/authMiddleware');

// Middleware xác thực không bắt buộc cho xem danh sách
function optionalToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    req.user = null;
    return next();
  }
  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'do_an_tot_nghiep_san_bong_secret_key_2026'
    );
    req.user = decoded;
  } catch (err) {
    req.user = null;
  }
  next();
}

// Tuyến đường công khai & có tùy chọn user
router.get('/', optionalToken, getMatchPosts);

// Tuyến đường yêu cầu đăng nhập
router.post('/', verifyToken, createMatchPost);
router.patch('/:id/close', verifyToken, closeMatchPost);
router.delete('/:id', verifyToken, deleteMatchPost);

module.exports = router;

