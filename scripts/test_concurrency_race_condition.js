const http = require('http');
const jwt = require('../backend/node_modules/jsonwebtoken');
const pool = require('../backend/config/db');
const { server } = require('../backend/server');

let TEST_PITCH_ID = 4;
const TEST_PORT = 5097;
const TEST_DATE = '2026-12-15';
const TEST_START_TIME = '18:00:00';
const TEST_END_TIME = '19:30:00';
const CONCURRENT_REQUESTS = 30;

const jwtSecret = process.env.JWT_SECRET || 'do_an_tot_nghiep_san_bong_secret_key_2026';
const testToken = jwt.sign({ id: 1, role: 'customer', full_name: 'Khách Concurrency Test' }, jwtSecret, { expiresIn: '1h' });

function sendBookingRequest(index) {
  return new Promise((resolve) => {
    const postData = JSON.stringify({
      pitch_id: TEST_PITCH_ID,
      booking_date: TEST_DATE,
      start_time: TEST_START_TIME,
      end_time: TEST_END_TIME,
      customer_name: `Khách Hàng Concurrency #${index}`,
      customer_phone: `09000000${String(index).padStart(2, '0')}`,
      note: `Test Race Condition Concurrent Request #${index}`
    });

    const options = {
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/bookings/online',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
        'Authorization': `Bearer ${testToken}`
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({
            index,
            statusCode: res.statusCode,
            success: parsed.success,
            code: parsed.code,
            message: parsed.message
          });
        } catch (e) {
          resolve({
            index,
            statusCode: res.statusCode,
            success: false,
            message: body
          });
        }
      });
    });

    req.on('error', (err) => {
      resolve({
        index,
        statusCode: 0,
        success: false,
        message: err.message
      });
    });

    req.write(postData);
    req.end();
  });
}

async function runConcurrencyTest() {
  console.log('===============================================================');
  console.log('🧪 [TASK-P5-01] KIỂM THỬ ĐỒNG THỜI (CONCURRENCY SIMULATION TEST)');
  console.log('===============================================================\n');

  // 1. Khởi chạy server test
  await new Promise(resolve => server.listen(TEST_PORT, resolve));
  console.log(`[1] Test HTTP Server đã sẵn sàng tại http://localhost:${TEST_PORT}`);

  const [pitches] = await pool.query('SELECT id, name FROM pitches LIMIT 1');
  if (pitches.length > 0) {
    TEST_PITCH_ID = pitches[0].id;
  }

  // 2. Dọn dẹp dữ liệu test cũ nếu có
  await pool.query(
    'DELETE FROM bookings WHERE booking_date = ? AND pitch_id = ?',
    [TEST_DATE, TEST_PITCH_ID]
  );
  console.log(`[2] Đã làm sạch dữ liệu sân #${TEST_PITCH_ID} (${pitches[0]?.name}) ngày ${TEST_DATE}`);

  // 3. Bắn đồng thời 30 requests vào cùng 1 mili-giây
  console.log(`\n🚀 [3] Đang bắn đồng thời ${CONCURRENT_REQUESTS} request đặt sân vào cùng khung giờ:`);
  console.log(`   - Sân: #${TEST_PITCH_ID}`);
  console.log(`   - Ngày: ${TEST_DATE}`);
  console.log(`   - Khung giờ vàng: ${TEST_START_TIME} -> ${TEST_END_TIME}`);
  console.log(`   - Công nghệ bảo vệ: MySQL Transaction + Pessimistic Locking (FOR UPDATE)\n`);

  const startTime = Date.now();
  const requestPromises = [];
  for (let i = 1; i <= CONCURRENT_REQUESTS; i++) {
    requestPromises.push(sendBookingRequest(i));
  }

  const results = await Promise.all(requestPromises);
  const duration = Date.now() - startTime;

  console.log(`⏱️ Thời gian xử lý toàn bộ ${CONCURRENT_REQUESTS} requests: ${duration} ms (TB: ${(duration / CONCURRENT_REQUESTS).toFixed(1)} ms/req)\n`);

  // 4. Phân tích kết quả
  const successList = results.filter(r => r.statusCode === 201 && r.success === true);
  const conflictList = results.filter(r => r.statusCode === 409 && r.code === 'BR-BOOKING-04');
  const errorList = results.filter(r => r.statusCode !== 201 && r.statusCode !== 409);

  console.log('📊 THỐNG KÊ KẾT QUẢ PHẢN HỒI:');
  console.log(` - Số request THÀNH CÔNG (201 Created):  ${successList.length} / ${CONCURRENT_REQUESTS}`);
  console.log(` - Số request BỊ TỪ CHỐI (409 Conflict):  ${conflictList.length} / ${CONCURRENT_REQUESTS}`);
  console.log(` - Số request LỖI BẤT THƯỜNG (500/Crash):  ${errorList.length} / ${CONCURRENT_REQUESTS}\n`);

  if (errorList.length > 0) {
    console.log('Chi tiết lỗi của request đầu tiên:', errorList[0]);
  }

  if (successList.length > 0) {
    console.log(`🏆 Đơn duy nhất thành công: Request #${successList[0].index} ("${successList[0].message}")`);
  }

  // 5. Kiểm tra tính toàn vẹn trong Database MySQL
  const [dbRows] = await pool.query(
    'SELECT id, customer_name, start_time, end_time, status FROM bookings WHERE booking_date = ? AND pitch_id = ?',
    [TEST_DATE, TEST_PITCH_ID]
  );

  console.log(`\n🔎 KIỂM TRA TRỰC TIẾP TRONG DATABASE MYSQL:`);
  console.log(` - Số bản ghi thực tế được lưu vào bảng bookings: ${dbRows.length}`);
  if (dbRows.length > 0) {
    console.log(` - Chi tiết đơn trong DB: ID #${dbRows[0].id} | Khách: ${dbRows[0].customer_name} | Giờ: ${dbRows[0].start_time} - ${dbRows[0].end_time}`);
  }

  // 6. Đánh giá tiêu chuẩn nghiệm thu
  let isPassed = false;
  if (successList.length === 1 && conflictList.length === (CONCURRENT_REQUESTS - 1) && dbRows.length === 1) {
    isPassed = true;
  }

  console.log('\n===============================================================');
  if (isPassed) {
    console.log('🎉 [PASS] KẾT QUẢ KIỂM THỬ: ĐẠT 100% TIÊU CHUẨN AN TOÀN!');
    console.log('   Khóa Pessimistic Locking FOR UPDATE đã ngăn chặn triệt để');
    console.log('   tình trạng Race Condition & Double Booking!');
  } else {
    console.log('❌ [FAIL] KẾT QUẢ KIỂM THỬ: KHÔNG ĐẠT!');
  }
  console.log('===============================================================\n');

  // 7. Dọn dẹp bản ghi test và đóng server
  await pool.query(
    'DELETE FROM bookings WHERE booking_date = ? AND pitch_id = ?',
    [TEST_DATE, TEST_PITCH_ID]
  );
  server.close();
  process.exit(isPassed ? 0 : 1);
}

runConcurrencyTest().catch(err => {
  console.error('[CRASH] Lỗi kiểm thử concurrency:', err);
  process.exit(1);
});
