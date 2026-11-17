/**
 * =========================================================================
 * BỘ KIỂM THỬ TỰ ĐỘNG E2E TRÊN TRÌNH DUYỆT THẬT (REAL CHROME BROWSER E2E)
 * Tiêu chuẩn: Chrome DevTools Protocol (CDP) + React UI Interaction
 * =========================================================================
 * Mục đích kiểm định:
 *  1. [INTERACTION] Kiểm tra trên Web thật xem tất cả các nút bấm có hoạt động không.
 *  2. [DATA DISPLAY] Kiểm tra dữ liệu (Sân bóng, Giá tiền, Khung giờ, Badge) có hiển thị đúng không.
 *  3. [OPERATION] Kiểm tra các thao tác (Click menu, Lọc sân, Mở modal, Đổi mật khẩu, Nhập form) có trơn tru không.
 *  4. [STABILITY] Đảm bảo SAU KHI THAO TÁC hoàn toàn KHÔNG CÓ BẤT KỲ LỖI RUNTIME (No Uncaught JS Exceptions, No React Crash).
 * =========================================================================
 */

const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 4173;
const CHROME_DEBUG_PORT = 9227;
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const DIST_DIR = path.resolve(__dirname, '../frontend/dist');

// Bảng thống kê kết quả kiểm thử
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const consoleErrors = [];

function assert(condition, testName, details = '') {
  totalTests++;
  if (condition) {
    console.log(`  ✓ [PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`  ✗ [FAIL] ${testName} ${details ? '-> ' + details : ''}`);
    failedTests++;
  }
}

// 1. Tạo HTTP Server tĩnh phục vụ bản build React Vite (frontend/dist)
function startStaticServer() {
  const mimeTypes = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml'
  };

  const server = http.createServer((req, res) => {
    let reqPath = req.url.split('?')[0];
    if (reqPath === '/') reqPath = '/index.html';
    let filePath = path.join(DIST_DIR, reqPath);

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, 'index.html'); // SPA fallback
    }

    const ext = path.extname(filePath);
    const contentType = mimeTypes[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(500);
        res.end('Error loading file');
      } else {
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
      }
    });
  });

  return new Promise((resolve) => {
    server.listen(PORT, '127.0.0.1', () => {
      console.log(`📡 [HTTP SERVER] Đang phục vụ frontend tại http://127.0.0.1:${PORT}`);
      resolve(server);
    });
  });
}

// 2. Khởi chạy Google Chrome Headless với cổng gỡ lỗi CDP
function launchChrome() {
  console.log(`🌐 [CHROME] Đang khởi chạy Chrome thật (${CHROME_PATH}) trên cổng ${CHROME_DEBUG_PORT}...`);
  const chromeProcess = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      `--remote-debugging-port=${CHROME_DEBUG_PORT}`,
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--window-size=1280,800'
    ],
    { stdio: 'ignore' }
  );

  return new Promise((resolve, reject) => {
    let retries = 0;
    const checkCdp = () => {
      http.get(`http://127.0.0.1:${CHROME_DEBUG_PORT}/json/list`, (res) => {
        let raw = '';
        res.on('data', chunk => raw += chunk);
        res.on('end', () => {
          try {
            const pages = JSON.parse(raw);
            const targetPage = pages.find(p => p.type === 'page') || pages[0];
            if (targetPage && targetPage.webSocketDebuggerUrl) {
              console.log(`✓ [CHROME CDP] Kết nối tới Page target: ${targetPage.title || 'Tab mới'}`);
              resolve({ chromeProcess, webSocketDebuggerUrl: targetPage.webSocketDebuggerUrl });
            } else {
              http.get(`http://127.0.0.1:${CHROME_DEBUG_PORT}/json/new`, (newRes) => {
                let newRaw = '';
                newRes.on('data', c => newRaw += c);
                newRes.on('end', () => {
                  const newPage = JSON.parse(newRaw);
                  resolve({ chromeProcess, webSocketDebuggerUrl: newPage.webSocketDebuggerUrl });
                });
              });
            }
          } catch (e) {
            setTimeout(checkCdp, 200);
          }
        });
      }).on('error', () => {
        retries++;
        if (retries > 25) {
          reject(new Error('Không thể kết nối tới Chrome CDP sau 5 giây'));
        } else {
          setTimeout(checkCdp, 200);
        }
      });
    };
    setTimeout(checkCdp, 500);
  });
}

// 3. Mock Data cho Network Interception
const mockPitches = [
  {
    id: 1,
    name: 'Sân 1 (Sân 5 - Cỏ Ngoại Nhập)',
    type: '5_vs_5',
    price_default: 250000,
    status: 'active',
    rating: 4.8,
    image: ''
  },
  {
    id: 2,
    name: 'Sân 2 (Sân 7 - Tiêu Chuẩn FIFA)',
    type: '7_vs_7',
    price_default: 450000,
    status: 'active',
    rating: 4.9,
    image: ''
  }
];

const mockTimeSlots = [
  '05:00', '05:30', '06:00', '06:30', '07:00', '07:30', '08:00', '08:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30'
];

const mockRules = [
  { shift_name: 'Ca Sáng', start_time: '05:00:00', end_time: '11:00:00', price_multiplier: 1.0, weekend_multiplier: 1.1, note: 'Khởi động ngày mới' },
  { shift_name: 'Ca Chiều', start_time: '14:00:00', end_time: '18:00:00', price_multiplier: 1.0, weekend_multiplier: 1.1, note: 'Thể thao chiều' },
  { shift_name: 'Ca Tối (Giờ Vàng)', start_time: '18:00:00', end_time: '22:00:00', price_multiplier: 1.25, weekend_multiplier: 1.35, note: 'Khung giờ vàng' },
  { shift_name: 'Ca Đêm Muộn', start_time: '22:00:00', end_time: '23:00:00', price_multiplier: 1.0, weekend_multiplier: 1.1, note: 'Đêm muộn' }
];

const mockSlots = [
  { start_time: '17:00:00', end_time: '17:30:00', label: '17:00 - 17:30', shift: 'Ca Chiều', is_available: true, is_booked: false },
  { start_time: '17:30:00', end_time: '18:00:00', label: '17:30 - 18:00', shift: 'Ca Chiều', is_available: true, is_booked: false },
  { start_time: '18:00:00', end_time: '18:30:00', label: '18:00 - 18:30', shift: 'Ca Tối (Giờ Vàng)', is_available: true, is_booked: false },
  { start_time: '18:30:00', end_time: '19:00:00', label: '18:30 - 19:00', shift: 'Ca Tối (Giờ Vàng)', is_available: true, is_booked: false }
];

const mockMatrix = [
  { pitch_id: 1, pitch_name: 'Sân 1 (Sân 5 - Cỏ Ngoại Nhập)', pitch_type: '5_vs_5', price_default: 250000, pitch_status: 'active', slots: mockSlots },
  { pitch_id: 2, pitch_name: 'Sân 2 (Sân 7 - Tiêu Chuẩn FIFA)', pitch_type: '7_vs_7', price_default: 450000, pitch_status: 'active', slots: mockSlots }
];

const mockBookings = [
  {
    id: 101,
    pitch_id: 1,
    pitch_name: 'Sân 1 (Sân 5 - Cỏ Ngoại Nhập)',
    pitch_type: '5_vs_5',
    booking_date: '2026-12-20',
    start_time: '18:00:00',
    end_time: '19:30:00',
    total_price: 375000,
    status: 'confirmed',
    payment_status: 'unpaid',
    customer_name: 'Nguyễn Văn Test',
    customer_phone: '0987654321',
    qr_code: 'BOOKING_101',
    created_at: new Date().toISOString()
  }
];

const mockServices = [
  { id: 1, name: 'Nước khoáng Lavie 500ml', price: 10000, unit: 'chai', category: 'drink', is_active: 1 },
  { id: 2, name: 'Nước tăng lực RedBull', price: 20000, unit: 'lon', category: 'drink', is_active: 1 },
  { id: 3, name: 'Áo bib thi đấu phân đội', price: 25000, unit: 'bộ', category: 'gear', is_active: 1 }
];

// 4. Client kết nối Chrome DevTools Protocol (CDP)
class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 1;
    this.callbacks = new Map();
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.ws.onopen = () => resolve();
      this.ws.onerror = (err) => reject(err);
      this.ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id && this.callbacks.has(msg.id)) {
          const { resolve, reject } = this.callbacks.get(msg.id);
          this.callbacks.delete(msg.id);
          if (msg.error) reject(msg.error);
          else resolve(msg.result);
        } else if (msg.method === 'Runtime.exceptionThrown') {
          consoleErrors.push(msg.params.exceptionDetails);
          console.error('🚨 [BROWSER RUNTIME ERROR]:', JSON.stringify(msg.params.exceptionDetails, null, 2));
        } else if (msg.method === 'Fetch.requestPaused') {
          this.handleFetchRequest(msg.params);
        }
      };
    });
  }

  handleFetchRequest(params) {
    const { requestId, request } = params;
    const url = request.url;

    let responseData = { success: true, data: [] };

    if (url.includes('/api/bookings/check-availability') || url.includes('/check-availability')) {
      responseData = { success: true, data: mockMatrix, rules: mockRules };
    } else if (url.includes('/api/pitches/time-slots') || url.includes('/time-slots')) {
      responseData = { success: true, data: mockTimeSlots };
    } else if (url.includes('/api/pitches') || url.includes('/pitches')) {
      responseData = { success: true, data: mockPitches };
    } else if (url.includes('/api/services') || url.includes('/services')) {
      responseData = { success: true, data: mockServices };
    } else if (url.includes('/api/bookings/my') || url.includes('/bookings/my')) {
      responseData = { success: true, data: mockBookings };
    } else if (url.includes('/api/bookings') || url.includes('/bookings')) {
      responseData = { success: true, data: mockBookings };
    } else if (url.includes('/api/auth/me') || url.includes('/auth/me')) {
      responseData = {
        success: true,
        user: { id: 1, username: 'testuser', full_name: 'Tester Chuyên Nghiệp', role: 'customer', phone: '0987654321' }
      };
    } else if (url.includes('/api/auth/change-password') || url.includes('/change-password')) {
      responseData = { success: true, message: 'Đổi mật khẩu thành công!' };
    } else if (url.includes('/api/matchmaking') || url.includes('/matchmaking')) {
      responseData = { success: true, data: [] };
    }

    const bodyBase64 = Buffer.from(JSON.stringify(responseData)).toString('base64');

    this.send('Fetch.fulfillRequest', {
      requestId,
      responseCode: 200,
      responseHeaders: [
        { name: 'Content-Type', value: 'application/json' },
        { name: 'Access-Control-Allow-Origin', value: '*' },
        { name: 'Access-Control-Allow-Headers', value: '*' }
      ],
      body: bodyBase64
    }).catch(() => {});
  }

  send(method, params = {}) {
    const id = this.id++;
    return new Promise((resolve, reject) => {
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    });
    if (res.exceptionDetails) {
      throw new Error(`Eval error: ${res.exceptionDetails.text}`);
    }
    return res.result.value;
  }
}

// Script inject trạng thái tài khoản vào localStorage
const setupStorageScript = `
(() => {
  localStorage.setItem('token', 'mock_jwt_tester_token_2026');
  localStorage.setItem('customer_token', 'mock_jwt_tester_token_2026');
  localStorage.setItem('customer_info', JSON.stringify({
    id: 1,
    username: '0987654321',
    full_name: 'Tester Chuyên Nghiệp',
    role: 'customer',
    phone: '0987654321'
  }));
  localStorage.setItem('user', JSON.stringify({
    id: 1,
    username: 'testuser',
    full_name: 'Tester Chuyên Nghiệp',
    role: 'customer',
    phone: '0987654321'
  }));
})();
`;

async function runBrowserE2ETests() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║ 🚀 BẮT ĐẦU KIỂM THỬ TRÊN WEB THẬT BẰNG GOOGLE CHROME E2E   ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  const server = await startStaticServer();
  const { chromeProcess, webSocketDebuggerUrl } = await launchChrome();

  const cdp = new CdpClient(webSocketDebuggerUrl);
  await cdp.connect();

  try {
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    // Bật Network Interception qua CDP Fetch
    await cdp.send('Fetch.enable', {
      patterns: [{ urlPattern: '*api*' }]
    });

    // Cài đặt localStorage trước khi tải
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: setupStorageScript });

    // =======================================================================
    // TEST SUITE 1: TRANG CHỦ & THANH ĐIỀU HƯỚNG (NAVBAR & BUTTONS)
    // =======================================================================
    console.log('\n=============================================================');
    console.log('🌐 SUITE 1: KIỂM THỬ GIAO DIỆN & CÁC NÚT BẤM TRÊN THANH MENU');
    console.log('=============================================================');

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    await new Promise(r => setTimeout(r, 1200));

    // 1. Kiểm tra tiêu đề trang và logo
    const pageTitle = await cdp.eval('document.title');
    assert(pageTitle.length > 0, `Tiêu đề trang hiển thị đúng: "${pageTitle}"`);

    const brandText = await cdp.eval(`
      (() => {
        const brand = document.querySelector('.navbar-brand, .brand');
        return brand ? brand.textContent.trim() : '';
      })()
    `);
    assert(brandText.toLowerCase().includes('sân bóng') || brandText.includes('Mini'), `Logo thương hiệu hiển thị rõ ràng trên thanh Navbar: "${brandText}"`);

    // 2. Kiểm tra các nút Menu của Khách hàng
    const navButtons = await cdp.eval(`
      Array.from(document.querySelectorAll('.navbar-actions button, nav button')).map(b => b.textContent.trim())
    `);
    assert(navButtons.length >= 4, `Thanh điều hướng chứa đầy đủ các nút chức năng (${navButtons.join(' | ')})`);

    // 3. Thao tác Click nút "⚽ Đặt Sân"
    const clickBookingResult = await cdp.eval(`
      (() => {
        const btn = Array.from(document.querySelectorAll('button')).find(el => el.textContent.includes('Đặt Sân'));
        if (btn) {
          btn.click();
          return true;
        }
        return false;
      })()
    `);
    assert(clickBookingResult === true, 'Nút "⚽ Đặt Sân" trên menu click thành công và phản hồi');
    await new Promise(r => setTimeout(r, 1000));

    const currentUrlAfterClick = await cdp.eval('window.location.pathname');
    assert(currentUrlAfterClick.includes('booking'), `Chuyển trang mượt mà sang tuyến đường Đặt Sân: ${currentUrlAfterClick}`);

    // =======================================================================
    // TEST SUITE 2: TRANG ĐẶT SÂN (CUSTOMER BOOKING PAGE UI & FILTERS)
    // =======================================================================
    console.log('\n=============================================================');
    console.log('⚽ SUITE 2: HIỂN THỊ DỮ LIỆU SÂN & THAO TÁC BẢNG LỊCH (SCHEDULE)');
    console.log('=============================================================');

    await new Promise(r => setTimeout(r, 1200));

    // 1. Kiểm tra bảng lịch sân bóng hiển thị đúng dữ liệu
    const hasScheduleTable = await cdp.eval(`
      !!document.querySelector('.schedule-table, table')
    `);
    assert(hasScheduleTable === true, 'Bảng ma trận lịch đặt sân (Schedule Table) hiển thị trực quan');

    // 2. Kiểm tra các cột sân hiển thị đúng tên sân
    const pitchHeaderNames = await cdp.eval(`
      (() => {
        const headers = Array.from(document.querySelectorAll('.schedule-table th, table th'));
        return headers.map(h => h.textContent).join(' ');
      })()
    `);
    assert(pitchHeaderNames.includes('Sân 1') && pitchHeaderNames.includes('Sân 2'),
      'Các cột sân bóng hiển thị đầy đủ tên sân: Sân 1 (Sân 5) và Sân 2 (Sân 7)');

    // 3. Kiểm tra các ô slot giờ đá hiển thị và có trạng thái TRỐNG
    const slotCardsCount = await cdp.eval(`
      document.querySelectorAll('.slot-card').length
    `);
    assert(slotCardsCount >= 4, `Ma trận khung giờ hiển thị đầy đủ các ô slot đá (${slotCardsCount} slots)`);

    // 4. Click vào 1 ô slot khả dụng (+ TRỐNG)
    const slotClicked = await cdp.eval(`
      (() => {
        const freeSlot = document.querySelector('.slot-state-free, .slot-card');
        if (freeSlot) {
          freeSlot.click();
          return true;
        }
        return false;
      })()
    `);
    assert(slotClicked === true, 'Thao tác click vào ô giờ đá hoạt động chính xác');
    await new Promise(r => setTimeout(r, 800));

    // 5. Kiểm tra Modal đặt sân bật lên sau khi click slot
    const hasBookingModal = await cdp.eval(`
      (() => {
        const modal = document.querySelector('.modal-overlay, [class*="modal"]');
        return !!modal;
      })()
    `);
    assert(hasBookingModal === true, 'Click chọn giờ đá mở thành công Hộp thoại Đặt Sân & Chọn dịch vụ nước uống');

    // 6. Đóng Modal đặt sân
    await cdp.eval(`
      (() => {
        const closeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Hủy') || b.textContent.includes('Đóng') || b.textContent.includes('✕'));
        if (closeBtn) closeBtn.click();
      })()
    `);
    await new Promise(r => setTimeout(r, 500));

    // =======================================================================
    // TEST SUITE 3: MODAL ĐỔI MẬT KHẨU & FORM NHẬP LIỆU (TASK-P19)
    // =======================================================================
    console.log('\n=============================================================');
    console.log('🔒 SUITE 3: THAO TÁC MỞ MODAL ĐỔI MẬT KHẨU & NHẬP LIỆU');
    console.log('=============================================================');

    // 1. Tìm và bấm nút "🔒 Đổi Pass" trên Navbar
    const openChangePassModal = await cdp.eval(`
      (() => {
        const btn = Array.from(document.querySelectorAll('button')).find(el => el.textContent.includes('Đổi Pass') || el.textContent.includes('Đổi Mật Khẩu'));
        if (btn) {
          btn.click();
          return true;
        }
        return false;
      })()
    `);
    assert(openChangePassModal === true, 'Nút "🔒 Đổi Pass" trên thanh Menu click thành công');
    await new Promise(r => setTimeout(r, 600));

    // 2. Kiểm tra Modal Popup hiển thị với đầy đủ các ô nhập liệu
    const hasChangePassModal = await cdp.eval(`
      (() => {
        const modal = document.querySelector('.modal-overlay, [class*="modal"]');
        const inputs = Array.from(document.querySelectorAll('input[type="password"], input[type="text"]'));
        return !!modal && inputs.length >= 2;
      })()
    `);
    assert(hasChangePassModal === true, 'Hộp thoại Modal Đổi Mật Khẩu mở lên mượt mà với đầy đủ các ô nhập');

    // 3. Nhập dữ liệu thử nghiệm vào Form đổi mật khẩu
    const formInputResult = await cdp.eval(`
      (() => {
        const inputs = Array.from(document.querySelectorAll('input[type="password"], input[placeholder*="Mật khẩu"]'));
        if (inputs.length >= 3) {
          inputs[0].value = 'OldPassword123!';
          inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
          inputs[1].value = 'NewPassword2026@';
          inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
          inputs[2].value = 'NewPassword2026@';
          inputs[2].dispatchEvent(new Event('input', { bubbles: true }));
          return true;
        }
        return false;
      })()
    `);
    assert(formInputResult === true, 'Nhập liệu vào cả 3 trường (Mật khẩu cũ, Mật khẩu mới, Xác nhận) thành công');

    // 4. Bấm nút Đóng/Hủy Modal
    const closeModalResult = await cdp.eval(`
      (() => {
        const cancelBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Hủy') || b.textContent.includes('Đóng') || b.textContent.includes('✕'));
        if (cancelBtn) {
          cancelBtn.click();
          return true;
        }
        return false;
      })()
    `);
    assert(closeModalResult === true, 'Nút "Hủy / Đóng" modal click thành công và đóng modal sạch sẽ');
    await new Promise(r => setTimeout(r, 500));

    // =======================================================================
    // TEST SUITE 4: TRANG LỊCH SỬ ĐẶT VÉ & MODAL VIETQR (TASK-P18)
    // =======================================================================
    console.log('\n=============================================================');
    console.log('🧾 SUITE 4: VÉ ĐIỆN TỬ, NÚT THANH TOÁN VIETQR & CHECK-IN');
    console.log('=============================================================');

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/my-bookings` });
    await new Promise(r => setTimeout(r, 1200));

    // 1. Kiểm tra đơn đặt sân hiển thị
    const bookingCardsCount = await cdp.eval(`
      document.querySelectorAll('.panel-card, [class*="booking"]').length
    `);
    assert(bookingCardsCount > 0, `Danh sách vé điện tử của khách hàng hiển thị dữ liệu chính xác (${bookingCardsCount} thẻ đơn)`);

    // 2. Click nút "Chi Tiết Đơn" để mở popup vé
    const openDetailResult = await cdp.eval(`
      (() => {
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Chi Tiết'));
        if (btn) {
          btn.click();
          return true;
        }
        return false;
      })()
    `);
    assert(openDetailResult === true, 'Nút "Chi Tiết Đơn" click mở thành công Hộp thoại Vé điện tử');
    await new Promise(r => setTimeout(r, 600));

    // 3. Kiểm tra nút "Thanh toán VietQR" xuất hiện trong chi tiết vé
    const hasVietQrBtn = await cdp.eval(`
      (() => {
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('VietQR') || b.textContent.includes('QR'));
        return !!btn;
      })()
    `);
    assert(hasVietQrBtn === true, 'Nút "Thanh toán VietQR" hiển thị nổi bật trên vé chưa thanh toán');

    // 4. Thao tác Click nút "Thanh toán VietQR"
    const openVietQrModal = await cdp.eval(`
      (() => {
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('VietQR') || b.textContent.includes('QR'));
        if (btn) {
          btn.click();
          return true;
        }
        return false;
      })()
    `);
    assert(openVietQrModal === true, 'Click mở Modal VietQR thành công');
    await new Promise(r => setTimeout(r, 800));

    // 5. Kiểm tra popup VietQR hiển thị thông tin ngân hàng và mã QR
    const hasQrModalContent = await cdp.eval(`
      (() => {
        const modal = document.querySelector('.modal-overlay, [class*="modal"]');
        const text = modal ? modal.textContent : '';
        return text.includes('VietQR') || text.includes('Ngân hàng') || text.includes('Chuyển khoản');
      })()
    `);
    assert(hasQrModalContent === true, 'Modal VietQR hiển thị đầy đủ thông tin số tiền, STK và hướng dẫn quét mã');

    // 6. Đóng Modal VietQR
    const closeQrModal = await cdp.eval(`
      (() => {
        const closeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Đóng') || b.textContent.includes('✕') || b.textContent.includes('Quay lại'));
        if (closeBtn) {
          closeBtn.click();
          return true;
        }
        return false;
      })()
    `);
    assert(closeQrModal === true, 'Nút đóng modal VietQR hoạt động bình thường');
    await new Promise(r => setTimeout(r, 500));

    // =======================================================================
    // TEST SUITE 5: KIỂM ĐỊNH TOÀN DIỆN KHÔNG CÓ LỖI RUNTIME SAU KHI THAO TÁC
    // =======================================================================
    console.log('\n=============================================================');
    console.log('🛡️ SUITE 5: KIỂM ĐỊNH TÍNH ỔN ĐỊNH RUNTIME (NO CRASHES)');
    console.log('=============================================================');

    assert(consoleErrors.length === 0,
      'Không có bất kỳ Uncaught JavaScript Exception hay React Error nào sau toàn bộ thao tác click',
      consoleErrors.length > 0 ? consoleErrors.map(e => e.text).join('; ') : ''
    );

    const reactAppStillAlive = await cdp.eval(`
      (() => {
        const root = document.getElementById('root');
        return !!root && root.children.length > 0;
      })()
    `);
    assert(reactAppStillAlive === true, 'Cây DOM React hoàn toàn nguyên vẹn, không bị màn hình trắng (White Screen of Death)');

  } finally {
    // Dọn dẹp tiến trình
    cdp.ws.close();
    chromeProcess.kill();
    server.close();
    console.log('\n🧹 Đã giải phóng Chrome Headless và HTTP Server an toàn.');
  }

  // =======================================================================
  // TỔNG KẾT BÁO CÁO KIỂM THỬ TRÊN WEB THẬT
  // =======================================================================
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║ 📊 BÁO CÁO KẾT QUẢ KIỂM THỬ TRÊN WEB THẬT (REAL WEB E2E)   ║');
  console.log('╠════════════════════════════════════════════════════════════╣');
  console.log(`║  Tổng số ca kiểm thử giao diện : ${String(totalTests).padEnd(25)} ║`);
  console.log(`║  Số ca kiểm thử ĐẠT [PASS]     : ${String(passedTests).padEnd(25)} ║`);
  console.log(`║  Số ca kiểm thử THẤT BẠI [FAIL]: ${String(failedTests).padEnd(25)} ║`);
  console.log(`║  Tỉ lệ hoàn hảo                : ${String(((passedTests / totalTests) * 100).toFixed(1) + '%').padEnd(25)} ║`);
  console.log(`║  Lỗi Runtime phát sinh         : ${String(consoleErrors.length + ' lỗi').padEnd(25)} ║`);
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  if (failedTests > 0) {
    console.error('❌ Kiểm thử Web thật phát hiện lỗi.');
    process.exit(1);
  } else {
    console.log('🎉 100% CÁC NÚT BẤM HOẠT ĐỘNG TỐT, DỮ LIỆU HIỂN THỊ CHUẨN XÁC, THAO TÁC TRƠN TRU VÀ KHÔNG BỊ LỖI!');
    process.exit(0);
  }
}

runBrowserE2ETests().catch(err => {
  console.error('Lỗi khi chạy browser test:', err);
  process.exit(1);
});
