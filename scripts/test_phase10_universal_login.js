const http = require('http');
const { app, server } = require('../backend/server');

function postJSON(url, data) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const postData = JSON.stringify(data);
    const req = http.request({
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          resolve({ status: res.statusCode, body: json });
        } catch (e) {
          resolve({ status: res.statusCode, body });
        }
      });
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function runPhase10Tests() {
  console.log('========================================================================');
  console.log('🧪 BẮT ĐẦU KIỂM THỬ TỰ ĐỘNG PHASE 10: HỢP NHẤT ĐĂNG NHẬP (UNIVERSAL LOGIN)');
  console.log('========================================================================\n');

  const PORT = 5007;
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`🚀 Test Server đang chạy tại http://localhost:${PORT}`);

  try {
    // 1. Kiểm tra đăng nhập với tài khoản Khách hàng
    console.log('\n--- BƯỚC 1: Đăng nhập bằng tài khoản Khách hàng (SĐT: 0987654321) ---');
    const resCustomer = await postJSON(`http://localhost:${PORT}/api/auth/customer/login`, {
      phone: '0987654321',
      password: '123456'
    });
    console.log('Phản hồi Khách hàng:', resCustomer.status, resCustomer.body.message);
    if (resCustomer.status === 200 && resCustomer.body.data.role === 'customer' && resCustomer.body.data.token) {
      console.log('✅ TEST 1 PASS: Khách hàng đăng nhập thành công qua cổng Universal, nhận role "customer"!');
    } else {
      throw new Error('❌ TEST 1 FAILED: Đăng nhập khách hàng không trả về đúng định dạng!');
    }

    // 2. Kiểm tra đăng nhập với tài khoản Quản trị (Admin)
    console.log('\n--- BƯỚC 2: Đăng nhập bằng tài khoản Quản trị (Username: admin) qua cùng 1 API ---');
    const resAdmin = await postJSON(`http://localhost:${PORT}/api/auth/customer/login`, {
      username: 'admin',
      password: '123456'
    });
    console.log('Phản hồi Admin:', resAdmin.status, resAdmin.body.message);
    if (resAdmin.status === 200 && resAdmin.body.data.role === 'admin' && resAdmin.body.data.token) {
      console.log('✅ TEST 2 PASS: Admin đăng nhập thành công qua cổng Universal, nhận role "admin"!');
    } else {
      throw new Error('❌ TEST 2 FAILED: Đăng nhập Admin qua cổng Universal thất bại!');
    }

    // 3. Kiểm tra đăng nhập với tài khoản Nhân viên (Staff)
    console.log('\n--- BƯỚC 3: Đăng nhập bằng tài khoản Nhân viên (Username: staff1) qua cùng 1 API ---');
    const resStaff = await postJSON(`http://localhost:${PORT}/api/auth/customer/login`, {
      username: 'staff1',
      password: '123456'
    });
    console.log('Phản hồi Staff:', resStaff.status, resStaff.body.message);
    if (resStaff.status === 200 && resStaff.body.data.role === 'staff' && resStaff.body.data.token) {
      console.log('✅ TEST 3 PASS: Staff đăng nhập thành công qua cổng Universal, nhận role "staff"!');
    } else {
      throw new Error('❌ TEST 3 FAILED: Đăng nhập Staff qua cổng Universal thất bại!');
    }

    // 4. Kiểm tra đăng nhập sai mật khẩu
    console.log('\n--- BƯỚC 4: Kiểm tra đăng nhập sai mật khẩu ---');
    const resWrongPass = await postJSON(`http://localhost:${PORT}/api/auth/customer/login`, {
      username: 'admin',
      password: 'wrong_password_999'
    });
    console.log('Phản hồi sai pass:', resWrongPass.status, resWrongPass.body.message);
    if (resWrongPass.status === 401) {
      console.log('✅ TEST 4 PASS: Hệ thống chặn đúng mật khẩu sai (Mã 401)!');
    } else {
      throw new Error('❌ TEST 4 FAILED: Không chặn được mật khẩu sai!');
    }

    // 5. Kiểm tra đăng ký khách hàng mới
    console.log('\n--- BƯỚC 5: Đăng ký khách hàng mới qua Tab Đăng ký ---');
    const randPhone = '09' + Math.floor(10000000 + Math.random() * 90000000);
    const resRegister = await postJSON(`http://localhost:${PORT}/api/auth/customer/register`, {
      phone: randPhone,
      password: 'password123',
      full_name: 'Khách Test Universal'
    });
    console.log('Phản hồi đăng ký:', resRegister.status, resRegister.body.message);
    if (resRegister.status === 201 && resRegister.body.data.token) {
      console.log(`✅ TEST 5 PASS: Đăng ký thành công tài khoản mới (${randPhone})!`);
    } else {
      throw new Error('❌ TEST 5 FAILED: Đăng ký khách hàng mới thất bại!');
    }

    console.log('\n========================================================================');
    console.log('🎉 TẤT CẢ CÁC BÀI TEST PHASE 10 UNIVERSAL LOGIN ĐỀU PASS 100%!');
    console.log('========================================================================');

  } finally {
    server.close();
  }
}

runPhase10Tests().catch(err => {
  console.error('\n❌ LỖI TRONG QUÁ TRÌNH KIỂM THỬ:', err);
  process.exit(1);
});
