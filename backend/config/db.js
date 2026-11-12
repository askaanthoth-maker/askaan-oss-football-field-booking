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

    // Khởi tạo bảng match_posts cho Phase 17: Sàn ghép trận & tìm bạn đá bóng giao hữu
    await connection.query(`
      CREATE TABLE IF NOT EXISTS match_posts (
        id INT(11) NOT NULL AUTO_INCREMENT,
        customer_id INT(11) DEFAULT NULL,
        booking_id INT(11) DEFAULT NULL,
        pitch_id INT(11) DEFAULT NULL,
        post_type ENUM('team_vs_team', 'need_players') NOT NULL DEFAULT 'team_vs_team',
        title VARCHAR(255) DEFAULT NULL,
        match_date DATE NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME DEFAULT NULL,
        pitch_name VARCHAR(150) NOT NULL,
        pitch_address VARCHAR(255) DEFAULT NULL,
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

    console.log('=> [DATABASE] Đã đồng bộ mật khẩu mặc định (123456) thành công!');
    connection.release();
  } catch (error) {
    console.error('=> [DATABASE LỖI] Không thể kết nối tới MySQL: ', error.message);
  }
}

checkConnection();

module.exports = pool;