const http = require('http');
const ioClient = require('socket.io-client');
const { app, server } = require('../backend/server');
const { getHeldSlotsForDate } = require('../backend/socket');

async function runPhase8Tests() {
  console.log('========================================================================');
  console.log('🧪 BẮT ĐẦU KIỂM THỬ TỰ ĐỘNG PHASE 8: SỬA LỖI MODAL BÀN LỄ TÂN & NHẢ SLOT KHI GIẢM THỜI LƯỢNG');
  console.log('========================================================================\n');

  const PORT = 5006;
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`🚀 Backend Test Server đang chạy tại http://localhost:${PORT}`);

  try {
    const testDate = '2026-11-29';
    const pitchId = 4;

    // 1. Kết nối 2 client socket (Client 1: Khách hàng A, Client 2: Khách hàng B / Web Admin)
    const client1 = ioClient(`http://localhost:${PORT}`, {
      transports: ['websocket'],
      forceNew: true
    });
    const client2 = ioClient(`http://localhost:${PORT}`, {
      transports: ['websocket'],
      forceNew: true
    });

    await Promise.all([
      new Promise((resolve) => client1.on('connect', resolve)),
      new Promise((resolve) => client2.on('connect', resolve))
    ]);
    console.log(`✅ Client 1 connected: ${client1.id}`);
    console.log(`✅ Client 2 connected: ${client2.id}`);

    client1.emit('subscribe_date', testDate);
    client2.emit('subscribe_date', testDate);
    await new Promise(r => setTimeout(r, 100));

    // Lắng nghe sự kiện trên Client 2
    const client2Events = [];
    client2.on('slot_locked', (data) => client2Events.push({ event: 'slot_locked', data }));
    client2.on('slot_unlocked', (data) => client2Events.push({ event: 'slot_unlocked', data }));

    // ===================================================================
    // KỊCH BẢN 1: Khách A chọn 90 phút (18:00 -> 19:30, chiếm 3 ô)
    // ===================================================================
    console.log('\n--- KỊCH BẢN 1: Khách hàng A chọn 90 phút (18:00 -> 19:30) ---');
    client1.emit('hold_slot', {
      pitch_id: pitchId,
      date: testDate,
      start_time: '18:00:00',
      end_time: '19:30:00'
    });

    await new Promise(r => setTimeout(r, 200));

    // Kiểm tra API check-availability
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

    console.log(`Slot 1 [18:00:00 - 18:30:00]: is_locked = ${slot1_90.is_locked}`);
    console.log(`Slot 2 [18:30:00 - 19:00:00]: is_locked = ${slot2_90.is_locked}`);
    console.log(`Slot 3 [19:00:00 - 19:30:00]: is_locked = ${slot3_90.is_locked}`);
    console.log(`Slot 4 [19:30:00 - 20:00:00]: is_locked = ${slot4_90.is_locked}`);

    if (slot1_90.is_locked && slot2_90.is_locked && slot3_90.is_locked && !slot4_90.is_locked) {
      console.log('✅ TEST 1 PASS: Trận 90 phút đã khóa chính xác 3 ô liên tục!');
    } else {
      throw new Error('❌ TEST 1 FAILED: Số slot bị khóa không đúng cho trận 90 phút!');
    }

    // ===================================================================
    // KỊCH BẢN 2: Khách A GIẢM THỜI LƯỢNG từ 90p về 60p (18:00 -> 19:00)
    // Server phải nhả slot dôi dư (19:00 -> 19:30) cho Client 2
    // ===================================================================
    console.log('\n--- KỊCH BẢN 2: Khách hàng A giảm thời lượng từ 90p xuống 60p (18:00 -> 19:00) ---');
    client2Events.length = 0; // Clear events

    client1.emit('hold_slot', {
      pitch_id: pitchId,
      date: testDate,
      start_time: '18:00:00',
      end_time: '19:00:00'
    });

    await new Promise(r => setTimeout(r, 200));

    // Kiểm tra xem Client 2 có nhận được event slot_unlocked cho slot dôi dư không
    const unlockEvent = client2Events.find(e => e.event === 'slot_unlocked');
    console.log('Client 2 nhận được event giải phóng:', unlockEvent);

    if (unlockEvent &&
        unlockEvent.data.start_time === '19:00:00' &&
        unlockEvent.data.end_time === '19:30:00' &&
        unlockEvent.data.reason === 'duration_reduced') {
      console.log('✅ TEST 2A PASS: Client 2 đã nhận được tín hiệu slot_unlocked chính xác cho slot dôi dư [19:00:00 - 19:30:00]!');
    } else {
      throw new Error('❌ TEST 2A FAILED: Server không phát sóng slot_unlocked cho slot dôi dư khi giảm thời lượng!');
    }

    // Kiểm tra API check-availability sau khi giảm thời lượng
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
      console.log('✅ TEST 2B PASS: Sau khi giảm về 60p, ô dôi dư [19:00:00 - 19:30:00] ĐÃ ĐƯỢC NHẢ VỀ MÀU XANH THÀNH CÔNG!');
    } else {
      throw new Error('❌ TEST 2B FAILED: Ô dôi dư vẫn bị kẹt màu vàng sau khi giảm thời lượng!');
    }

    // ===================================================================
    // KỊCH BẢN 3: Khách A tăng lên 120p rồi giảm ngay về 60p
    // ===================================================================
    console.log('\n--- KỊCH BẢN 3: Khách hàng A tăng lên 120p rồi giảm về 60p ---');
    // Tăng lên 120p
    client1.emit('hold_slot', {
      pitch_id: pitchId,
      date: testDate,
      start_time: '18:00:00',
      end_time: '20:00:00'
    });
    await new Promise(r => setTimeout(r, 200));

    // Giảm về 60p
    client2Events.length = 0;
    client1.emit('hold_slot', {
      pitch_id: pitchId,
      date: testDate,
      start_time: '18:00:00',
      end_time: '19:00:00'
    });
    await new Promise(r => setTimeout(r, 200));

    const unlockEvent120 = client2Events.find(e => e.event === 'slot_unlocked');
    console.log('Client 2 nhận được event giải phóng từ 120p về 60p:', unlockEvent120);

    if (unlockEvent120 &&
        unlockEvent120.data.start_time === '19:00:00' &&
        unlockEvent120.data.end_time === '20:00:00') {
      console.log('✅ TEST 3 PASS: Cắt giảm từ 120p về 60p đã nhả toàn bộ 2 ô dôi dư [19:00:00 - 20:00:00]!');
    } else {
      throw new Error('❌ TEST 3 FAILED: Không nhả đủ các ô dôi dư khi giảm từ 120p về 60p!');
    }

    // ===================================================================
    // KỊCH BẢN 4: Khách A hủy chọn hoàn toàn (release_slot)
    // ===================================================================
    console.log('\n--- KỊCH BẢN 4: Khách hàng A hủy chọn hoàn toàn (release_slot) ---');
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
    const anyLocked = pitchFinal.slots.some(s => s.is_locked);
    if (!anyLocked) {
      console.log('✅ TEST 4 PASS: Khi bấm hủy, toàn bộ các slot đều trở lại màu xanh sạch sẽ!');
    } else {
      throw new Error('❌ TEST 4 FAILED: Vẫn còn slot bị kẹt sau khi release_slot!');
    }

    client1.disconnect();
    client2.disconnect();

    console.log('\n========================================================================');
    console.log('🎉 TẤT CẢ CÁC BÀI TEST PHASE 8 ĐỀU ĐÃ VƯỢT QUA 100%!');
    console.log('========================================================================');

  } finally {
    server.close();
  }
}

runPhase8Tests().catch(err => {
  console.error('\n❌ LỖI TRONG QUÁ TRÌNH KIỂM THỬ:', err);
  process.exit(1);
});
