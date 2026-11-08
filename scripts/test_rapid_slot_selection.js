const http = require('http');
const ioClient = require('socket.io-client');
const { app, server } = require('../backend/server');
const { getHeldSlotsForDate } = require('../backend/socket');

async function runRapidSelectionTest() {
  console.log('===============================================================');
  console.log('🧪 BẮT ĐẦU KIỂM THỬ: BẤM CHỌN SLOT NHANH LIÊN TỤC (TASK-P6-03)');
  console.log('===============================================================\n');

  const PORT = 5004;
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`🚀 Backend Test Server đang chạy tại http://localhost:${PORT}`);

  try {
    const testDate = '2026-11-25';
    const pitchId = 4;
    const slots = ['18:00:00', '18:30:00', '19:00:00', '19:30:00'];

    console.log('\n--- BƯỚC 1: Mobile App kết nối Socket ---');
    const mobileSocket = ioClient(`http://localhost:${PORT}`, {
      transports: ['websocket'],
      forceNew: true
    });

    await new Promise((resolve) => mobileSocket.on('connect', resolve));
    console.log(`✅ Mobile App Socket connected: ${mobileSocket.id}`);

    mobileSocket.emit('subscribe_date', testDate);

    // Giả lập người dùng bấm liên tục thật nhanh qua 4 slot (mỗi 30ms bấm 1 slot)
    console.log('\n--- BƯỚC 2: Giả lập người dùng bấm liên tục thật nhanh qua 4 slot ---');
    for (let i = 0; i < slots.length; i++) {
      const slotTime = slots[i];
      console.log(`   👉 Bấm chọn slot [${slotTime}]`);
      mobileSocket.emit('hold_slot', {
        pitch_id: pitchId,
        date: testDate,
        start_time: slotTime,
        end_time: '20:30:00'
      });
      await new Promise(r => setTimeout(r, 30));
    }

    // Chờ 250ms để socket hoàn tất xử lý
    await new Promise(r => setTimeout(r, 250));

    // Kiểm tra danh sách held slots trên Server
    const currentHolds = getHeldSlotsForDate(testDate);
    console.log('\nDanh sách slot đang bị giữ trên Server:', currentHolds);

    if (currentHolds.length === 1 && currentHolds[0].start_time === '19:30:00') {
      console.log('✅ TEST SERVER PASS: Server đã tự động dọn dẹp các slot cũ, chỉ giữ DUY NHẤT 1 slot cuối cùng (19:30:00)!');
    } else {
      throw new Error(`❌ TEST SERVER FAILED: Số slot bị giữ là ${currentHolds.length} (kỳ vọng đúng 1 slot)!`);
    }

    // Gọi API check-availability
    console.log('\n--- BƯỚC 3: Kiểm tra API check-availability (đối chiếu ma trận slot) ---');
    const availabilityRes = await new Promise((resolve, reject) => {
      http.get(`http://localhost:${PORT}/api/bookings/check-availability?date=${testDate}`, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => resolve(JSON.parse(body)));
      }).on('error', reject);
    });

    const pitchData = availabilityRes.data.find(p => p.pitch_id === pitchId);
    
    // Các slot 18:00, 18:30, 19:00 phải được trả về màu Xanh (is_locked = false)
    const prevSlots = ['18:00:00', '18:30:00', '19:00:00'];
    for (const st of prevSlots) {
      const s = pitchData.slots.find(x => x.start_time === st);
      console.log(`Slot [${st}]: is_locked = ${s.is_locked}, is_available = ${s.is_available}`);
      if (s.is_locked !== false || s.is_available !== true) {
        throw new Error(`❌ Slot [${st}] bị kẹt màu vàng!`);
      }
    }
    console.log('✅ TEST CLIENT PASS: Tất cả 3 slot cũ (18:00, 18:30, 19:00) đều ở màu XANH (không bị kẹt vàng)!');

    // Slot 19:30:00 phải là slot duy nhất màu Vàng (is_locked = true)
    const lastSlot = pitchData.slots.find(x => x.start_time === '19:30:00');
    console.log(`Slot cuối [19:30:00]: is_locked = ${lastSlot.is_locked}, is_available = ${lastSlot.is_available}`);
    if (lastSlot.is_locked === true && lastSlot.is_available === false) {
      console.log('✅ TEST PASS: Slot cuối cùng (19:30:00) hiển thị chính xác màu VÀNG!');
    } else {
      throw new Error('❌ Slot cuối cùng không ở màu vàng!');
    }

    // Hủy chọn slot cuối cùng
    console.log('\n--- BƯỚC 4: Hủy chọn slot cuối cùng (release_slot) ---');
    mobileSocket.emit('release_slot', {
      pitch_id: pitchId,
      date: testDate,
      start_time: '19:30:00'
    });

    await new Promise(r => setTimeout(r, 200));

    const finalHolds = getHeldSlotsForDate(testDate);
    if (finalHolds.length === 0) {
      console.log('✅ TEST PASS: Đã nhả toàn bộ slot, không còn slot nào bị giữ!');
    } else {
      throw new Error('❌ Vẫn còn slot bị giữ sau khi hủy!');
    }

    mobileSocket.disconnect();

    console.log('\n===============================================================');
    console.log('🎉 TOÀN BỘ CÁC BÀI TEST TASK-P6-03 ĐÃ VƯỢT QUA 100%!');
    console.log('===============================================================\n');

  } catch (err) {
    console.error('\n❌ KIỂM THỬ THẤT BẠI:', err.message);
    process.exitCode = 1;
  } finally {
    server.close();
  }
}

runRapidSelectionTest();
