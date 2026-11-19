const mysql = require('mysql2/promise');
const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.join(__dirname, '../.env') });

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'football_booking_db',
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function checkConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('=> [DATABASE] Kết nối thành công tới MySQL Server (XAMPP)!');

    // Tự động đồng bộ chuỗi hash bcrypt của mật khẩu "123456" cho các tài khoản mặc định
    const salt = await bcrypt.genSalt(10);
    const defaultPasswordHash = await bcrypt.hash('123456', salt);

    // Cập nhật tài khoản Admin & Staff
    await connection.query(
      'UPDATE users SET password = ? WHERE username IN ("admin", "staff1")',
      [defaultPasswordHash]
    );

    // Cập nhật tài khoản Khách hàng mẫu
    await connection.query(
      'UPDATE customers SET password = ? WHERE phone = "0987654321"',
      [defaultPasswordHash]
    );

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

    // Khởi tạo bảng payment_settings cho cấu hình mã QR và thanh toán
    await connection.query(`
      CREATE TABLE IF NOT EXISTS payment_settings (
        id INT(11) NOT NULL AUTO_INCREMENT,
        account_name VARCHAR(150) NOT NULL DEFAULT 'SAN BONG DA ASKAAN',
        account_number VARCHAR(50) NOT NULL DEFAULT '0987654321',
        bank_code VARCHAR(20) DEFAULT 'MB',
        qr_image_url LONGTEXT DEFAULT NULL,
        instructions TEXT DEFAULT NULL,
        content_template VARCHAR(100) DEFAULT 'BOOKING {id}',
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    try {
      await connection.query('ALTER TABLE payment_settings MODIFY COLUMN qr_image_url LONGTEXT');
    } catch (e) {}

    try {
      await connection.query('ALTER TABLE payment_settings ADD COLUMN content_template VARCHAR(100) DEFAULT "BOOKING {id}" AFTER instructions');
    } catch (e) {}

    // Đồng bộ cột loại hội viên (membership_tier) cho bảng customers
    try {
      await connection.query('ALTER TABLE customers ADD COLUMN membership_tier VARCHAR(30) NOT NULL DEFAULT "standard" AFTER is_active');
    } catch (e) {}

    // Chèn bản ghi cấu hình mặc định nếu bảng đang trống
    const [settingRows] = await connection.query('SELECT id FROM payment_settings LIMIT 1');
    if (settingRows.length === 0) {
      await connection.query(`
        INSERT INTO payment_settings (account_name, account_number, bank_code, instructions, content_template)
        VALUES ('SAN BONG DA ASKAAN', '0987654321', 'MB', 'Mở ứng dụng Ngân hàng hoặc Ví điện tử bất kỳ quét mã QR trên để chuyển khoản tự động.', 'BOOKING {id}')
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