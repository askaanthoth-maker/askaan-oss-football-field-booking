const http = require('http');
const { io: ioClient } = require('../backend/node_modules/socket.io-client');
const jwt = require('../backend/node_modules/jsonwebtoken');
const pool = require('../backend/config/db');
const { server } = require('../backend/server');

const TEST_PORT = 5096;
const TEST_DATE = '2026-12-16';
const jwtSecret = process.env.JWT_SECRET || 'do_an_tot_nghiep_san_bong_secret_key_2026';
const customerToken = jwt.sign({ id: 1, role: 'customer', full_name: 'Khách Hàng Mobile' }, jwtSecret, { expiresIn: '1h' });
const staffToken = jwt.sign({ id: 2, role: 'staff', username: 'staff1' }, jwtSecret, { expiresIn: '1h' });

function requestApi(method, path, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const postData = data ? JSON.stringify(data) : '';
    const headers = {
      'Content-Type': 'application/json'
    };
    if (data) headers['Content-Length'] = Buffer.byteLength(postData);
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request({
      hostname: 'localhost',
      port: TEST_PORT,
      path,
      method,
      headers
    }, (res) => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function runCrossPlatformTest() {
  console.log('===============================================================');
  console.log('🔄 [TASK-P5-02] KIỂM THỬ ĐỒNG BỘ CHÉO ĐA NỀN TẢNG (CROSS-PLATFORM FLOW)');
  console.log('===============================================================\n');

  // Khởi chạy server
  await new Promise(resolve => server.listen(TEST_PORT, resolve));
  console.log(`[1] Server HTTP + WebSocket đã sẵn sàng tại http://localhost:${TEST_PORT}`);

  const [pitches] = await pool.query('SELECT id, name FROM pitches LIMIT 1');
  const pitchId = pitches[0].id;

  // Dọn dẹp dữ liệu cũ
  await pool.query('DELETE FROM bookings WHERE booking_date = ? AND pitch_id = ?', [TEST_DATE, pitchId]);

  // Giả lập Mobile Client kết nối Socket.io
  const mobileSocket = ioClient(`http://localhost:${TEST_PORT}`, { transports: ['websocket'] });
  let socketBookingCreatedReceived = false;
  let socketCheckinReceived = false;

  await new Promise((resolve) => {
    mobileSocket.on('connect', () => {
      console.log(`[2] Mobile Client đã kết nối Socket.io (Socket ID: ${mobileSocket.id})`);
      mobileSocket.emit('subscribe_date', TEST_DATE);
      resolve();
    });
  });

  mobileSocket.on('booking_created', (data) => {
    console.log('  📱 [MOBILE SOCKET] Nhận event "booking_created" -> Slot đã đổi sang màu ĐỎ');
    socketBookingCreatedReceived = true;
  });

  mobileSocket.on('check_in_success', (data) => {
    console.log('  📱 [MOBILE SOCKET] Nhận event "check_in_success" -> Vé đổi trạng thái "ĐANG ĐÁ"');
    socketCheckinReceived = true;
  });

  // BƯỚC 1: Khách đặt trên Mobile App
  console.log('\n--- BƯỚC 1: Khách hàng gửi yêu cầu đặt sân qua Mobile App ---');
  const bookRes = await requestApi('POST', '/api/bookings/online', {
    pitch_id: pitchId,
    booking_date: TEST_DATE,
    start_time: '18:00:00',
    end_time: '19:30:00',
    customer_name: 'Nguyễn Văn Mobile',
    customer_phone: '0988776655',
    note: 'Đơn đặt từ app di động'
  }, customerToken);

  console.log(` -> Kết quả đặt sân: HTTP ${bookRes.status} | ID: #${bookRes.data?.data?.booking_id} (${bookRes.data?.message})`);
  const bookingId = bookRes.data?.data?.booking_id;
  if (!bookingId) throw new Error('Không tạo được đơn đặt sân!');

  // Đợi 200ms để socket event bay qua
  await new Promise(r => setTimeout(r, 200));

  // BƯỚC 2: Nhân viên duyệt đơn trên Web Admin Dashboard
  console.log('\n--- BƯỚC 2: Nhân viên tiếp tân duyệt đơn trên Web Dashboard ---');
  const confirmRes = await requestApi('PATCH', `/api/bookings/${bookingId}/status`, {
    status: 'confirmed'
  }, staffToken);
  console.log(` -> Kết quả duyệt đơn: HTTP ${confirmRes.status} (${confirmRes.data?.message})`);

  // BƯỚC 3: Quét mã QR check-in tại quầy
  console.log('\n--- BƯỚC 3: Khách xuất trình mã QR & Quầy quét mã Check-in vào sân ---');
  console.log(` -> Mã QR quét được từ camera: "BOOKING_${bookingId}"`);
  const checkinRes = await requestApi('PATCH', `/api/bookings/${bookingId}/checkin`, {}, staffToken);
  console.log(` -> Kết quả Check-in: HTTP ${checkinRes.status} (${checkinRes.data?.message})`);

  // Đợi 300ms để mobile client nhận broadcast
  await new Promise(r => setTimeout(r, 300));

  // BƯỚC 4: Kiểm tra trạng thái cuối cùng trong CSDL
  const [dbCheck] = await pool.query('SELECT id, status FROM bookings WHERE id = ?', [bookingId]);
  const finalStatus = dbCheck[0]?.status;
  console.log(`\n--- BƯỚC 4: Xác thực trạng thái vé cuối cùng trong DB: "${finalStatus}" ---`);

  // Đánh giá
  const isSuccess = socketBookingCreatedReceived && socketCheckinReceived && finalStatus === 'checked_in';

  console.log('\n===============================================================');
  console.log(` - Event booking_created tới Mobile:   ${socketBookingCreatedReceived ? 'PASS' : 'FAIL'}`);
  console.log(` - Event check_in_success tới Mobile:  ${socketCheckinReceived ? 'PASS' : 'FAIL'}`);
  console.log(` - Trạng thái vé trong CSDL:           ${finalStatus === 'checked_in' ? 'PASS (checked_in)' : 'FAIL'}`);
  console.log('===============================================================');

  if (isSuccess) {
    console.log('🎉 [PASS] TOÀN BỘ LUỒNG ĐỒNG BỘ CHÉO ĐA NỀN TẢNG (WEB <-> MOBILE) ĐẠT 100%!\n');
  } else {
    console.log('❌ [FAIL] Luồng đồng bộ chéo gặp sự cố!\n');
  }

  // Dọn dẹp
  await pool.query('DELETE FROM bookings WHERE id = ?', [bookingId]);
  mobileSocket.disconnect();
  server.close();
  process.exit(isSuccess ? 0 : 1);
}

runCrossPlatformTest().catch(err => {
  console.error('[CRASH] Lỗi kiểm thử luồng chéo:', err);
  process.exit(1);
});
