/**
 * Script Bơm Dữ Liệu Mẫu Quy Mô Lớn (Super Demo Data Seeder — ST-31 Ready)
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

function dateTimeOffset(daysOffset, hour = 10) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, 0, 0, 0);
  return d;
}

async function seedDemoData() {
  const conn = await pool.getConnection();
  try {
    console.log('======================================================');
    console.log('🚀 BẮT ĐẦU BƠM DỮ LIỆU KIỂM THỬ QUY MÔ LỚN (90 NGÀY)');
    console.log('======================================================');

    // Chờ nhẹ để pool/db.js hoàn tất auto-migrate (membership_tiers, venue_settings, tier_expires_at...)
    await new Promise((r) => setTimeout(r, 600));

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

    // 2. Seed 30 khách hàng mẫu (mật khẩu chung: 123456) — đủ 4 bậc hội viên + chu kỳ giữ hạng đa dạng + 3 khóa
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('123456', salt);

    const demoCustomers = [
      // Hạng VIP (5 khách)
      { full_name: 'Trần Minh Quân (VIP)', phone: '0905111222', tier: 'vip', active: 1, startOffset: -60, expOffset: 30 },
      { full_name: 'Nguyễn Hoàng Nam (VIP)', phone: '0905222333', tier: 'vip', active: 1, startOffset: -45, expOffset: 45 },
      { full_name: 'Phan Văn Khoa (VIP)', phone: '0914123456', tier: 'vip', active: 1, startOffset: -78, expOffset: 12 },
      { full_name: 'Lê Hoàng Phúc (VIP)', phone: '0905200001', tier: 'vip', active: 1, startOffset: -20, expOffset: 70 },
      { full_name: 'Võ Minh Triết (VIP)', phone: '0905200002', tier: 'vip', active: 1, startOffset: -10, expOffset: 80 },

      // Hạng Vàng (7 khách)
      { full_name: 'Lê Quốc Bảo', phone: '0905333444', tier: 'gold', active: 1, startOffset: -55, expOffset: 35 },
      { full_name: 'Phạm Đức Anh', phone: '0905444555', tier: 'gold', active: 1, startOffset: -70, expOffset: 20 },
      { full_name: 'Võ Thành Đạt', phone: '0905555666', tier: 'gold', active: 1, startOffset: -30, expOffset: 60 },
      { full_name: 'Ngô Tấn Phát', phone: '0914654321', tier: 'gold', active: 1, startOffset: -82, expOffset: 8 },
      { full_name: 'Trần Gia Bảo', phone: '0905200003', tier: 'gold', active: 1, startOffset: -40, expOffset: 50 },
      { full_name: 'Nguyễn Trung Kiên', phone: '0905200004', tier: 'gold', active: 1, startOffset: -25, expOffset: 65 },
      { full_name: 'Bùi Thanh Tùng', phone: '0905200005', tier: 'gold', active: 1, startOffset: -15, expOffset: 75 },

      // Hạng Bạc (8 khách)
      { full_name: 'Đặng Tuấn Kiệt', phone: '0905666777', tier: 'silver', active: 1, startOffset: -50, expOffset: 40 },
      { full_name: 'Huỳnh Gia Huy', phone: '0905777888', tier: 'silver', active: 1, startOffset: -35, expOffset: 55 },
      { full_name: 'Bùi Nhật Minh', phone: '0905888999', tier: 'silver', active: 1, startOffset: -75, expOffset: 15 },
      { full_name: 'Đỗ Quang Hải', phone: '0905100001', tier: 'silver', active: 1, startOffset: -60, expOffset: 30 },
      { full_name: 'Trương Công Phượng', phone: '0905100002', tier: 'silver', active: 1, startOffset: -28, expOffset: 62 },
      { full_name: 'Hồ Tấn Tài', phone: '0905200006', tier: 'silver', active: 1, startOffset: -18, expOffset: 72 },
      { full_name: 'Phạm Tuấn Hải', phone: '0905200007', tier: 'silver', active: 1, startOffset: -12, expOffset: 78 },
      { full_name: 'Trịnh Văn Quyết (Khóa)', phone: '0905100010', tier: 'silver', active: 0, startOffset: -40, expOffset: 50 },

      // Hạng Thường (10 khách — gồm 2 tài khoản khóa)
      { full_name: 'Vũ Tiến Linh', phone: '0905100003', tier: 'standard', active: 1, startOffset: null, expOffset: null },
      { full_name: 'Hoàng Văn Toàn', phone: '0905100004', tier: 'standard', active: 1, startOffset: null, expOffset: null },
      { full_name: 'Lương Xuân Trường', phone: '0905100005', tier: 'standard', active: 1, startOffset: null, expOffset: null },
      { full_name: 'Nguyễn Tuấn Anh', phone: '0905100006', tier: 'standard', active: 1, startOffset: null, expOffset: null },
      { full_name: 'Đoàn Văn Hậu', phone: '0905100007', tier: 'standard', active: 1, startOffset: null, expOffset: null },
      { full_name: 'Quế Ngọc Hải', phone: '0905100008', tier: 'standard', active: 1, startOffset: null, expOffset: null },
      { full_name: 'Nguyễn Hoàng Đức', phone: '0905200008', tier: 'standard', active: 1, startOffset: null, expOffset: null },
      { full_name: 'Khuất Văn Khang', phone: '0905200009', tier: 'standard', active: 1, startOffset: null, expOffset: null },
      { full_name: 'Lê Thanh Bình (Khóa)', phone: '0905100009', tier: 'standard', active: 0, startOffset: null, expOffset: null },
      { full_name: 'Đào Văn Hùng (Khóa)', phone: '0905200010', tier: 'standard', active: 0, startOffset: null, expOffset: null },
    ];

    const customerIds = [];
    let addedCustomers = 0;
    for (const c of demoCustomers) {
      const startedAt = c.startOffset !== null ? dateTimeOffset(c.startOffset, 8) : null;
      const expiresAt = c.expOffset !== null ? dateTimeOffset(c.expOffset, 23) : null;

      const [exists] = await conn.query('SELECT id FROM customers WHERE phone = ? LIMIT 1', [c.phone]);
      if (exists.length > 0) {
        await conn.query(
          'UPDATE customers SET full_name = ?, membership_tier = ?, is_active = ?, tier_started_at = ?, tier_expires_at = ? WHERE id = ?',
          [c.full_name, c.tier, c.active, startedAt, expiresAt, exists[0].id]
        );
        customerIds.push({ id: exists[0].id, ...c });
      } else {
        const [ins] = await conn.query(
          'INSERT INTO customers (phone, password, full_name, is_active, membership_tier, tier_started_at, tier_expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [c.phone, passwordHash, c.full_name, c.active, c.tier, startedAt, expiresAt]
        );
        customerIds.push({ id: ins.insertId, ...c });
        addedCustomers++;
      }
    }
    console.log(`👤 Khách hàng: thêm mới ${addedCustomers} (tổng danh sách demo sẵn sàng: ${customerIds.length}, đủ 4 bậc + hạn hiệu lực + 3 khóa)`);

    // 3. Tạo ~200 đơn đặt sân trải đều 90 ngày qua -> Hôm nay -> 5 ngày tới
    const activeCustomers = customerIds.filter(c => c.active === 1);
    const vipMain = customerIds.find(c => c.phone === '0905111222'); // VIP chính cho Demo
    const goldMain = customerIds.find(c => c.phone === '0905333444'); // Vàng chính cho Demo
    const silverMain = customerIds.find(c => c.phone === '0905666777'); // Bạc chính cho Demo
    const stdMain = customerIds.find(c => c.phone === '0905100003'); // Thường chính cho Demo

    const timeTemplates = [
      { start: '06:30:00', end: '07:30:00', mult: 1.0 },
      { start: '08:00:00', end: '09:30:00', mult: 1.0 },
      { start: '15:30:00', end: '16:30:00', mult: 1.2 },
      { start: '17:00:00', end: '18:00:00', mult: 1.5 },
      { start: '18:30:00', end: '19:30:00', mult: 1.8 },
      { start: '19:30:00', end: '21:00:00', mult: 1.8 },
      { start: '21:00:00', end: '22:00:00', mult: 1.4 },
    ];

    const bookingPlan = [];

    // 3a. Nuôi lịch sử dày cho 4 tài khoản Demo chính (trải đều Tuần này, Tháng này, Tháng trước, 2 tháng trước)
    const featuredProfiles = [
      { cust: vipMain, offsets: [-58, -52, -46, -40, -34, -28, -22, -16, -11, -7, -4, -2, -1] },
      { cust: goldMain, offsets: [-50, -42, -35, -26, -18, -12, -6, -3, -1] },
      { cust: silverMain, offsets: [-45, -36, -24, -14, -8, -4, -2] },
      { cust: stdMain, offsets: [-32, -19, -9, -3] },
    ];

    let fSlot = 0;
    for (const fp of featuredProfiles) {
      if (!fp.cust) continue;
      for (const off of fp.offsets) {
        const tpl = timeTemplates[fSlot % timeTemplates.length];
        bookingPlan.push({
          offset: off,
          start: tpl.start,
          end: tpl.end,
          status: 'completed',
          payment: 'paid',
          mult: tpl.mult,
          cust: fp.cust,
          pitchIdx: fSlot % pitches.length,
        });
        fSlot++;
      }
    }

    // 3b. 140+ đơn trải đều 85 ngày qua (nuôi biểu đồ doanh thu Tuần / Tháng / Năm)
    let cIdx = 0;
    for (let offset = -85; offset <= -1; offset++) {
      const slotsPerDay = offset >= -7 ? 4 : (offset >= -30 ? 2 : 1);
      for (let s = 0; s < slotsPerDay; s++) {
        const tpl = timeTemplates[(Math.abs(offset) + s * 2) % timeTemplates.length];
        const isCancelled = offset % 9 === 0 && s === slotsPerDay - 1;
        bookingPlan.push({
          offset,
          start: tpl.start,
          end: tpl.end,
          status: isCancelled ? 'cancelled' : 'completed',
          payment: isCancelled ? 'unpaid' : 'paid',
          mult: tpl.mult,
          cust: activeCustomers[cIdx % activeCustomers.length],
          pitchIdx: (Math.abs(offset) + s) % pitches.length,
        });
        cIdx++;
      }
    }

    // 3c. Hôm nay (10 đơn đủ mọi trạng thái: completed, checked_in, confirmed, pending)
    const todayPlan = [
      { start: '06:30:00', end: '07:30:00', status: 'completed', payment: 'paid', mult: 1.0, cust: vipMain, pitchIdx: 0 },
      { start: '08:00:00', end: '09:00:00', status: 'completed', payment: 'paid', mult: 1.0, cust: goldMain, pitchIdx: 1 % pitches.length },
      { start: '15:30:00', end: '16:30:00', status: 'checked_in', payment: 'paid', mult: 1.2, cust: silverMain, pitchIdx: 0 },
      { start: '16:30:00', end: '17:30:00', status: 'checked_in', payment: 'deposited', mult: 1.3, cust: activeCustomers[4], pitchIdx: 1 % pitches.length },
      { start: '17:30:00', end: '18:30:00', status: 'confirmed', payment: 'paid', mult: 1.6, cust: stdMain, pitchIdx: 0 },
      { start: '18:00:00', end: '19:00:00', status: 'confirmed', payment: 'deposited', mult: 1.8, cust: activeCustomers[6], pitchIdx: 1 % pitches.length },
      { start: '19:00:00', end: '20:30:00', status: 'confirmed', payment: 'unpaid', mult: 1.8, cust: activeCustomers[7], pitchIdx: 2 % pitches.length },
      { start: '20:30:00', end: '21:30:00', status: 'pending', payment: 'unpaid', mult: 1.6, cust: activeCustomers[8], pitchIdx: 0 },
      { start: '20:30:00', end: '21:30:00', status: 'pending', payment: 'unpaid', mult: 1.6, cust: activeCustomers[9], pitchIdx: 1 % pitches.length },
      { start: '21:00:00', end: '22:00:00', status: 'pending', payment: 'unpaid', mult: 1.4, cust: activeCustomers[10], pitchIdx: 2 % pitches.length },
    ];
    for (const t of todayPlan) {
      bookingPlan.push({ offset: 0, ...t });
    }

    // 3d. 5 ngày tới (18 đơn confirmed / pending để test lịch tương lai)
    for (let offset = 1; offset <= 5; offset++) {
      for (let s = 0; s < 3; s++) {
        const tpl = timeTemplates[(offset + s * 2 + 2) % timeTemplates.length];
        bookingPlan.push({
          offset,
          start: tpl.start,
          end: tpl.end,
          status: s === 2 ? 'pending' : 'confirmed',
          payment: s === 0 ? 'deposited' : 'unpaid',
          mult: tpl.mult,
          cust: activeCustomers[(cIdx + s) % activeCustomers.length],
          pitchIdx: (offset + s) % pitches.length,
        });
      }
      cIdx += 3;
    }

    let addedBookings = 0;
    let addedBookingServices = 0;

    for (let i = 0; i < bookingPlan.length; i++) {
      const item = bookingPlan[i];
      const pitch = pitches[item.pitchIdx % pitches.length];
      const cust = item.cust;
      if (!cust) continue;
      const bookingDate = formatDateOffset(item.offset);
      const createdAt = dateTimeOffset(Math.min(0, item.offset), 9 + (i % 10));

      // Kiểm tra trùng khung giờ trên cùng sân & ngày
      const [overlap] = await conn.query(
        `SELECT id FROM bookings
         WHERE pitch_id = ? AND booking_date = ? AND status != 'cancelled'
           AND start_time < ? AND end_time > ? LIMIT 1`,
        [pitch.id, bookingDate, item.end, item.start]
      );
      if (overlap.length > 0) continue;

      const [sh, sm] = item.start.split(':').map(Number);
      const [eh, em] = item.end.split(':').map(Number);
      const hours = ((eh * 60 + em) - (sh * 60 + sm)) / 60;
      const totalPrice = Math.round(Number(pitch.price_default) * hours * item.mult);

      const [res] = await conn.query(
        `INSERT INTO bookings
         (customer_id, pitch_id, start_time, end_time, booking_date, customer_name, customer_phone, total_price, status, payment_status, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
          `[DEMO] Đặt sân giao hữu (${pitch.name})`,
          createdAt,
        ]
      );
      addedBookings++;

      // Gắn 1-2 dịch vụ quầy nước vào ~65% đơn đã/đang đá
      if (services.length > 0 && ['completed', 'checked_in', 'confirmed'].includes(item.status) && i % 3 !== 2) {
        const svc1 = services[i % services.length];
        await conn.query(
          'INSERT INTO booking_services (booking_id, service_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
          [res.insertId, svc1.id, (i % 4) + 1, svc1.price]
        );
        addedBookingServices++;

        if (services.length > 1 && i % 2 === 0) {
          const svc2 = services[(i + 1) % services.length];
          await conn.query(
            'INSERT INTO booking_services (booking_id, service_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
            [res.insertId, svc2.id, (i % 2) + 1, svc2.price]
          );
          addedBookingServices++;
        }
      }
    }
    console.log(`📅 Đơn đặt sân: thêm mới ${addedBookings} đơn (trải 90 ngày) + ${addedBookingServices} dòng dịch vụ đi kèm.`);

    // 4. Seed 24 đánh giá sân mẫu
    const sampleReviews = [
      { rating: 5, comment: 'Mặt cỏ êm, hạt cao su đều, đèn LED buổi tối cực sáng! [DEMO]' },
      { rating: 5, comment: 'Nhân viên lễ tân nhiệt tình, quét mã QR check-in siêu nhanh. [DEMO]' },
      { rating: 4, comment: 'Sân thoáng mát, chỗ gửi xe rộng rãi, nước uống giá hợp lý. [DEMO]' },
      { rating: 5, comment: 'Đặt sân online trên app Uniland Booking mượt mà, khung giờ rõ ràng. [DEMO]' },
      { rating: 5, comment: 'Cỏ mới thay đá rất sướng chân, đội mình sẽ quay lại thường xuyên! [DEMO]' },
      { rating: 4, comment: 'Sân 7 rộng chuẩn, có sẵn áo bib và bóng thi đấu rất tiện. [DEMO]' },
      { rating: 5, comment: 'Giờ vàng đông vui nhưng sắp xếp lịch rất chuyên nghiệp. [DEMO]' },
      { rating: 5, comment: 'Tiện ích đầy đủ, chuyển khoản QR nhanh gọn không cần chờ lâu. [DEMO]' },
      { rating: 5, comment: 'Lên hạng Hội viên Vàng được giảm giá sân tự động quá đã! [DEMO]' },
      { rating: 4, comment: 'Phòng thay đồ sạch sẽ, nhà vệ sinh gọn gàng, điểm cộng lớn. [DEMO]' },
      { rating: 5, comment: 'Có sân rộng rãi cho công ty tổ chức giải nội bộ rất ổn. [DEMO]' },
      { rating: 5, comment: 'Nước Revive ướp lạnh sẵn, gọi tại quầy mang ra sân liền tay. [DEMO]' },
      { rating: 4, comment: 'Đường vào sân dễ tìm, mở Google Maps dẫn thẳng tới cổng Uniland Sport Park. [DEMO]' },
      { rating: 5, comment: 'Lưới khung thành chắc chắn, bóng chuẩn FIFA đá cực thích. [DEMO]' },
      { rating: 5, comment: 'Chức năng ghép trận tìm đối rất nhanh, tối nào cũng có kèo! [DEMO]' },
      { rating: 5, comment: 'Hội viên VIP được ưu đãi 15% tiền sân, anh em đá tuần 3 buổi siêu tiết kiệm. [DEMO]' },
      { rating: 5, comment: 'Tính năng thống kê số trận và tiền sân theo tháng giúp đội trưởng quản quỹ siêu dễ! [DEMO]' },
      { rating: 4, comment: 'Sân thoát nước tốt, trời mưa nhẹ vẫn đá bình thường không bị trơn. [DEMO]' },
      { rating: 5, comment: 'Quầy nước phục vụ nhanh, có cả đá lạnh miễn phí cho đội đặt 2 tiếng. [DEMO]' },
      { rating: 5, comment: 'Giữ chỗ realtime rất uy tín, không bao giờ bị trùng giờ với đội khác. [DEMO]' },
      { rating: 4, comment: 'Đèn buổi tối không bị chói mắt thủ môn, đánh giá cao! [DEMO]' },
      { rating: 5, comment: 'Bãi giữ xe có bảo vệ trông coi cẩn thận, yên tâm đá bóng. [DEMO]' },
      { rating: 5, comment: 'App mở vé QR offline được luôn khi mất mạng, quá tiện lợi. [DEMO]' },
      { rating: 5, comment: 'Uniland Sport Park là cụm sân chất lượng nhất khu vực! [DEMO]' },
    ];

    let addedReviews = 0;
    for (let i = 0; i < sampleReviews.length; i++) {
      const pitch = pitches[i % pitches.length];
      const cust = activeCustomers[i % activeCustomers.length];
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

    // 5. Seed 14 bài đăng Ghép Trận đủ 4 loại sân + tọa độ GPS Đà Nẵng (toàn bộ còn hạn từ tối nay -> 5 ngày tới)
    const demoMatches = [
      {
        post_type: 'team_vs_team',
        pitch_type: 'Sân 5',
        title: '[Tìm Đối] Kèo Sân 5 giao lưu nhẹ nhàng - Cẩm Lệ',
        pitch_name: 'Uniland Sport Park - Cẩm Lệ',
        pitch_address: '98 Cách Mạng Tháng 8, Cẩm Lệ, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=16.0185,108.2104',
        lat: 16.0185,
        lng: 108.2104,
        offset: 0,
        start: '18:30:00',
        end: '20:00:00',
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
        start: '20:00:00',
        end: '21:30:00',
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
        start: '17:30:00',
        end: '19:00:00',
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
      {
        post_type: 'need_players',
        pitch_type: 'Sân 5',
        title: '[Tuyển Quân] Kèo sáng sớm dưỡng sinh 6h - Hải Châu',
        pitch_name: 'Uniland Sport Park Trung Tâm',
        pitch_address: 'Nguyễn Hữu Thọ, Hải Châu, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=16.0471,108.2102',
        lat: 16.0471,
        lng: 108.2102,
        offset: 1,
        start: '06:00:00',
        end: '07:30:00',
        share: 'per_person',
        skill: 'vui_ve',
        positions: 'Mọi vị trí (thiếu 2 bạn)',
        desc: 'Đá sáng khỏe người trước giờ đi làm, chia đều 25k/người. [DEMO]',
      },
      {
        post_type: 'team_vs_team',
        pitch_type: 'Sân 7',
        title: '[Tìm Đối] FC Ngân Hàng tìm đối giao hữu - Sơn Trà',
        pitch_name: 'Sân Bóng Cầu Rồng Riverside',
        pitch_address: 'Trần Hưng Đạo, Sơn Trà, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=16.0612,108.2305',
        lat: 16.0612,
        lng: 108.2305,
        offset: 2,
        start: '18:00:00',
        end: '19:30:00',
        share: '50_50',
        skill: 'trung_binh',
        positions: null,
        desc: 'Đội anh em dân văn phòng 28-35 tuổi, lịch sự, không đá rát. [DEMO]',
      },
      {
        post_type: 'team_vs_team',
        pitch_type: 'Sân 5',
        title: '[Tìm Đối] Kèo tối cuối tuần cực cháy - Cẩm Lệ',
        pitch_name: 'Sân Cỏ Nhân Tạo Hòa Xuân',
        pitch_address: 'Nguyễn Phước Lan, Cẩm Lệ, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=16.0089,108.2215',
        lat: 16.0089,
        lng: 108.2215,
        offset: 3,
        start: '19:00:00',
        end: '20:30:00',
        share: 'loser_70_30',
        skill: 'kha',
        positions: null,
        desc: 'Cáp kèo vui là chính, thua góp 70% tiền sân, sau trận giao lưu trà đá. [DEMO]',
      },
      {
        post_type: 'need_players',
        pitch_type: 'Futsal',
        title: '[Tuyển Quân] Thiếu 1 Fixo & 1 Ala đá Futsal - Hải Châu',
        pitch_name: 'Sân Futsal Cung Thể Thao Tiên Sơn',
        pitch_address: 'Phan Đăng Lưu, Hải Châu, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=16.0319,108.2211',
        lat: 16.0319,
        lng: 108.2211,
        offset: 2,
        start: '20:00:00',
        end: '21:30:00',
        share: 'per_person',
        skill: 'ban_chuyen',
        positions: 'Fixo, Ala phải',
        desc: 'Đội đá sân gỗ trong nhà, cần bạn có giày đế bằng IC. [DEMO]',
      },
      {
        post_type: 'team_vs_team',
        pitch_type: 'Sân 7',
        title: '[Tìm Đối] FC IT Đà Nẵng tìm đối đá tối - Ngũ Hành Sơn',
        pitch_name: 'Sân Bóng Non Nước Park',
        pitch_address: 'Lê Văn Hiến, Ngũ Hành Sơn, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=16.0124,108.2512',
        lat: 16.0124,
        lng: 108.2512,
        offset: 3,
        start: '17:30:00',
        end: '19:00:00',
        share: '50_50',
        skill: 'vui_ve',
        positions: null,
        desc: 'Team dev toàn anh em vui tính, tìm đội đá nhẹ nhàng giải stress! [DEMO]',
      },
      {
        post_type: 'team_vs_team',
        pitch_type: 'Sân 11',
        title: '[Tìm Đối] Giao hữu Sân 11 chuẩn bị giải Sinh Viên - Liên Chiểu',
        pitch_name: 'Sân Vận Động Bách Khoa Đà Nẵng',
        pitch_address: '54 Nguyễn Lương Bằng, Liên Chiểu, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=16.0738,108.1499',
        lat: 16.0738,
        lng: 108.1499,
        offset: 4,
        start: '15:30:00',
        end: '17:00:00',
        share: '50_50',
        skill: 'ban_chuyen',
        positions: null,
        desc: 'Tìm đội mạnh tập chiến thuật 11 người, có tổ trọng tài điều hành. [DEMO]',
      },
      {
        post_type: 'need_players',
        pitch_type: 'Sân 5',
        title: '[Tuyển Quân] Thiếu 2 cầu thủ đá giải giao hữu Uniland - Cẩm Lệ',
        pitch_name: 'Uniland Sport Park',
        pitch_address: '98 Cách Mạng Tháng 8, Cẩm Lệ, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=16.0185,108.2104',
        lat: 16.0185,
        lng: 108.2104,
        offset: 4,
        start: '18:00:00',
        end: '19:30:00',
        share: 'per_person',
        skill: 'trung_binh',
        positions: 'Tiền vệ, Hậu vệ',
        desc: 'Sân đẹp, anh em lịch sự, ưu tiên các bạn thích đá phối hợp nhỏ. [DEMO]',
      },
      {
        post_type: 'team_vs_team',
        pitch_type: 'Sân 7',
        title: '[Tìm Đối] FC Kiến Trúc tìm đối đá giao lưu cuối tuần - Hải Châu',
        pitch_name: 'Cụm Sân Thể Thao Hòa Cường',
        pitch_address: 'Xô Viết Nghệ Tĩnh, Hải Châu, Đà Nẵng',
        google_maps_url: 'https://www.google.com/maps?q=16.0375,108.2190',
        lat: 16.0375,
        lng: 108.2190,
        offset: 5,
        start: '17:00:00',
        end: '18:30:00',
        share: '50_50',
        skill: 'kha',
        positions: null,
        desc: 'Đã đặt sẵn sân 7, tìm đội ngang sức giao lưu lâu dài mỗi tuần! [DEMO]',
      },
    ];

    let addedMatches = 0;
    for (let i = 0; i < demoMatches.length; i++) {
      const m = demoMatches[i];
      const cust = activeCustomers[i % activeCustomers.length];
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
    console.log('✅ HOÀN TẤT BƠM DỮ LIỆU QUY MÔ LỚN THÀNH CÔNG!');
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
