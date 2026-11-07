const http = require('http');
const express = require('../backend/node_modules/express');
const { io: ioClient } = require('../backend/node_modules/socket.io-client');
const { 
  initSocket, 
  broadcastBookingCreated, 
  broadcastBookingCancelled, 
  broadcastPitchStatusChanged 
} = require('../backend/socket');

async function runSocketTest() {
  console.log('=== TEST TOÀN DIỆN REAL-TIME WEBSOCKET (SOCKET.IO) ===\n');

  const app = express();
  const server = http.createServer(app);
  const PORT = 5099;

  // Khởi tạo Socket.io trên server
  initSocket(server);

  await new Promise(resolve => server.listen(PORT, resolve));
  console.log(`[1] Test Server đã khởi chạy tại port ${PORT}`);

  // Khởi tạo Client Socket kết nối vào Server
  const clientSocket = ioClient(`http://localhost:${PORT}`, {
    transports: ['websocket'],
    reconnection: false
  });

  let eventsReceived = {
    slot_locked: false,
    slot_unlocked: false,
    booking_created: false,
    booking_cancelled: false,
    pitch_status_changed: false
  };

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error(`Timeout: Các event chưa nhận được: ${JSON.stringify(eventsReceived)}`));
    }, 6000);

    clientSocket.on('connect', () => {
      console.log(`[2] Client kết nối WebSocket thành công! Socket ID: ${clientSocket.id}`);

      // Client subscribe vào ngày 2026-11-20
      clientSocket.emit('subscribe_date', '2026-11-20');
      console.log('[3] Client đã gửi "subscribe_date" cho ngày: 2026-11-20');

      setTimeout(() => {
        console.log('[4] Test 1: Khách yêu cầu Tạm Giữ Slot (hold_slot)...');
        clientSocket.emit('hold_slot', {
          pitch_id: 2,
          date: '2026-11-20',
          start_time: '19:00:00',
          end_time: '20:30:00'
        });
      }, 200);
    });

    clientSocket.on('slot_locked', (data) => {
      console.log(' -> [EVENT NHẬN ĐƯỢC] "slot_locked":', JSON.stringify(data));
      if (data.pitch_id === 2 && data.date === '2026-11-20') {
        eventsReceived.slot_locked = true;

        // Tiếp tục test release_slot
        console.log('[5] Test 2: Khách hủy form nhả giữ chỗ (release_slot)...');
        clientSocket.emit('release_slot', {
          pitch_id: 2,
          date: '2026-11-20',
          start_time: '19:00:00'
        });
      }
      checkDone();
    });

    clientSocket.on('slot_unlocked', (data) => {
      console.log(' -> [EVENT NHẬN ĐƯỢC] "slot_unlocked":', JSON.stringify(data));
      if (data.pitch_id === 2 && data.reason === 'user_cancelled') {
        eventsReceived.slot_unlocked = true;

        // Tiếp tục test broadcast các sự kiện tạo/hủy đơn
        console.log('[6] Test 3: Kích hoạt Broadcast booking_created, booking_cancelled, pitch_status_changed...');
        broadcastBookingCreated({
          id: 999,
          pitch_id: 1,
          booking_date: '2026-11-20',
          start_time: '18:00:00',
          end_time: '19:30:00',
          customer_name: 'Nguyễn Văn Test',
          status: 'confirmed',
          total_price: 375000
        });

        broadcastBookingCancelled({
          booking_id: 999,
          pitch_id: 1,
          booking_date: '2026-11-20',
          start_time: '18:00:00',
          end_time: '19:30:00'
        });

        broadcastPitchStatusChanged(1, 'maintenance');
      }
      checkDone();
    });

    clientSocket.on('booking_created', (data) => {
      console.log(' -> [EVENT NHẬN ĐƯỢC] "booking_created":', JSON.stringify(data));
      if (data.booking_id === 999 && data.pitch_id === 1) {
        eventsReceived.booking_created = true;
      }
      checkDone();
    });

    clientSocket.on('booking_cancelled', (data) => {
      console.log(' -> [EVENT NHẬN ĐƯỢC] "booking_cancelled":', JSON.stringify(data));
      if (data.booking_id === 999 && data.pitch_id === 1) {
        eventsReceived.booking_cancelled = true;
      }
      checkDone();
    });

    clientSocket.on('pitch_status_changed', (data) => {
      console.log(' -> [EVENT NHẬN ĐƯỢC] "pitch_status_changed":', JSON.stringify(data));
      if (data.pitch_id === 1 && data.status === 'maintenance') {
        eventsReceived.pitch_status_changed = true;
      }
      checkDone();
    });

    function checkDone() {
      if (eventsReceived.slot_locked &&
          eventsReceived.slot_unlocked &&
          eventsReceived.booking_created && 
          eventsReceived.booking_cancelled && 
          eventsReceived.pitch_status_changed) {
        clearTimeout(timeout);
        resolve();
      }
    }
  });

  console.log('\n[7] KẾT QUẢ KIỂM THỬ:');
  console.log(' - Event slot_locked (Tạm giữ slot - Vàng): PASS');
  console.log(' - Event slot_unlocked (Nhả slot giữ - Xanh): PASS');
  console.log(' - Event booking_created (Khóa slot đặt thành công - Đỏ): PASS');
  console.log(' - Event booking_cancelled (Hủy đơn trả slot - Xanh): PASS');
  console.log(' - Event pitch_status_changed (Bảo trì toàn sân): PASS');
  console.log('\n=> TOÀN BỘ PHASE 2 REAL-TIME WEBSOCKET ENGINE ĐẠT 100% TIÊU CHUẨN!\n');

  clientSocket.disconnect();
  server.close();
  process.exit(0);
}

runSocketTest().catch(err => {
  console.error('[FAIL] Test gặp lỗi:', err);
  process.exit(1);
});
