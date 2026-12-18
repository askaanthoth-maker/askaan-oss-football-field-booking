const mysql = require('mysql2/promise');
const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.join(__dirname, '../.env') });

const poolConfig = process.env.MYSQL_URL
  ? {
      uri: process.env.MYSQL_URL,
      timezone: '+07:00',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000
    }
  : {
      host: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
      user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
      password: process.env.DB_PASS ?? process.env.MYSQLPASSWORD ?? '',
      database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'football_booking_db',
      port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
      timezone: '+07:00',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000
    };

const pool = mysql.createPool(poolConfig);

// Đồng bộ múi giờ Việt Nam (UTC+7) cho mọi kết nối trong pool
pool.pool.on('connection', (conn) => {
  conn.query("SET time_zone = '+07:00'", () => {});
});

async function checkConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('=> [DATABASE] Kết nối thành công tới MySQL Server!');

    // Tự động nâng giới hạn max_allowed_packet lên 64MB (bỏ qua nếu môi trường cloud không cấp quyền SUPER)
    try {
      await connection.query('SET GLOBAL max_allowed_packet = 67108864');
    } catch (e) {}

    // Tự động đồng bộ chuỗi hash bcrypt của mật khẩu "123456" cho các tài khoản mặc định (tắt trên Production bằng SYNC_DEFAULT_PASSWORDS=false)
    if (process.env.SYNC_DEFAULT_PASSWORDS !== 'false') {
      try {
        const salt = await bcrypt.genSalt(10);
        const defaultPasswordHash = await bcrypt.hash('123456', salt);

        await connection.query(
          'UPDATE users SET password = ? WHERE username IN ("admin", "staff1")',
          [defaultPasswordHash]
        );

        await connection.query(
          'UPDATE customers SET password = ? WHERE phone = "0987654321"',
          [defaultPasswordHash]
        );
      } catch (e) {
        console.warn('=> [DATABASE] Bỏ qua đồng bộ mật khẩu mặc định:', e.message);
      }
    }

    // Khởi tạo bảng match_posts cho Phase 17 & Phase 21: Sàn ghép trận & tìm bạn đá bóng giao hữu lên Map
    await connection.query(`
      CREATE TABLE IF NOT EXISTS match_posts (
        id INT(11) NOT NULL AUTO_INCREMENT,
        customer_id INT(11) DEFAULT NULL,
        booking_id INT(11) DEFAULT NULL,
        pitch_id INT(11) DEFAULT NULL,
        pitch_type VARCHAR(20) DEFAULT 'Sân 5',
        post_type ENUM('team_vs_team', 'need_players') NOT NULL DEFAULT 'team_vs_team',
        title VARCHAR(255) DEFAULT NULL,
        match_date DATE DEFAULT NULL,
        start_time TIME DEFAULT NULL,
        end_time TIME DEFAULT NULL,
        pitch_name VARCHAR(150) NOT NULL,
        pitch_address VARCHAR(255) DEFAULT NULL,
        google_maps_url VARCHAR(500) DEFAULT NULL,
        latitude DECIMAL(10, 8) DEFAULT NULL,
        longitude DECIMAL(11, 8) DEFAULT NULL,
        price_share_type VARCHAR(50) NOT NULL DEFAULT '50_50',
        skill_level VARCHAR(50) NOT NULL DEFAULT 'medium',
        positions_needed VARCHAR(150) DEFAULT NULL,
        contact_name VARCHAR(100) NOT NULL,
        contact_phone VARCHAR(15) NOT NULL,
        zalo_link VARCHAR(255) DEFAULT NULL,
        facebook_link VARCHAR(255) DEFAULT NULL,
        description TEXT DEFAULT NULL,
        status ENUM('open', 'matched', 'expired', 'closed') NOT NULL DEFAULT 'open',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_match_date (match_date),
        KEY idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Đồng bộ ALTER TABLE cho cơ sở dữ liệu đã tồn tại
    try {
      await connection.query('ALTER TABLE match_posts MODIFY COLUMN match_date DATE DEFAULT NULL');
      await connection.query('ALTER TABLE match_posts MODIFY COLUMN start_time TIME DEFAULT NULL');
    } catch (e) {}

    try {
      await connection.query('ALTER TABLE match_posts ADD COLUMN pitch_type VARCHAR(20) DEFAULT "Sân 5" AFTER pitch_id');
    } catch (e) {}
    try {
      await connection.query('ALTER TABLE match_posts ADD COLUMN google_maps_url VARCHAR(500) DEFAULT NULL AFTER pitch_address');
    } catch (e) {}
    try {
      await connection.query('ALTER TABLE match_posts ADD COLUMN latitude DECIMAL(10, 8) DEFAULT NULL AFTER google_maps_url');
    } catch (e) {}
    try {
      await connection.query('ALTER TABLE match_posts ADD COLUMN longitude DECIMAL(11, 8) DEFAULT NULL AFTER latitude');
    } catch (e) {}
    // Nâng cấp Sàn Ghép Trận Minh Bạch: số lượng tuyển, cọc tiền & bảng người tham gia (ST-41)
    try { await connection.query('ALTER TABLE match_posts ADD COLUMN slots_needed INT(11) NOT NULL DEFAULT 1'); } catch (e) {}
    try { await connection.query('ALTER TABLE match_posts ADD COLUMN deposit_amount DECIMAL(12, 0) NOT NULL DEFAULT 0'); } catch (e) {}
    try { await connection.query('ALTER TABLE match_posts ADD COLUMN deposit_info VARCHAR(255) DEFAULT NULL'); } catch (e) {}

    await connection.query(`
      CREATE TABLE IF NOT EXISTS match_participants (
        id INT(11) NOT NULL AUTO_INCREMENT,
        post_id INT(11) NOT NULL,
        customer_id INT(11) NOT NULL,
        participant_name VARCHAR(100) NOT NULL,
        participant_phone VARCHAR(20) NOT NULL,
        note VARCHAR(255) DEFAULT NULL,
        deposit_status ENUM('none', 'pending', 'submitted', 'confirmed') NOT NULL DEFAULT 'none',
        status ENUM('joined', 'cancelled', 'no_show', 'completed') NOT NULL DEFAULT 'joined',
        reputation_delta INT(11) NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_match_post_customer (post_id, customer_id),
        KEY idx_mp_post_status (post_id, status),
        CONSTRAINT fk_mp_post FOREIGN KEY (post_id) REFERENCES match_posts(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Khởi tạo bảng payment_settings cho cấu hình mã QR và thanh toán
    await connection.query(`
      CREATE TABLE IF NOT EXISTS payment_settings (
        id INT(11) NOT NULL AUTO_INCREMENT,
        account_name VARCHAR(150) NOT NULL DEFAULT 'UNILAND SPORT PARK',
        account_number VARCHAR(50) NOT NULL DEFAULT '0987654321',
        bank_code VARCHAR(20) DEFAULT 'MB',
        qr_image_url LONGTEXT DEFAULT NULL,
        instructions TEXT DEFAULT NULL,
        content_template VARCHAR(100) DEFAULT '{phone}',
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    try {
      await connection.query('ALTER TABLE payment_settings MODIFY COLUMN qr_image_url LONGTEXT');
    } catch (e) {}

    try {
      await connection.query('ALTER TABLE payment_settings ADD COLUMN content_template VARCHAR(100) DEFAULT "{phone}" AFTER instructions');
    } catch (e) {}

    // Đồng bộ cột loại hội viên (membership_tier) & chu kỳ hiệu lực (ST-31) cho bảng customers
    try {
      await connection.query('ALTER TABLE customers ADD COLUMN membership_tier VARCHAR(30) NOT NULL DEFAULT "standard" AFTER is_active');
    } catch (e) {}
    try {
      await connection.query('ALTER TABLE customers ADD COLUMN tier_started_at DATETIME DEFAULT NULL AFTER membership_tier');
    } catch (e) {}
    try {
      await connection.query('ALTER TABLE customers ADD COLUMN tier_expires_at DATETIME DEFAULT NULL AFTER tier_started_at');
    } catch (e) {}
    try {
      await connection.query('ALTER TABLE customers ADD COLUMN reputation_score INT(11) NOT NULL DEFAULT 100 AFTER tier_expires_at');
    } catch (e) {}

    // Khởi tạo bảng quy tắc Hội viên 4 bậc (membership_tiers) cho phép Admin tự cấu hình
    await connection.query(`
      CREATE TABLE IF NOT EXISTS membership_tiers (
        tier_key VARCHAR(30) NOT NULL PRIMARY KEY,
        display_name VARCHAR(100) NOT NULL,
        min_matches INT(11) NOT NULL DEFAULT 0,
        min_spend DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
        retain_spend DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
        duration_days INT(11) NOT NULL DEFAULT 90,
        discount_percent DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
        sort_order INT(11) NOT NULL DEFAULT 0,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Auto-migrate các cột mới cho bảng membership_tiers cũ (ST-31)
    try { await connection.query('ALTER TABLE membership_tiers ADD COLUMN min_spend DECIMAL(12, 2) NOT NULL DEFAULT 0.00 AFTER min_matches'); } catch (e) {}
    try { await connection.query('ALTER TABLE membership_tiers ADD COLUMN retain_spend DECIMAL(12, 2) NOT NULL DEFAULT 0.00 AFTER min_spend'); } catch (e) {}
    try { await connection.query('ALTER TABLE membership_tiers ADD COLUMN duration_days INT(11) NOT NULL DEFAULT 90 AFTER retain_spend'); } catch (e) {}

    const [tierRows] = await connection.query('SELECT tier_key, min_spend FROM membership_tiers');
    if (tierRows.length === 0) {
      await connection.query(`
        INSERT INTO membership_tiers (tier_key, display_name, min_matches, min_spend, retain_spend, duration_days, discount_percent, sort_order) VALUES
        ('standard', 'Thành viên Thường', 0, 0.00, 0.00, 0, 0.00, 1),
        ('silver', 'Hội viên Bạc', 5, 1500000.00, 1000000.00, 90, 5.00, 2),
        ('gold', 'Hội viên Vàng', 15, 4000000.00, 2500000.00, 90, 10.00, 3),
        ('vip', 'Hội viên VIP', 30, 8000000.00, 5000000.00, 90, 15.00, 4)
      `);
    } else {
      // Nếu bảng cũ vừa migrate cột min_spend (tất cả đang là 0), nạp mốc VNĐ mặc định một lần duy nhất
      const allZeroSpend = tierRows.every(r => Number(r.min_spend || 0) === 0);
      if (allZeroSpend) {
        await connection.query("UPDATE membership_tiers SET min_spend = 0, retain_spend = 0, duration_days = 0 WHERE tier_key = 'standard'");
        await connection.query("UPDATE membership_tiers SET min_spend = 1500000, retain_spend = 1000000, duration_days = 90 WHERE tier_key = 'silver'");
        await connection.query("UPDATE membership_tiers SET min_spend = 4000000, retain_spend = 2500000, duration_days = 90 WHERE tier_key = 'gold'");
        await connection.query("UPDATE membership_tiers SET min_spend = 8000000, retain_spend = 5000000, duration_days = 90 WHERE tier_key = 'vip'");
      }
    }

    // Khởi tạo ngày bắt đầu & hết hạn mặc định cho khách hạng Bạc/Vàng/VIP cũ chưa có hạn
    try {
      await connection.query(`
        UPDATE customers c
        JOIN membership_tiers mt ON mt.tier_key = c.membership_tier
        SET c.tier_started_at = NOW(),
            c.tier_expires_at = DATE_ADD(NOW(), INTERVAL GREATEST(mt.duration_days, 1) DAY)
        WHERE c.membership_tier IN ('silver', 'gold', 'vip') AND c.tier_expires_at IS NULL
      `);
    } catch (e) {}

    // Khởi tạo bảng venue_settings lưu địa chỉ cụm sân & link Google Maps (ST-25)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS venue_settings (
        id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
        venue_name VARCHAR(150) NOT NULL DEFAULT 'Uniland Sport Park',
        address VARCHAR(300) NOT NULL DEFAULT '98 Cách Mạng Tháng 8, Cẩm Lệ, Đà Nẵng',
        google_maps_url VARCHAR(500) DEFAULT 'https://www.google.com/maps?q=16.0185,108.2104',
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    const [venueRows] = await connection.query('SELECT id FROM venue_settings LIMIT 1');
    if (venueRows.length === 0) {
      await connection.query(`
        INSERT INTO venue_settings (venue_name, address, google_maps_url)
        VALUES ('Uniland Sport Park', '98 Cách Mạng Tháng 8, Cẩm Lệ, Đà Nẵng', 'https://www.google.com/maps?q=16.0185,108.2104')
      `);
    }

    // Bổ sung 2 cột giờ hoạt động của cụm sân (open_time, close_time — ST-39)
    try { await connection.query("ALTER TABLE venue_settings ADD COLUMN open_time VARCHAR(5) NOT NULL DEFAULT '05:00'"); } catch (e) {}
    try { await connection.query("ALTER TABLE venue_settings ADD COLUMN close_time VARCHAR(5) NOT NULL DEFAULT '23:00'"); } catch (e) {}

    // Bổ sung 4 cột thông số kỹ thuật riêng cho từng sân trên bảng pitches (ST-25)
    try { await connection.query('ALTER TABLE pitches ADD COLUMN spec_size VARCHAR(100) DEFAULT NULL'); } catch (e) {}
    try { await connection.query('ALTER TABLE pitches ADD COLUMN spec_grass VARCHAR(150) DEFAULT NULL'); } catch (e) {}
    try { await connection.query('ALTER TABLE pitches ADD COLUMN spec_lighting VARCHAR(150) DEFAULT NULL'); } catch (e) {}
    try { await connection.query('ALTER TABLE pitches ADD COLUMN spec_netting VARCHAR(150) DEFAULT NULL'); } catch (e) {}

    // Khởi tạo bảng pitch_links cho mô hình Sân Gộp / Sân Liên Kết 2 chiều (ST-32)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS pitch_links (
        parent_pitch_id INT(11) NOT NULL,
        child_pitch_id INT(11) NOT NULL,
        PRIMARY KEY (parent_pitch_id, child_pitch_id),
        CONSTRAINT fk_pitch_links_parent FOREIGN KEY (parent_pitch_id) REFERENCES pitches(id) ON DELETE CASCADE,
        CONSTRAINT fk_pitch_links_child FOREIGN KEY (child_pitch_id) REFERENCES pitches(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Đảm bảo bảng notifications luôn tồn tại cho thông báo đổi lịch & ưu đãi (ST-34)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INT(11) NOT NULL AUTO_INCREMENT,
        recipient_type ENUM('customer', 'admin_staff') NOT NULL DEFAULT 'customer',
        phone_number VARCHAR(15) DEFAULT NULL,
        title VARCHAR(150) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50) NOT NULL DEFAULT 'booking_rescheduled',
        reference_id INT(11) DEFAULT NULL,
        is_read TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_notif_phone_read (phone_number, is_read),
        KEY idx_notif_ref (reference_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    try {
      await connection.query('ALTER TABLE notifications ADD INDEX idx_notif_recipient_read (recipient_type, is_read, created_at)');
    } catch (e) {}

    // Khởi tạo bảng events cho Thông báo sự kiện từ Admin lên Web & Mobile App (ST-38)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS events (
        id INT(11) NOT NULL AUTO_INCREMENT,
        title VARCHAR(200) NOT NULL,
        content TEXT NOT NULL,
        event_type ENUM('event', 'tournament', 'promotion', 'maintenance', 'notice') NOT NULL DEFAULT 'event',
        image_url LONGTEXT DEFAULT NULL,
        start_date DATE DEFAULT NULL,
        end_date DATE DEFAULT NULL,
        is_pinned TINYINT(1) NOT NULL DEFAULT 0,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_by INT(11) DEFAULT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_events_active_pinned (is_active, is_pinned, end_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Chèn bản ghi cấu hình mặc định nếu bảng đang trống
    const [settingRows] = await connection.query('SELECT id FROM payment_settings LIMIT 1');
    if (settingRows.length === 0) {
      await connection.query(`
        INSERT INTO payment_settings (account_name, account_number, bank_code, instructions, content_template)
        VALUES ('UNILAND SPORT PARK', '0987654321', 'MB', 'Mở ứng dụng Ngân hàng hoặc Ví điện tử quét mã QR của chủ sân và ghi số điện thoại đặt sân vào nội dung chuyển khoản.', '{phone}')
      `);
    }

    console.log('=> [DATABASE] Đã đồng bộ mật khẩu mặc định (123456) thành công!');
    connection.release();
  } catch (error) {
    console.error('=> [DATABASE LỖI] Không thể kết nối tới MySQL: ', error.message);
  }
}

checkConnection();

module.exports = pool;