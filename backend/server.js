const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');
require('dotenv').config();

const pool = require('./config/db');
const { initSocket } = require('./socket');

// Khởi tạo app Express & HTTP Server cho WebSocket
const app = express();
const server = http.createServer(app);

// Khởi tạo Socket.io Server thời gian thực
initSocket(server);

// Middlewares cơ bản
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Phục vụ thư mục chứa file tĩnh (ảnh upload)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Import Routes
const authRoutes = require('./routes/authRoutes');
const pitchRoutes = require('./routes/pitchRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const matchmakingRoutes = require('./routes/matchmakingRoutes');

// Đăng ký API Routes
app.use('/api/auth', authRoutes);
app.use('/api/pitches', pitchRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/matchmaking', matchmakingRoutes);

// Tuyến đường kiểm tra máy chủ
app.get('/', (req, res) => {
  res.send('API Hệ Thống Quản Lý Đặt Sân Bóng Đang Hoạt Động!');
});

// Khởi chạy server kèm WebSocket
const PORT = process.env.PORT || 5000;
if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Server Backend (Express + WebSocket Socket.io) đang lắng nghe tại cổng http://localhost:${PORT}`);
  });
}

module.exports = { app, server };