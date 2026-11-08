const http = require('http');
const ioClient = require('socket.io-client');
const { app, server } = require('../backend/server');
const { getHeldSlotsForDate } = require('../backend/socket');

async function runPhase6Tests() {
  console.log('===============================================================');
  console.log('🧪 BẮT ĐẦU KIỂM THỬ TỰ ĐỘNG PHASE 6 (BUG FIXES & UX)');
  console.log('===============================================================\n');

  const PORT = 5003;
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`🚀 Backend Test Server đang chạy tại http://localhost:${PORT}`);

  try {
    const testDate = '2026-11-20';
    const pitchId = 4;
    const startTime = '18:00:00';
    const endTime = '19:00:00';

    // 1. Kết nối Socket Client giả lập Mobile App
    console.log('\n--- BƯỚC 1: Mobile App kết nối Socket và phát tín hiệu hold_slot ---');
    const mobileSocket = ioClient(`http://localhost:${PORT}`, {
      transports: ['websocket'],
      forceNew: true
    });

    await new Promise((resolve) => mobileSocket.on('connect', resolve));
    console.log(`✅ Mobile App Socket connected: ${mobileSocket.id}`);

    // Subscribe date
    mobileSocket.emit('subscribe_date', testDate);

    // Gửi hold_slot từ Mobile App
    mobileSocket.emit('hold_slot', {
      pitch_id: pitchId,
      date: testDate,
      start_time: startTime,
      end_time: endTime
    });

    // Chờ 200ms để socket xử lý lưu vào memory
    await new Promise(r => setTimeout(r, 200));

    // 2. Giả lập Web F5 / Tải lại trang: Gọi GET /api/bookings/check-availability
    console.log('\n--- BƯỚC 2: Web Client F5 làm mới trang (GET check-availability) ---');
    const availabilityRes = await new Promise((resolve, reject) => {
      http.get(`http://localhost:${PORT}/api/bookings/check-availability?date=${testDate}`, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => resolve(JSON.parse(body)));
      }).on('error', reject);
    });

    if (!availabilityRes.success) {
      throw new Error('API check-availability trả về thất bại: ' + availabilityRes.message);
    }

    const pitchData = availabilityRes.data.find(p => p.pitch_id === pitchId);
    if (!pitchData) {
      throw new Error(`Không tìm thấy sân #${pitchId} trong kết quả trả về!`);
    }

    const heldSlot = pitchData.slots.find(s => s.start_time === startTime);
    if (!heldSlot) {
      throw new Error(`Không tìm thấy slot ${startTime} trong danh sách!`);
    }

    console.log(`Slot #${pitchId} lúc ${startTime}:`);
    console.log(`   is_locked = ${heldSlot.is_locked}`);
    console.log(`   is_available = ${heldSlot.is_available}`);
    console.log(`   hold_until = ${heldSlot.hold_until}`);

    if (heldSlot.is_locked === true && heldSlot.is_available === false) {
      console.log('✅ TEST 1 PASS: F5/Làm mới trang Web vẫn giữ nguyên màu VÀNG (is_locked=true)!');
    } else {
      throw new Error('❌ TEST 1 FAILED: Slot không giữ được trạng thái is_locked=true khi reload!');
    }

    // 3. Giả lập Mobile App bấm lại vào slot để HỦY CHỌN (release_slot)
    console.log('\n--- BƯỚC 3: Mobile App bấm lại slot để HỦY CHỌN (release_slot) ---');
    mobileSocket.emit('release_slot', {
      pitch_id: pitchId,
      date: testDate,
      start_time: startTime
    });

    await new Promise(r => setTimeout(r, 200));

    // Web Client reload lại lần nữa
    const afterReleaseRes = await new Promise((resolve, reject) => {
      http.get(`http://localhost:${PORT}/api/bookings/check-availability?date=${testDate}`, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => resolve(JSON.parse(body)));
      }).on('error', reject);
    });

    const pitchAfter = afterReleaseRes.data.find(p => p.pitch_id === pitchId);
    const slotAfter = pitchAfter.slots.find(s => s.start_time === startTime);

    console.log(`Slot #${pitchId} lúc ${startTime} sau khi nhả:`);
    console.log(`   is_locked = ${slotAfter.is_locked}`);
    console.log(`   is_available = ${slotAfter.is_available}`);

    if (slotAfter.is_locked === false && slotAfter.is_available === true) {
      console.log('✅ TEST 2 PASS: Slot đã được nhả về màu XANH (is_locked=false, is_available=true)!');
    } else {
      throw new Error('❌ TEST 2 FAILED: Slot vẫn bị khóa sau khi release!');
    }

    mobileSocket.disconnect();

    console.log('\n===============================================================');
    console.log('🎉 TOÀN BỘ CÁC BÀI TEST PHASE 6 ĐÃ VƯỢT QUA 100%!');
    console.log('===============================================================\n');

  } catch (err) {
    console.error('\n❌ TEST PHASE 6 THẤT BẠI:', err.message);
    process.exitCode = 1;
  } finally {
    server.close();
  }
}

runPhase6Tests();
