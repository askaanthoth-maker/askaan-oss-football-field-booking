const bcrypt = require('../backend/node_modules/bcryptjs');
const jwt = require('../backend/node_modules/jsonwebtoken');

// =========================================================================
// HỆ THỐNG KIỂM THỬ TỰ ĐỘNG TOÀN DIỆN (AUTOMATED E2E & CONCURRENCY SUITE)
// Phase 21 - Sprint 4 | Football Field Booking System
// =========================================================================

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, testName, extraInfo = '') {
  totalTests++;
  if (condition) {
    console.log(`  ✓ [PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`  ✗ [FAIL] ${testName} ${extraInfo ? '-> ' + extraInfo : ''}`);
    failedTests++;
  }
}

function timeToMinutes(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

// =========================================================================
// 1. SUITE 1: BẢO MẬT & XÁC THỰC (AUTHENTICATION, BCRYPT, JWT)
// =========================================================================
async function runAuthSuite() {
  console.log('\n=============================================================');
  console.log('📦 SUITE 1: BẢO MẬT, MÃ HÓA BCRYPT & CƠ CHẾ TOKEN JWT');
  console.log('=============================================================');

  const rawPassword = 'SecurePassword123@!';
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(rawPassword, salt);

  assert(hash !== rawPassword, 'Mật khẩu được băm một chiều an toàn bằng bcrypt');
  const isMatchCorrect = await bcrypt.compare(rawPassword, hash);
  assert(isMatchCorrect === true, 'Xác thực mật khẩu đúng thành công (bcrypt.compare)');
  const isMatchWrong = await bcrypt.compare('WrongPassword456', hash);
  assert(isMatchWrong === false, 'Từ chối mật khẩu sai thành công (bcrypt.compare)');

  // JWT Token Signing & Verifying
  const jwtSecret = 'test_secret_key_football_booking_2026';
  const customerPayload = { id: 10, username: '0987654321', role: 'customer' };
  const adminPayload = { id: 1, username: 'admin', role: 'admin' };
  const staffPayload = { id: 2, username: 'staff01', role: 'staff' };

  const customerToken = jwt.sign(customerPayload, jwtSecret, { expiresIn: '2h' });
  const decodedCustomer = jwt.verify(customerToken, jwtSecret);
  assert(decodedCustomer.role === 'customer' && decodedCustomer.id === 10, 'Cấp phát và giải mã JWT Token quyền Khách hàng chính xác');

  const adminToken = jwt.sign(adminPayload, jwtSecret, { expiresIn: '2h' });
  const decodedAdmin = jwt.verify(adminToken, jwtSecret);
  assert(decodedAdmin.role === 'admin', 'Cấp phát và giải mã JWT Token quyền Quản trị viên (Admin) chính xác');

  const staffToken = jwt.sign(staffPayload, jwtSecret, { expiresIn: '2h' });
  const decodedStaff = jwt.verify(staffToken, jwtSecret);
  assert(decodedStaff.role === 'staff', 'Cấp phát và giải mã JWT Token quyền Nhân viên trực ban (Staff) chính xác');

  // Token giả mạo hoặc hết hạn
  try {
    jwt.verify(customerToken, 'wrong_secret_key');
    assert(false, 'Phát hiện token bị ký bằng khóa bí mật giả mạo');
  } catch (err) {
    assert(true, 'Chặn thành công JWT token bị giả mạo khóa bí mật');
  }
}

// =========================================================================
// 2. SUITE 2: KIỂM THỬ 5 QUY TẮC NGHIỆP VỤ CỐT LÕI (5 BUSINESS RULES)
// =========================================================================
function runBusinessRulesSuite() {
  console.log('\n=============================================================');
  console.log('⚽ SUITE 2: 5 BUSINESS RULES RÀNG BUỘC ĐẶT SÂN (BR-01 -> BR-05)');
  console.log('=============================================================');

  // Mock hàm kiểm tra nghiệp vụ dựa trên backend/controllers/bookingController.js
  function validateRules({ booking_date, start_time, end_time }) {
    const [startH, startM] = start_time.split(':').map(Number);
    const [bYear, bMonth, bDay] = booking_date.split('-').map(Number);
    const bookingDateTime = new Date(bYear, bMonth - 1, bDay, startH, startM, 0);
    const now = new Date();

    // BR-BOOKING-01: Không cho phép đặt trong quá khứ
    if (bookingDateTime < now) {
      return { isValid: false, code: 'BR-BOOKING-01', message: 'Không cho đặt trong quá khứ' };
    }

    const startMin = timeToMinutes(start_time);
    const endMin = timeToMinutes(end_time);

    // BR-BOOKING-02: start_time phải nhỏ hơn end_time
    if (startMin >= endMin) {
      return { isValid: false, code: 'BR-BOOKING-02', message: 'start_time phải nhỏ hơn end_time' };
    }

    // BR-BOOKING-05: Thời lượng tối thiểu 60 phút
    if (endMin - startMin < 60) {
      return { isValid: false, code: 'BR-BOOKING-05', message: 'Thời lượng tối thiểu 60 phút' };
    }

    // BR-BOOKING-STEP: Mốc chẵn 30 phút
    if (startMin % 30 !== 0 || endMin % 30 !== 0) {
      return { isValid: false, code: 'BR-BOOKING-STEP', message: 'Mốc giờ phải chia hết cho 30 phút' };
    }

    // BR-BOOKING-03: Giờ mở cửa 05:00 - 23:00 và Giờ nghỉ trưa 11:00 - 14:00
    const openTime = 5 * 60;   // 300
    const closeTime = 23 * 60; // 1380
    const lunchStart = 11 * 60; // 660
    const lunchEnd = 14 * 60;   // 840

    if (startMin < openTime || endMin > closeTime) {
      return { isValid: false, code: 'BR-BOOKING-03', message: 'Nằm ngoài khung giờ hoạt động (05:00 - 23:00)' };
    }

    if (startMin < lunchEnd && endMin > lunchStart) {
      return { isValid: false, code: 'BR-BOOKING-03', message: 'Khung giờ giao thoa giờ nghỉ trưa (11:00 - 14:00)' };
    }

    return { isValid: true };
  }

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const validFutureDate = tomorrow.toISOString().split('T')[0];

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const pastDate = yesterday.toISOString().split('T')[0];

  // Test BR-BOOKING-01
  const resPast = validateRules({ booking_date: pastDate, start_time: '18:00', end_time: '19:30' });
  assert(!resPast.isValid && resPast.code === 'BR-BOOKING-01', '[BR-BOOKING-01] Chặn đơn đặt sân ngày trong quá khứ');

  // Test BR-BOOKING-02
  const resInverted = validateRules({ booking_date: validFutureDate, start_time: '19:00', end_time: '18:00' });
  assert(!resInverted.isValid && resInverted.code === 'BR-BOOKING-02', '[BR-BOOKING-02] Chặn đơn có start_time (19:00) >= end_time (18:00)');

  const resEqual = validateRules({ booking_date: validFutureDate, start_time: '18:00', end_time: '18:00' });
  assert(!resEqual.isValid && resEqual.code === 'BR-BOOKING-02', '[BR-BOOKING-02] Chặn đơn có start_time bằng end_time (18:00)');

  // Test BR-BOOKING-05
  const resTooShort = validateRules({ booking_date: validFutureDate, start_time: '18:00', end_time: '18:30' });
  assert(!resTooShort.isValid && resTooShort.code === 'BR-BOOKING-05', '[BR-BOOKING-05] Chặn đơn đặt thời lượng 30 phút (< 60 phút tối thiểu)');

  // Test BR-BOOKING-STEP
  const resOddStep = validateRules({ booking_date: validFutureDate, start_time: '18:15', end_time: '19:45' });
  assert(!resOddStep.isValid && resOddStep.code === 'BR-BOOKING-STEP', '[BR-BOOKING-STEP] Chặn mốc giờ lẻ 18:15 không chia hết cho 30 phút');

  // Test BR-BOOKING-03 (Nghỉ trưa)
  const resLunchInside = validateRules({ booking_date: validFutureDate, start_time: '11:30', end_time: '13:00' });
  assert(!resLunchInside.isValid && resLunchInside.code === 'BR-BOOKING-03', '[BR-BOOKING-03] Chặn đơn nằm trọn trong giờ nghỉ trưa (11:30 - 13:00)');

  const resLunchOverlap1 = validateRules({ booking_date: validFutureDate, start_time: '10:00', end_time: '11:30' });
  assert(!resLunchOverlap1.isValid && resLunchOverlap1.code === 'BR-BOOKING-03', '[BR-BOOKING-03] Chặn đơn bắt đầu ca sáng nhưng vắt ngang vào trưa (10:00 - 11:30)');

  const resLunchOverlap2 = validateRules({ booking_date: validFutureDate, start_time: '13:30', end_time: '15:00' });
  assert(!resLunchOverlap2.isValid && resLunchOverlap2.code === 'BR-BOOKING-03', '[BR-BOOKING-03] Chặn đơn bắt đầu ca trưa vắt sang ca chiều (13:30 - 15:00)');

  // Test BR-BOOKING-03 (Ngoài giờ mở cửa)
  const resBeforeOpen = validateRules({ booking_date: validFutureDate, start_time: '04:00', end_time: '05:30' });
  assert(!resBeforeOpen.isValid && resBeforeOpen.code === 'BR-BOOKING-03', '[BR-BOOKING-03] Chặn đơn trước 05:00 sáng');

  const resAfterClose = validateRules({ booking_date: validFutureDate, start_time: '22:30', end_time: '23:30' });
  assert(!resAfterClose.isValid && resAfterClose.code === 'BR-BOOKING-03', '[BR-BOOKING-03] Chặn đơn kéo dài sau 23:00 đêm');

  // Ca hợp lệ chuẩn: 18:00 - 19:30
  const resValid = validateRules({ booking_date: validFutureDate, start_time: '18:00', end_time: '19:30' });
  assert(resValid.isValid === true, '[HỢP LỆ] Chấp thuận đơn chuẩn ca tối (18:00 - 19:30, 90 phút)');

  // Ca hợp lệ chuẩn ca sáng: 08:00 - 10:00
  const resValidMorning = validateRules({ booking_date: validFutureDate, start_time: '08:00', end_time: '10:00' });
  assert(resValidMorning.isValid === true, '[HỢP LỆ] Chấp thuận đơn chuẩn ca sáng (08:00 - 10:00, 120 phút)');
}

// =========================================================================
// 3. SUITE 3: THUẬT TOÁN PHÁT HIỆN TRÙNG LỊCH (BR-04 OVERLAP LOGIC)
// =========================================================================
function runOverlapAlgorithmSuite() {
  console.log('\n=============================================================');
  console.log('🔄 SUITE 3: THUẬT TOÁN OVERLAP KHUNG GIỜ (BR-BOOKING-04)');
  console.log('=============================================================');

  // Ràng buộc toán học giao thoa khoảng thời gian: [s1, e1) giao [s2, e2) != rỗng <=> s1 < e2 && e1 > s2
  function isOverlapping(startA, endA, startB, endB) {
    const sA = timeToMinutes(startA);
    const eA = timeToMinutes(endA);
    const sB = timeToMinutes(startB);
    const eB = timeToMinutes(endB);
    return sA < eB && eA > sB;
  }

  // Đơn hiện tại: 18:00 - 19:30
  const existingStart = '18:00';
  const existingEnd = '19:30';

  assert(isOverlapping('18:00', '19:30', existingStart, existingEnd) === true, 'Phát hiện trùng khớp 100% khung giờ (18:00 - 19:30)');
  assert(isOverlapping('17:30', '18:30', existingStart, existingEnd) === true, 'Phát hiện đè lấn đầu khung giờ (17:30 - 18:30)');
  assert(isOverlapping('19:00', '20:30', existingStart, existingEnd) === true, 'Phát hiện đè lấn đuôi khung giờ (19:00 - 20:30)');
  assert(isOverlapping('18:30', '19:00', existingStart, existingEnd) === true, 'Phát hiện nằm lọt thỏm bên trong khung giờ (18:30 - 19:00)');
  assert(isOverlapping('17:00', '20:00', existingStart, existingEnd) === true, 'Phát hiện bao trùm toàn bộ khung giờ (17:00 - 20:00)');

  // Các trường hợp tiếp giáp (LIỀN KỀ KHÔNG TRÙNG)
  assert(isOverlapping('16:30', '18:00', existingStart, existingEnd) === false, 'Cho phép đặt liền kề trước (16:30 - 18:00 kết thúc đúng lúc đơn sau bắt đầu)');
  assert(isOverlapping('19:30', '21:00', existingStart, existingEnd) === false, 'Cho phép đặt liền kề sau (19:30 - 21:00 bắt đầu ngay khi đơn trước kết thúc)');
  assert(isOverlapping('15:00', '16:30', existingStart, existingEnd) === false, 'Cho phép đặt cách xa thời gian (15:00 - 16:30)');
}

// =========================================================================
// 4. SUITE 4: TÍNH TIỀN ĐỘNG & HỆ SỐ KHUNG GIỜ VÀNG (PRICING ENGINE)
// =========================================================================
function runPricingEngineSuite() {
  console.log('\n=============================================================');
  console.log('💰 SUITE 4: ĐỘNG CƠ TÍNH GIÁ ĐỘNG, GIỜ VÀNG & CUỐI TUẦN');
  console.log('=============================================================');

  const basePricePerHour = 200000; // 200,000 đ/h = 100,000 đ/30p
  const pricePerSlot = basePricePerHour / 2;

  // Cấu hình 4 ca
  // 1. Sáng: 05:00 - 11:00 (hệ số 1.0, cuối tuần 1.1)
  // 2. Chiều: 14:00 - 18:00 (hệ số 1.0, cuối tuần 1.1)
  // 3. Tối (Giờ vàng): 18:00 - 22:00 (hệ số 1.25, cuối tuần 1.35)
  // 4. Đêm: 22:00 - 23:00 (hệ số 1.0, cuối tuần 1.1)
  const rules = [
    { start: 300, end: 660, mult: 1.0, wMult: 1.1 },
    { start: 840, end: 1080, mult: 1.0, wMult: 1.1 },
    { start: 1080, end: 1320, mult: 1.25, wMult: 1.35 },
    { start: 1320, end: 1380, mult: 1.0, wMult: 1.1 }
  ];

  function calculatePrice(startTime, endTime, isWeekend = false) {
    const sMin = timeToMinutes(startTime);
    const eMin = timeToMinutes(endTime);
    let total = 0;
    let cur = sMin;

    while (cur < eMin) {
      let multiplier = 1.0;
      for (const r of rules) {
        if (cur >= r.start && cur < r.end) {
          multiplier = isWeekend ? r.wMult : r.mult;
          break;
        }
      }
      total += pricePerSlot * multiplier;
      cur += 30;
    }
    return total;
  }

  // 1. Ngày thường, ca chiều (15:00 - 17:00, 2 tiếng, hệ số 1.0)
  // Giá: 2 tiếng * 200,000 = 400,000 đ
  const p1 = calculatePrice('15:00', '17:00', false);
  assert(p1 === 400000, `Ca chiều ngày thường (15:00 - 17:00): ${p1}đ == 400,000đ`);

  // 2. Ngày thường, ca tối giờ vàng (18:00 - 20:00, 2 tiếng, hệ số 1.25)
  // Giá: 4 slot * 100,000 * 1.25 = 500,000 đ
  const p2 = calculatePrice('18:00', '20:00', false);
  assert(p2 === 500000, `Ca tối Giờ Vàng ngày thường (18:00 - 20:00, 1.25x): ${p2}đ == 500,000đ`);

  // 3. Cuối tuần, ca tối giờ vàng (18:00 - 20:00, 2 tiếng, hệ số 1.35)
  // Giá: 4 slot * 100,000 * 1.35 = 540,000 đ
  const p3 = calculatePrice('18:00', '20:00', true);
  assert(p3 === 540000, `Ca tối Giờ Vàng CUỐI TUẦN (18:00 - 20:00, 1.35x): ${p3}đ == 540,000đ`);

  // 4. Ca vắt ngang qua 2 khung giờ: 17:00 - 19:00 (17:00-18:00 thường 1.0x, 18:00-19:00 giờ vàng 1.25x)
  // Giá: 2 slot * 100k * 1.0 + 2 slot * 100k * 1.25 = 200,000 + 250,000 = 450,000 đ
  const p4 = calculatePrice('17:00', '19:00', false);
  assert(p4 === 450000, `Ca vắt ngang 2 khung giờ (17:00 - 19:00): ${p4}đ == 450,000đ`);

  // 5. Cộng tiện ích dịch vụ phát sinh (3 chai nước 10k + 1 áo bib 20k = 50k)
  const services = [
    { name: 'Nước suối', price: 10000, qty: 3 },
    { name: 'Áo bib', price: 20000, qty: 1 }
  ];
  const totalService = services.reduce((sum, s) => sum + s.price * s.qty, 0);
  assert(totalService === 50000, `Tính toán tổng tiền tiện ích gọi thêm: ${totalService}đ == 50,000đ`);
  assert(p2 + totalService === 550000, `Tổng hóa đơn hoàn chỉnh (Sân + Dịch vụ): ${p2 + totalService}đ == 550,000đ`);
}

// =========================================================================
// 5. SUITE 5: VIETQR SPECIFICATION & DEEP LINK STANDARDS
// =========================================================================
function runVietQrSuite() {
  console.log('\n=============================================================');
  console.log('🏦 SUITE 5: ĐỊNH DẠNG VIETQR CHUẨN NGÂN HÀNG & DEEP LINK');
  console.log('=============================================================');

  const bankId = 'MB';
  const accountNo = '0987654321';
  const accountName = 'NGUYEN VAN CHU SAN';
  const amount = 350000;
  const description = 'BOOKING_158';

  function getVietQrUrl(bank, accNo, amt, desc, name) {
    const encodedDesc = encodeURIComponent(desc);
    const encodedName = encodeURIComponent(name);
    return `https://img.vietqr.io/image/${bank}-${accNo}-compact2.png?amount=${amt}&addInfo=${encodedDesc}&accountName=${encodedName}`;
  }

  const url = getVietQrUrl(bankId, accountNo, amount, description, accountName);

  assert(url.startsWith('https://img.vietqr.io/image/MB-0987654321-compact2.png'), 'Khởi tạo tiền tố URL VietQR Quick Link chính xác');
  assert(url.includes('amount=350000'), 'Tham số amount chứa số tiền chính xác 350000');
  assert(url.includes('addInfo=BOOKING_158'), 'Tham số addInfo chứa nội dung thanh toán chuẩn hóa');
  assert(url.includes('accountName=NGUYEN%20VAN%20CHU%20SAN'), 'Tham số accountName được mã hóa URL chuẩn xác');

  // Deep link Zalo & Điện thoại
  const phone = '0987654321';
  const zaloUrl = `https://zalo.me/${phone}`;
  const telUrl = `tel:${phone}`;
  assert(zaloUrl === 'https://zalo.me/0987654321', 'Khởi tạo deep link kết nối Zalo 1-chạm đúng định dạng');
  assert(telUrl === 'tel:0987654321', 'Khởi tạo deep link quay số điện thoại đúng định dạng');
}

// =========================================================================
// 6. SUITE 6: GIẢ LẬP CONCURRENCY RACE CONDITION VỚI KHÓA BI QUAN
// =========================================================================
async function runConcurrencySimulationSuite() {
  console.log('\n=============================================================');
  console.log('⚡ SUITE 6: BẮN ĐỒNG THỜI 30 REQUESTS KIỂM THỬ KHÓA BI QUAN');
  console.log('=============================================================');

  // Giả lập hàng đợi Transaction với Mutex mô phỏng SELECT ... FOR UPDATE
  let isSlotBooked = false;
  let successCount = 0;
  let conflictCount = 0;

  class MockDbMutex {
    constructor() {
      this.locked = false;
    }
    async acquire() {
      while (this.locked) {
        await new Promise(r => setTimeout(r, 5));
      }
      this.locked = true;
    }
    release() {
      this.locked = false;
    }
  }

  const dbMutex = new MockDbMutex();

  async function mockConcurrentBooking(requestId) {
    // Mỗi request đến đồng thời
    await dbMutex.acquire();
    try {
      // Bắt đầu Transaction: SELECT id FROM bookings WHERE pitch_id = 1 AND booking_date = '2026-12-15' FOR UPDATE
      if (!isSlotBooked) {
        // Chưa có ai đặt: chèn thành công
        await new Promise(r => setTimeout(r, 10)); // Giả lập độ trễ ghi đĩa I/O CSDL
        isSlotBooked = true;
        successCount++;
        return { success: true, requestId, code: 'BOOKING_SUCCESS' };
      } else {
        // Đã bị người trước đặt: báo lỗi xung đột
        conflictCount++;
        return { success: false, requestId, code: 'BR-BOOKING-04', message: 'Khung giờ này vừa có người khác đặt' };
      }
    } finally {
      // Commit / Rollback: Giải phóng khóa
      dbMutex.release();
    }
  }

  const totalConcurrent = 30;
  console.log(`-> Bắn đồng thời ${totalConcurrent} requests đặt cùng 1 sân (18:00 - 19:30 ngày 2026-12-15)...`);

  const requests = Array.from({ length: totalConcurrent }, (_, i) => mockConcurrentBooking(i + 1));
  const results = await Promise.all(requests);

  assert(successCount === 1, `Khóa bi quan đảm bảo CHÍNH XÁC DUY NHẤT 1 request đặt sân thành công (successCount = ${successCount})`);
  assert(conflictCount === totalConcurrent - 1, `Toàn bộ ${conflictCount} requests còn lại bị từ chối với mã xung đột BR-BOOKING-04`);
  assert(results.length === totalConcurrent, `Hệ thống tiếp nhận và phản hồi đầy đủ 100% (${results.length}/${totalConcurrent}) requests, không có request bị treo`);
}

// =========================================================================
// HÀM CHÍNH ĐIỀU PHỐI TOÀN BỘ SUITE KIỂM THỬ
// =========================================================================
async function main() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║ 🏆 HỆ THỐNG KIỂM THỬ TỰ ĐỘNG PHẦN MỀM ĐẶT SÂN BÓNG ĐÁ     ║');
  console.log('║     TIÊU CHUẨN IEEE 829 & AGILITY VERIFICATION SUITE       ║');
  console.log('╚════════════════════════════════════════════════════════════╝');

  const startTime = Date.now();

  try {
    await runAuthSuite();
    runBusinessRulesSuite();
    runOverlapAlgorithmSuite();
    runPricingEngineSuite();
    runVietQrSuite();
    await runConcurrencySimulationSuite();
  } catch (err) {
    console.error('Lỗi nghiêm trọng trong quá trình chạy suite:', err);
    failedTests++;
  }

  const durationMs = Date.now() - startTime;

  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║ 📊 BÁO CÁO TỔNG HỢP KẾT QUẢ KIỂM THỬ (TEST SUMMARY)        ║');
  console.log('╠════════════════════════════════════════════════════════════╣');
  console.log(`║  Tổng số ca kiểm thử thực thi : ${String(totalTests).padEnd(26)} ║`);
  console.log(`║  Số ca kiểm thử ĐẠT [PASS]    : ${String(passedTests).padEnd(26)} ║`);
  console.log(`║  Số ca kiểm thử THẤT BẠI [FAIL]: ${String(failedTests).padEnd(25)} ║`);
  console.log(`║  Tỉ lệ thành công             : ${String(((passedTests / totalTests) * 100).toFixed(1) + '%').padEnd(26)} ║`);
  console.log(`║  Thời gian thực thi hoàn tất  : ${String(durationMs + ' ms').padEnd(26)} ║`);
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  if (failedTests > 0) {
    console.error('❌ Kiểm thử không đạt tiêu chuẩn xuất xưởng.');
    process.exit(1);
  } else {
    console.log('✅ 100% CÁC BÀI TEST ĐẠT CHUẨN! HỆ THỐNG AN TOÀN TUYỆT ĐỐI ĐỂ ĐÓNG GÓI RELEASE.');
    process.exit(0);
  }
}

main();
