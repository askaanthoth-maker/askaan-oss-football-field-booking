/**
 * Script Bơm Dữ Liệu Mẫu Nhanh (Demo Data Seeder)
 * ------------------------------------------------------------
 * Cách chạy:
 *   node scripts/seed_demo_data.js           -> Thêm dữ liệu mẫu (an toàn, không xóa dữ liệu thật)
 *   node scripts/seed_demo_data.js --clean   -> Xóa dữ liệu [DEMO] cũ rồi bơm lại từ đầu
 */

const path = require('path');
const bcrypt = require(path.join(__dirname, '../backend/node_modules/bcryptjs'));
const pool = require(path.join(__dirname, '../backend/config/db'));

const SHOULD_CLEAN = process.argv.includes('--clean');

function formatDateOffset(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function seedDemoData() {
  const conn = await pool.getConnection();
  try {
    console.log('======================================================');
    console.log('🚀 BẮT ĐẦU BƠM DỮ LIỆU MẪU (DEMO DATA SEEDER)');
    console.log('======================================================');

    // Chờ nhẹ để pool/db.js hoàn tất auto-create bảng match_posts nếu lần đầu chạy
    await new Promise((r) => setTimeout(r, 400));

    if (SHOULD_CLEAN) {
      console.log('🧹 Đang dọn dữ liệu [DEMO] cũ...');
      await conn.query(
        "DELETE FROM booking_services WHERE booking_id IN (SELECT id FROM bookings WHERE note LIKE '%[DEMO]%')"
      );
      await conn.query("DELETE FROM bookings WHERE note LIKE '%[DEMO]%'");
      await conn.query("DELETE FROM pitch_reviews WHERE comment LIKE '%[DEMO]%'");
      await conn.query("DELETE FROM match_posts WHERE description LIKE '%[DEMO]%'");
      console.log('   ✓ Đã dọn xong dữ liệu [DEMO] cũ.');
    }

    // 1. Lấy danh sách sân & dịch vụ hiện có trong DB
    const [pitches] = await conn.query('SELECT id, name, type, price_default FROM pitches WHERE status = "active" ORDER BY id ASC');
    if (pitches.length === 0) {
      throw new Error('Không có sân bóng nào đang hoạt động trong bảng pitches!');
    }
    const [services] = await conn.query('SELECT id, name, price FROM services WHERE is_active = 1 ORDER BY id ASC');

    // 2. Seed 10 khách hàng mẫu (mật khẩu chung: 123456)
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('123456', salt);

    const demoCustomers = [
      { full_name: 'Trần Minh Quân', phone: '0905111222' },
      { full_name: 'Nguyễn Hoàng Nam', phone: '0905222333' },
      { full_name: 'Lê Quốc Bảo', phone: '0905333444' },
      { full_name: 'Phạm Đức Anh', phone: '0905444555' },
      { full_name: 'Võ Thành Đạt', phone: '0905555666' },
      { full_name: 'Đặng Tuấn Kiệt', phone: '0905666777' },
      { full_name: 'Huỳnh Gia Huy', phone: '0905777888' },
      { full_name: 'Bùi Nhật Minh', phone: '0905888999' },
      { full_name: 'Phan Văn Khoa', phone: '0914123456' },
      { full_name: 'Ngô Tấn Phát', phone: '0914654321' },
    ];

    const customerIds = [];
    let addedCustomers = 0;
    for (const c of demoCustomers) {
      const [exists] = await conn.query('SELECT id FROM customers WHERE phone = ? LIMIT 1', [c.phone]);
      if (exists.length > 0) {
        customerIds.push({ id: exists[0].id, ...c });
      } else {
        const [ins] = await conn.query(
          'INSERT INTO customers (phone, password, full_name, is_active) VALUES (?, ?, ?, 1)',
          [c.phone, passwordHash, c.full_name]
        );
        customerIds.push({ id: ins.insertId, ...c });
        addedCustomers++;
      }
    }
    console.log(`👤 Khách hàng: thêm mới ${addedCustomers} (tổng danh sách demo sẵn sàng: ${customerIds.length})`);

    // 3. Seed 26 đơn đặt sân trải đều 6 ngày trước -> Hôm nay -> 2 ngày tới
    const bookingPlan = [
      // 6 ngày qua (completed + paid -> nuôi biểu đồ doanh thu 7 ngày)
      { offset: -6, start: '17:30:00', end: '18:30:00', status: 'completed', payment: 'paid', mult: 1.5 },
      { offset: -6, start: '19:00:00', end: '20:30:00', status: 'completed', payment: 'paid', mult: 1.8 },
      { offset: -5, start: '07:00:00', end: '08:00:00', status: 'completed', payment: 'paid', mult: 1.0 },
      { offset: -5, start: '18:00:00', end: '19:00:00', status: 'completed', payment: 'paid', mult: 1.6 },
      { offset: -5, start: '20:00:00', end: '21:00:00', status: 'completed', payment: 'paid', mult: 1.6 },
      { offset: -4, start: '16:30:00', end: '17:30:00', status: 'completed', payment: 'paid', mult: 1.3 },
      { offset: -4, start: '19:00:00', end: '20:00:00', status: 'completed', payment: 'paid', mult: 1.8 },
      { offset: -4, start: '20:30:00', end: '21:30:00', status: 'cancelled', payment: 'unpaid', mult: 1.5 },
      { offset: -3, start: '06:30:00', end: '07:30:00', status: 'completed', payment: 'paid', mult: 1.0 },
      { offset: -3, start: '17:30:00', end: '19:00:00', status: 'completed', payment: 'paid', mult: 1.7 },
      { offset: -3, start: '19:30:00', end: '20:30:00', status: 'completed', payment: 'paid', mult: 1.8 },
      { offset: -2, start: '15:30:00', end: '16:30:00', status: 'completed', payment: 'paid', mult: 1.2 },
      { offset: -2, start: '18:00:00', end: '19:30:00', status: 'completed', payment: 'paid', mult: 1.8 },
      { offset: -2, start: '20:00:00', end: '21:00:00', status: 'completed', payment: 'paid', mult: 1.6 },
      { offset: -1, start: '07:30:00', end: '08:30:00', status: 'completed', payment: 'paid', mult: 1.0 },
      { offset: -1, start: '17:00:00', end: '18:00:00', status: 'completed', payment: 'paid', mult: 1.5 },
      { offset: -1, start: '18:30:00', end: '20:00:00', status: 'completed', payment: 'paid', mult: 1.8 },
      { offset: -1, start: '20:30:00', end: '21:30:00', status: 'completed', payment: 'paid', mult: 1.6 },

      // Hôm nay (đủ trạng thái để test Staff/Admin Dashboard & Mobile)
      { offset: 0, start: '07:00:00', end: '08:00:00', status: 'completed', payment: 'paid', mult: 1.0 },
      { offset: 0, start: '16:00:00', end: '17:00:00', status: 'checked_in', payment: 'deposited', mult: 1.3 },
      { offset: 0, start: '18:00:00', end: '19:00:00', status: 'confirmed', payment: 'paid', mult: 1.8 },
      { offset: 0, start: '19:30:00', end: '20:30:00', status: 'confirmed', payment: 'unpaid', mult: 1.8 },
      { offset: 0, start: '21:00:00', end: '22:00:00', status: 'pending', payment: 'unpaid', mult: 1.5 },

      // Ngày mai & ngày kia
      { offset: 1, start: '17:30:00', end: '18:30:00', status: 'confirmed', payment: 'deposited', mult: 1.6 },
      { offset: 1, start: '19:00:00', end: '20:30:00', status: 'pending', payment: 'unpaid', mult: 1.8 },
      { offset: 2, start: '18:00:00', end: '19:00:00', status: 'confirmed', payment: 'unpaid', mult: 1.6 },
    ];

    let addedBookings = 0;
    let addedBookingServices = 0;

    for (let i = 0; i < bookingPlan.length; i++) {
      const item = bookingPlan[i];
      const pitch = pitches[i % pitches.length];
      const cust = customerIds[i % customerIds.length];
      const bookingDate = formatDateOffset(item.offset);

      // Kiểm tra trùng khung giờ trên cùng sân & ngày
      const [overlap] = await conn.query(
        `SELECT id FROM bookings
         WHERE pitch_id = ? AND booking_date = ? AND status != 'cancelled'
           AND start_time < ? AND end_time > ? LIMIT 1`,
        [pitch.id, bookingDate, item.end, item.start]
      );
      if (overlap.length > 0) continue;

      // Tính tiền ước lượng theo thời lượng
      const [sh, sm] = item.start.split(':').map(Number);
      const [eh, em] = item.end.split(':').map(Number);
      const hours = ((eh * 60 + em) - (sh * 60 + sm)) / 60;
      const totalPrice = Math.round(Number(pitch.price_default) * hours * item.mult);

      const [res] = await conn.query(
        `INSERT INTO bookings
         (customer_id, pitch_id, start_time, end_time, booking_date, customer_name, customer_phone, total_price, status, payment_status, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          cust.id,
          pitch.id,
          item.start,
          item.end,
          bookingDate,
          cust.full_name,
          cust.phone,
          totalPrice,
          item.status,
          item.payment,
          `[DEMO] Đặt sân giao hữu định kỳ (${pitch.name})`,
        ]
      );
      addedBookings++;

      // Gắn ngẫu nhiên 1-2 dịch vụ vào các đơn đã/đang đá
      if (services.length > 0 && ['completed', 'checked_in', 'confirmed'].includes(item.status) && i % 2 === 0) {
        const svc1 = services[i % services.length];
        await conn.query(
          'INSERT INTO booking_services (booking_id, service_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
          [res.insertId, svc1.id, 2, svc1.price]
        );
        addedBookingServices++;

        if (services.length > 1 && i % 4 === 0) {
          const svc2 = services[(i + 1) % services.length];
          await conn.query(
            'INSERT INTO booking_services (booking_id, service_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
            [res.insertId, svc2.id, 1, svc2.price]
          );
          addedBookingServices++;
        }
      }
    }
    console.log(`📅 Đơn đặt sân: thêm mới ${addedBookings} đơn + ${addedBookingServices} dòng dịch vụ đi kèm.`);

    // 4. Seed 8 đánh giá sân mẫu
    const sampleReviews = [
      { rating: 5, comment: 'Mặt cỏ êm, hạt cao su đều, đèn LED buổi tối cực sáng! [DEMO]' },
      { rating: 5, comment: 'Nhân viên lễ tân nhiệt tình, quét mã QR check-in siêu nhanh. [DEMO]' },
      { rating: 4, comment: 'Sân thoáng mát, chỗ gửi xe rộng rãi, nước uống giá hợp lý. [DEMO]' },
      { rating: 5, comment: 'Đặt sân online trên app mượt mà, khung giờ rõ ràng không bị trùng. [DEMO]' },
      { rating: 5, comment: 'Cỏ mới thay đá rất sướng chân, đội mình sẽ quay lại thường xuyên! [DEMO]' },
      { rating: 4, comment: 'Sân 7 rộng chuẩn, có sẵn áo bib và bóng thi đấu rất tiện. [DEMO]' },
      { rating: 5, comment: 'Giờ vàng đông vui nhưng sắp xếp lịch rất chuyên nghiệp. [DEMO]' },
      { rating: 5, comment: 'Tiện ích đầy đủ, chuyển khoản QR nhanh gọn không cần chờ lâu. [DEMO]' },
    ];

    let addedReviews = 0;
    for (let i = 0; i < sampleReviews.length; i++) {
      const pitch = pitches[i % pitches.length];
      const cust = customerIds[i % customerIds.length];
      const rev = sampleReviews[i];
      const [exists] = await conn.query(
        'SELECT id FROM pitch_reviews WHERE pitch_id = ? AND customer_phone = ? AND comment = ? LIMIT 1',
        [pitch.id, cust.phone, rev.comment]
      );
      if (exists.length === 0) {
        await conn.query(
          'INSERT INTO pitch_reviews (pitch_id, customer_name, customer_phone, rating, comment) VALUES (?, ?, ?, ?, ?)',
          [pitch.id, cust.full_name, cust.phone, rev.rating, rev.comment]
        );
        addedReviews++;
      }
    }
    console.log(`⭐ Đánh giá sân: thêm mới ${addedReviews} lượt đánh giá.`);

    // 5. Seed 8 bài đăng Ghép Trận đủ 4 loại sân + tọa độ GPS thật (Đà Nẵng)
    const demoMatches = [
      {
        post_type: 'team_vs_team',
        pitch_type: 'Sân 5',
        title: '[Tìm Đối] Kèo Sân 5 giao lưu nhẹ nhàng - Cẩm Lệ',
        pitch_name: 'Sân Bóng Chuyên Việt - Cẩm Lệ',
        pitch_address: '98 Cách Mạng Tháng 8, Cẩm Lệ, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=16.0185,108.2104',
        lat: 16.0185,
        lng: 108.2104,
        offset: 0,
        start: '18:00:00',
        end: '19:30:00',
        share: '50_50',
        skill: 'vui_ve',
        positions: null,
        desc: 'Đội văn phòng đá dưỡng sinh, không xoạc, vui vẻ giao lưu là chính! [DEMO]',
      },
      {
        post_type: 'team_vs_team',
        pitch_type: 'Sân 7',
        title: '[Tìm Đối] Kèo Sân 7 tranh nước - Hải Châu',
        pitch_name: 'Cụm Sân Làng Thể Thao Tuyên Sơn',
        pitch_address: 'Đường 2/9, Hải Châu, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=16.0342,108.2251',
        lat: 16.0342,
        lng: 108.2251,
        offset: 0,
        start: '19:30:00',
        end: '21:00:00',
        share: 'loser_60_40',
        skill: 'kha',
        positions: null,
        desc: 'Đội sinh viên đá nhiệt, tìm đối ngang tầm cọ xát cuối ngày. [DEMO]',
      },
      {
        post_type: 'need_players',
        pitch_type: 'Sân 5',
        title: '[Tuyển Quân] Thiếu 1 thủ môn & 1 hậu vệ - Sơn Trà',
        pitch_name: 'Sân Bóng Mỹ Khê Arena',
        pitch_address: 'Võ Nguyên Giáp, Sơn Trà, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=16.0605,108.2458',
        lat: 16.0605,
        lng: 108.2458,
        offset: 0,
        start: '17:30:00',
        end: '19:00:00',
        share: 'per_person',
        skill: 'trung_binh',
        positions: 'Thủ môn, Hậu vệ cánh',
        desc: 'Miễn phí tiền sân cho thủ môn bắt cứng, anh em hòa đồng! [DEMO]',
      },
      {
        post_type: 'team_vs_team',
        pitch_type: 'Futsal',
        title: '[Tìm Đối] Kèo Futsal tốc độ cao - Thanh Khê',
        pitch_name: 'Nhà Thi Đấu Futsal Thanh Khê',
        pitch_address: 'Điện Biên Phủ, Thanh Khê, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=16.0658,108.1912',
        lat: 16.0658,
        lng: 108.1912,
        offset: 1,
        start: '18:30:00',
        end: '20:00:00',
        share: '50_50',
        skill: 'ban_chuyen',
        positions: null,
        desc: 'Đội Futsal phong trào cần tìm đội có bài vở đá giao hữu chất lượng. [DEMO]',
      },
      {
        post_type: 'need_players',
        pitch_type: 'Sân 7',
        title: '[Tuyển Quân] Tuyển 2 tiền đạo đá ghép - Liên Chiểu',
        pitch_name: 'Sân Bóng Hòa Khánh Sports',
        pitch_address: 'Nguyễn Lương Bằng, Liên Chiểu, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=16.0745,108.1510',
        lat: 16.0745,
        lng: 108.1510,
        offset: 1,
        start: '17:00:00',
        end: '18:30:00',
        share: 'per_person',
        skill: 'trung_binh',
        positions: 'Tiền đạo, Tiền vệ trung tâm',
        desc: 'Chia đều đầu người khoảng 35k/bạn, đã có sẵn nước suối. [DEMO]',
      },
      {
        post_type: 'team_vs_team',
        pitch_type: 'Sân 11',
        title: '[Tìm Đối] Giao hữu Sân 11 cuối tuần - Ngũ Hành Sơn',
        pitch_name: 'Sân Vận Động FPT Complex',
        pitch_address: 'Nam Kỳ Khởi Nghĩa, Ngũ Hành Sơn, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=15.9788,108.2617',
        lat: 15.9788,
        lng: 108.2617,
        offset: 2,
        start: '16:00:00',
        end: '17:30:00',
        share: 'host_free',
        skill: 'kha',
        positions: null,
        desc: 'Chủ nhà bao sân + thuê sẵn trọng tài chính, mời đội bạn giao lưu! [DEMO]',
      },
    ];

    let addedMatches = 0;
    for (let i = 0; i < demoMatches.length; i++) {
      const m = demoMatches[i];
      const cust = customerIds[i % customerIds.length];
      const matchDate = formatDateOffset(m.offset);

      const [exists] = await conn.query(
        'SELECT id FROM match_posts WHERE title = ? AND match_date = ? LIMIT 1',
        [m.title, matchDate]
      );
      if (exists.length === 0) {
        await conn.query(
          `INSERT INTO match_posts
           (customer_id, pitch_type, post_type, title, match_date, start_time, end_time, pitch_name, pitch_address, google_maps_url, latitude, longitude, price_share_type, skill_level, positions_needed, contact_name, contact_phone, zalo_link, description, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')`,
          [
            cust.id,
            m.pitch_type,
            m.post_type,
            m.title,
            matchDate,
            m.start,
            m.end,
            m.pitch_name,
            m.pitch_address,
            m.google_maps_url,
            m.lat,
            m.lng,
            m.share,
            m.skill,
            m.positions,
            cust.full_name,
            cust.phone,
            cust.phone,
            m.desc,
          ]
        );
        addedMatches++;
      }
    }
    console.log(`🤝 Sàn ghép trận: thêm mới ${addedMatches} kèo đấu (đủ 4 loại sân + GPS).`);

    console.log('======================================================');
    console.log('✅ HOÀN TẤT BƠM DỮ LIỆU MẪU THÀNH CÔNG!');
    console.log('======================================================');
  } catch (err) {
    console.error('❌ Lỗi khi seed dữ liệu mẫu:', err.message);
    process.exitCode = 1;
  } finally {
    conn.release();
    await pool.end();
  }
}

seedDemoData();
