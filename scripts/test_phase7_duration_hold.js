const http = require('http');
const ioClient = require('socket.io-client');
const { app, server } = require('../backend/server');
const { getHeldSlotsForDate } = require('../backend/socket');

async function runPhase7Tests() {
  console.log('========================================================================');
  console.log('🧪 BẮT ĐẦU KIỂM THỬ TỰ ĐỘNG PHASE 7: GIỮ ĐỦ SỐ SLOT THEO THỜI LƯỢNG');
  console.log('========================================================================\n');

  const PORT = 5005;
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`🚀 Backend Test Server đang chạy tại http://localhost:${PORT}`);

  try {
    const testDate = '2026-11-28';
    const pitchId = 4;

    // 1. Kết nối Socket Client 1 (Mobile App)
    console.log('\n--- BƯỚC 1: Mobile App chọn trận đấu 60 phút (18:00 -> 19:00) ---');
    const client1 = ioClient(`http://localhost:${PORT}`, {
      transports: ['websocket'],
      forceNew: true
    });
    await new Promise((resolve) => client1.on('connect', resolve));
    console.log(`✅ Client 1 connected: ${client1.id}`);

    client1.emit('subscribe_date', testDate);

    // Gửi hold_slot 60 phút (chiếm 2 slot: 18:00-18:30 và 18:30-19:00)
    client1.emit('hold_slot', {
      pitch_id: pitchId,
      date: testDate,
      start_time: '18:00:00',
      end_time: '19:00:00'
    });

    await new Promise(r => setTimeout(r, 200));

    // Gọi API check-availability
    console.log('\n--- BƯỚC 2: Kiểm tra API check-availability cho trận 60 phút ---');
    const res60 = await new Promise((resolve, reject) => {
      http.get(`http://localhost:${PORT}/api/bookings/check-availability?date=${testDate}`, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => resolve(JSON.parse(body)));
      }).on('error', reject);
    });

    const pitch60 = res60.data.find(p => p.pitch_id === pitchId);
    const slot1_60 = pitch60.slots.find(s => s.start_time === '18:00:00');
    const slot2_60 = pitch60.slots.find(s => s.start_time === '18:30:00');
    const slot3_60 = pitch60.slots.find(s => s.start_time === '19:00:00');

    console.log(`Slot 1 [18:00:00 - 18:30:00]: is_locked = ${slot1_60.is_locked}`);
    console.log(`Slot 2 [18:30:00 - 19:00:00]: is_locked = ${slot2_60.is_locked}`);
    console.log(`Slot 3 [19:00:00 - 19:30:00]: is_locked = ${slot3_60.is_locked}`);

    if (slot1_60.is_locked === true && slot2_60.is_locked === true && slot3_60.is_locked === false) {
      console.log('✅ TEST 1 PASS: Trận 60 phút đã giữ CHÍNH XÁC CẢ 2 SLOT (18:00 và 18:30)!');
    } else {
      throw new Error('❌ TEST 1 FAILED: Không giữ đủ 2 slot cho thời lượng 60 phút!');
    }

    // 2. Chuyển sang thời lượng 90 phút (18:00 -> 19:30)
    console.log('\n--- BƯỚC 3: Đổi thời lượng lên 90 phút (chiếm 3 slot: 18:00, 18:30, 19:00) ---');
    client1.emit('hold_slot', {
      pitch_id: pitchId,
      date: testDate,
      start_time: '18:00:00',
      end_time: '19:30:00'
    });

    await new Promise(r => setTimeout(r, 200));

    const res90 = await new Promise((resolve, reject) => {
      http.get(`http://localhost:${PORT}/api/bookings/check-availability?date=${testDate}`, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => resolve(JSON.parse(body)));
      }).on('error', reject);
    });

    const pitch90 = res90.data.find(p => p.pitch_id === pitchId);
    const slot1_90 = pitch90.slots.find(s => s.start_time === '18:00:00');
    const slot2_90 = pitch90.slots.find(s => s.start_time === '18:30:00');
    const slot3_90 = pitch90.slots.find(s => s.start_time === '19:00:00');
    const slot4_90 = pitch90.slots.find(s => s.start_time === '19:30:00');

    console.log(`Slot 1 [18:00:00]: is_locked = ${slot1_90.is_locked}`);
    console.log(`Slot 2 [18:30:00]: is_locked = ${slot2_90.is_locked}`);
    console.log(`Slot 3 [19:00:00]: is_locked = ${slot3_90.is_locked}`);
    console.log(`Slot 4 [19:30:00]: is_locked = ${slot4_90.is_locked}`);

    if (slot1_90.is_locked === true && slot2_90.is_locked === true && slot3_90.is_locked === true && slot4_90.is_locked === false) {
      console.log('✅ TEST 2 PASS: Đổi sang 90 phút đã giữ CHÍNH XÁC CẢ 3 SLOT!');
    } else {
      throw new Error('❌ TEST 2 FAILED: Không giữ đủ 3 slot cho thời lượng 90 phút!');
    }

    // 3. Khách khác (Client 2) cố gắng giữ slot 18:30 -> Phải bị từ chối hold_failed
    console.log('\n--- BƯỚC 4: Client 2 cố gắng giữ slot trùng 18:30 -> Kỳ vọng hold_failed ---');
    const client2 = ioClient(`http://localhost:${PORT}`, {
      transports: ['websocket'],
      forceNew: true
    });
    await new Promise((resolve) => client2.on('connect', resolve));

    let holdFailedReceived = false;
    client2.on('hold_failed', (data) => {
      console.log('   Received hold_failed:', data.message);
      holdFailedReceived = true;
    });

    client2.emit('hold_slot', {
      pitch_id: pitchId,
      date: testDate,
      start_time: '18:30:00',
      end_time: '19:30:00'
    });

    await new Promise(r => setTimeout(r, 200));

    if (holdFailedReceived) {
      console.log('✅ TEST 3 PASS: Client 2 bị chặn hold_failed chính xác do slot 18:30 đang nằm trong khoảng giữ chỗ 90p!');
    } else {
      throw new Error('❌ TEST 3 FAILED: Client 2 không nhận được hold_failed!');
    }

    // 4. Nhả toàn bộ giữ chỗ
    console.log('\n--- BƯỚC 5: Nhả giữ chỗ (release_slot) ---');
    client1.emit('release_slot', {
      pitch_id: pitchId,
      date: testDate,
      start_time: '18:00:00'
    });

    await new Promise(r => setTimeout(r, 200));

    const resFinal = await new Promise((resolve, reject) => {
      http.get(`http://localhost:${PORT}/api/bookings/check-availability?date=${testDate}`, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => resolve(JSON.parse(body)));
      }).on('error', reject);
    });

    const pitchFinal = resFinal.data.find(p => p.pitch_id === pitchId);
    const s1 = pitchFinal.slots.find(s => s.start_time === '18:00:00');
    const s2 = pitchFinal.slots.find(s => s.start_time === '18:30:00');
    const s3 = pitchFinal.slots.find(s => s.start_time === '19:00:00');

    if (s1.is_locked === false && s2.is_locked === false && s3.is_locked === false) {
      console.log('✅ TEST 4 PASS: Toàn bộ 3 slot đã được nhả về màu XANH thành công!');
    } else {
      throw new Error('❌ TEST 4 FAILED: Các slot chưa được nhả về xanh!');
    }

    client1.disconnect();
    client2.disconnect();

    console.log('\n========================================================================');
    console.log('🎉 TOÀN BỘ CÁC BÀI TEST PHASE 7 ĐÃ VƯỢT QUA 100%!');
    console.log('========================================================================\n');

  } catch (err) {
    console.error('\n❌ KIỂM THỬ PHASE 7 THẤT BẠI:', err.message);
    process.exitCode = 1;
  } finally {
    server.close();
  }
}

runPhase7Tests();
