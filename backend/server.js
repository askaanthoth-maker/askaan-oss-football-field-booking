const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const http = require('http');
require('dotenv').config();

const pool = require('./config/db');
const { initSocket } = require('./socket');

// Khởi tạo app Express & HTTP Server cho WebSocket
const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

// Khởi tạo Socket.io Server thời gian thực
initSocket(server);

// Middlewares cơ bản (Hỗ trợ upload ảnh Base64 dung lượng cao tới 50MB)
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Phục vụ thư mục chứa file tĩnh (ảnh upload)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Import Routes
const authRoutes = require('./routes/authRoutes');
const pitchRoutes = require('./routes/pitchRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const matchmakingRoutes = require('./routes/matchmakingRoutes');
const paymentSettingsRoutes = require('./routes/paymentSettingsRoutes');
const eventRoutes = require('./routes/eventRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

// Đăng ký API Routes
app.use('/api/auth', authRoutes);
app.use('/api/pitches', pitchRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/matchmaking', matchmakingRoutes);
app.use('/api/payment-settings', paymentSettingsRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/notifications', notificationRoutes);

// Tuyến đường kiểm tra máy chủ & Healthcheck cho Railway
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Phục vụ bản build Frontend React SPA khi chạy gộp trong Docker (backend/public)
const publicDir = path.join(__dirname, 'public');
if (fs.existsSync(path.join(publicDir, 'index.html'))) {
  app.use(express.static(publicDir));
  app.get('*', (req, res, next) => {
    if (
      req.path.startsWith('/api') ||
      req.path.startsWith('/uploads') ||
      req.path.startsWith('/socket.io') ||
      req.path === '/health'
    ) {
      return next();
    }
    return res.sendFile(path.join(publicDir, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('API Hệ Thống Quản Lý Đặt Sân Bóng Đang Hoạt Động!');
  });
}

// Khởi chạy server kèm WebSocket
const PORT = process.env.PORT || 5000;
if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Backend (Express + WebSocket Socket.io) đang lắng nghe tại http://0.0.0.0:${PORT}`);
    // Quét tự động xét duyệt hết hạn hội viên & nạp cache sân gộp khi khởi động (ST-31, ST-32)
    const { checkAllExpiredMemberships } = require('./services/membershipService');
    const { refreshPitchLinksCache } = require('./services/pitchLinkService');
    setTimeout(() => {
      checkAllExpiredMemberships();
      refreshPitchLinksCache();
    }, 3000);
    setInterval(() => checkAllExpiredMemberships(), 6 * 60 * 60 * 1000);
  });
}

module.exports = { app, server };