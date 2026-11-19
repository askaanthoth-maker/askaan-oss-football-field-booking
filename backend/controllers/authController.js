const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { broadcastCustomerMembershipUpdated } = require('../socket');

// 1. Đăng nhập dành cho Quản trị & Nhân viên trực sân (bảng users)
async function login(req, res) {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.'
      });
    }

    const [rows] = await pool.query(
      'SELECT id, username, password, full_name, role, is_active FROM users WHERE username = ?',
      [username.trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Tài khoản không tồn tại trên hệ thống.'
      });
    }

    const user = rows[0];

    if (user.is_active !== 1) {
      return res.status(403).json({
        success: false,
        message: 'Tài khoản đang bị khóa. Vui lòng liên hệ chủ sân.'
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Mật khẩu không chính xác.'
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role
      },
      process.env.JWT_SECRET || 'do_an_tot_nghiep_san_bong_secret_key_2026',
      { expiresIn: '7d' }
    );

    return res.status(200).json({
      success: true,
      message: 'Đăng nhập thành công.',
      data: {
        token: token,
        user: {
          id: user.id,
          username: user.username,
          full_name: user.full_name,
          role: user.role
        }
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ khi đăng nhập: ' + error.message
    });
  }
}

// 2. Lấy thông tin cá nhân hiện tại
async function getProfile(req, res) {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    let rows;
    if (userRole === 'customer') {
      [rows] = await pool.query(
        "SELECT id, phone as username, phone, full_name, 'customer' as role, COALESCE(membership_tier, 'standard') as membership_tier, is_active, created_at FROM customers WHERE id = ?",
        [userId]
      );
    } else {
      [rows] = await pool.query(
        'SELECT id, username, full_name, role, is_active, created_at FROM users WHERE id = ?',
        [userId]
      );
    }

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy thông tin người dùng.'
      });
    }

    return res.status(200).json({
      success: true,
      data: rows[0]
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy thông tin người dùng: ' + error.message
    });
  }
}

// 3. Admin tạo tài khoản nhân viên mới
async function createStaff(req, res) {
  try {
    const { username, password, full_name, shift_assigned, role } = req.body;

    if (!username || !password || !full_name) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ: username, password, full_name.'
      });
    }

    const assignedRole = role === 'admin' ? 'admin' : 'staff';

    const [existing] = await pool.query('SELECT id FROM users WHERE username = ?', [username.trim()]);
    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Tên đăng nhập này đã được sử dụng.'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    let shift = assignedRole === 'admin' ? 'Toàn quyền quản trị' : 'Vắng mặt / Nghỉ';
    if (Array.isArray(shift_assigned)) {
      shift = shift_assigned.length > 0 ? shift_assigned.join(', ') : shift;
    } else if (typeof shift_assigned === 'string' && shift_assigned.trim()) {
      shift = shift_assigned.trim();
    }

    const [result] = await pool.query(
      'INSERT INTO users (username, password, full_name, role, shift_assigned, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [username.trim(), hashedPassword, full_name.trim(), assignedRole, shift, 1]
    );

    return res.status(201).json({
      success: true,
      message: assignedRole === 'admin'
        ? `Cấp tài khoản Quản trị viên (Admin) "${full_name.trim()}" thành công!`
        : `Cấp tài khoản Nhân viên "${full_name.trim()}" thành công!`,
      data: {
        id: result.insertId,
        username: username.trim(),
        full_name: full_name.trim(),
        role: assignedRole,
        shift_assigned: shift
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi tạo nhân viên: ' + error.message
    });
  }
}

// 4. Khách hàng đăng ký tài khoản mới (bảng customers)
async function customerRegister(req, res) {
  try {
    const { phone, password, full_name } = req.body;

    if (!phone || !password || !full_name) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng điền đầy đủ: số điện thoại, mật khẩu và họ tên.'
      });
    }

    const [existing] = await pool.query('SELECT id FROM customers WHERE phone = ?', [phone.trim()]);
    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Số điện thoại này đã được đăng ký tài khoản.'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const [result] = await pool.query(
      'INSERT INTO customers (phone, password, full_name, is_active) VALUES (?, ?, ?, 1)',
      [phone.trim(), hashedPassword, full_name.trim()]
    );

    const token = jwt.sign(
      {
        id: result.insertId,
        phone: phone.trim(),
        role: 'customer'
      },
      process.env.JWT_SECRET || 'do_an_tot_nghiep_san_bong_secret_key_2026',
      { expiresIn: '30d' }
    );

    return res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công!',
      data: {
        token: token,
        customer: {
          id: result.insertId,
          phone: phone.trim(),
          full_name: full_name.trim(),
          role: 'customer',
          membership_tier: 'standard'
        }
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ khi đăng ký: ' + error.message
    });
  }
}

// 5. Đăng nhập ứng dụng (Universal Login: hỗ trợ cả khách hàng bảng customers và nhân viên/admin bảng users)
async function customerLogin(req, res) {
  try {
    const { phone, username, password } = req.body;
    const accountInput = (phone || username || '').trim();

    if (!accountInput || !password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập số điện thoại hoặc tên đăng nhập và mật khẩu.'
      });
    }

    // 1. Tìm trong bảng customers trước
    const [custRows] = await pool.query(
      "SELECT id, phone, password, full_name, COALESCE(membership_tier, 'standard') as membership_tier, is_active FROM customers WHERE phone = ?",
      [accountInput]
    );

    if (custRows.length > 0) {
      const customer = custRows[0];

      if (customer.is_active !== 1) {
        return res.status(403).json({
          success: false,
          message: 'Tài khoản khách hàng đang bị khóa.'
        });
      }

      const isMatch = await bcrypt.compare(password, customer.password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Mật khẩu không chính xác.'
        });
      }

      const token = jwt.sign(
        {
          id: customer.id,
          phone: customer.phone,
          role: 'customer'
        },
        process.env.JWT_SECRET || 'do_an_tot_nghiep_san_bong_secret_key_2026',
        { expiresIn: '30d' }
      );

      return res.status(200).json({
        success: true,
        message: 'Đăng nhập thành công.',
        data: {
          token: token,
          role: 'customer',
          customer: {
            id: customer.id,
            phone: customer.phone,
            username: customer.phone,
            full_name: customer.full_name,
            role: 'customer',
            membership_tier: customer.membership_tier || 'standard'
          },
          user: {
            id: customer.id,
            username: customer.phone,
            phone: customer.phone,
            full_name: customer.full_name,
            role: 'customer',
            membership_tier: customer.membership_tier || 'standard'
          }
        }
      });
    }

    // 2. Nếu không có trong customers, tìm tiếp trong bảng users (admin / staff)
    const [userRows] = await pool.query(
      'SELECT id, username, password, full_name, role, is_active FROM users WHERE username = ?',
      [accountInput]
    );

    if (userRows.length > 0) {
      const u = userRows[0];

      if (u.is_active !== 1) {
        return res.status(403).json({
          success: false,
          message: 'Tài khoản đang bị khóa. Vui lòng liên hệ quản lý.'
        });
      }

      const isMatch = await bcrypt.compare(password, u.password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Mật khẩu không chính xác.'
        });
      }

      const token = jwt.sign(
        {
          id: u.id,
          username: u.username,
          role: u.role
        },
        process.env.JWT_SECRET || 'do_an_tot_nghiep_san_bong_secret_key_2026',
        { expiresIn: '30d' }
      );

      return res.status(200).json({
        success: true,
        message: 'Đăng nhập thành công.',
        data: {
          token: token,
          role: u.role,
          user: {
            id: u.id,
            username: u.username,
            full_name: u.full_name,
            role: u.role
          },
          customer: {
            id: u.id,
            phone: u.username,
            username: u.username,
            full_name: u.full_name,
            role: u.role
          }
        }
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Tài khoản không tồn tại trên hệ thống.'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi đăng nhập: ' + error.message
    });
  }
}

// 6. Lấy danh sách toàn bộ nhân viên (role = 'staff')
async function getAllStaff(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT id, username, full_name, role, shift_assigned, is_active, created_at FROM users WHERE role IN ("admin", "staff") ORDER BY FIELD(role, "admin", "staff"), id DESC'
    );
    return res.status(200).json({
      success: true,
      total: rows.length,
      data: rows
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy danh sách nhân viên: ' + error.message
    });
  }
}

// 7. Xóa tài khoản nhân viên / quản trị phụ (Chặn tự xóa mình & chặn xóa admin gốc)
async function deleteStaff(req, res) {
  try {
    const staffId = Number(req.params.id);

    if (req.user && Number(req.user.id) === staffId) {
      return res.status(400).json({
        success: false,
        message: 'Bạn không thể tự xóa tài khoản đang đăng nhập!'
      });
    }

    const [existing] = await pool.query(
      'SELECT id, username, full_name, role FROM users WHERE id = ? AND role IN ("admin", "staff")',
      [staffId]
    );
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Tài khoản không tồn tại hoặc không thể xóa.'
      });
    }

    if (existing[0].username === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Không thể xóa tài khoản Quản trị viên gốc (admin)!'
      });
    }

    await pool.query('DELETE FROM users WHERE id = ?', [staffId]);

    return res.status(200).json({
      success: true,
      message: `Đã xóa tài khoản "${existing[0].full_name}" thành công!`
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi xóa nhân viên: ' + error.message
    });
  }
}

// 8. Xếp ca trực ban cho nhân viên (Hỗ trợ 1 nhân viên trực nhiều ca)
async function updateStaffShift(req, res) {
  try {
    const staffId = req.params.id;
    const { shift_assigned } = req.body;

    let shift = 'Vắng mặt / Nghỉ';
    if (Array.isArray(shift_assigned)) {
      shift = shift_assigned.length > 0 ? shift_assigned.join(', ') : 'Vắng mặt / Nghỉ';
    } else if (typeof shift_assigned === 'string' && shift_assigned.trim()) {
      shift = shift_assigned.trim();
    }

    await pool.query('UPDATE users SET shift_assigned = ? WHERE id = ? AND role = "staff"', [shift, staffId]);

    return res.status(200).json({
      success: true,
      message: 'Đã cập nhật ca trực thành công!',
      data: { shift_assigned: shift }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi xếp ca: ' + error.message
    });
  }
}

// ==============================================================================
// 9. BỘ API QUÊN MẬT KHẨU & ĐẶT LẠI MẬT KHẨU BẰNG MÃ XÁC THỰC OTP (PHASE 13)
// ==============================================================================

// Bộ nhớ đệm lưu trữ mã OTP tạm thời: phone -> { otp, expiresAt, verified, customerId }
const otpStore = new Map();

// Tự động dọn dẹp mã OTP đã hết hạn định kỳ mỗi 10 phút
setInterval(() => {
  const now = Date.now();
  for (const [phone, record] of otpStore.entries()) {
    if (record.expiresAt < now) {
      otpStore.delete(phone);
    }
  }
}, 10 * 60 * 1000);

// 9.1 Gửi mã OTP Quên Mật Khẩu
async function sendForgotPasswordOtp(req, res) {
  try {
    const { phone } = req.body;

    if (!phone || !phone.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp số điện thoại để nhận mã xác thực OTP.'
      });
    }

    const normalizedPhone = phone.trim();

    // 1. Kiểm tra trong bảng customers
    const [customers] = await pool.query(
      'SELECT id, phone, full_name, is_active FROM customers WHERE phone = ?',
      [normalizedPhone]
    );

    if (customers.length === 0) {
      // Kiểm tra xem đây có phải tài khoản nội bộ users hay không
      const [internalUsers] = await pool.query(
        'SELECT id, username, role FROM users WHERE username = ?',
        [normalizedPhone]
      );

      if (internalUsers.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Tài khoản Quản trị / Nhân viên không hỗ trợ tự cấp lại mật khẩu qua OTP. Vui lòng liên hệ Quản trị viên tối cao.'
        });
      }

      return res.status(404).json({
        success: false,
        message: 'Số điện thoại này chưa được đăng ký tài khoản trên hệ thống.'
      });
    }

    const customer = customers[0];

    if (customer.is_active !== 1) {
      return res.status(403).json({
        success: false,
        message: 'Tài khoản khách hàng này đang bị tạm khóa. Vui lòng liên hệ Lễ tân sân bóng.'
      });
    }

    // Sinh mã ngẫu nhiên 6 chữ số
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresInSeconds = 300; // 5 phút

    // Lưu vào bộ nhớ tạm
    otpStore.set(normalizedPhone, {
      otp,
      expiresAt: Date.now() + expiresInSeconds * 1000,
      verified: false,
      customerId: customer.id
    });

    // In log nổi bật trên Console Backend phục vụ quan sát & demo
    console.log('\n======================================================');
    console.log('[OTP SERVICE] YÊU CẦU CẤP LẠI MẬT KHẨU!');
    console.log(`-> Khách hàng: ${customer.full_name}`);
    console.log(`-> Số điện thoại: ${normalizedPhone}`);
    console.log(`-> MÃ OTP XÁC NHẬN: [ ${otp} ] (Hiệu lực 5 phút)`);
    console.log('======================================================\n');

    return res.status(200).json({
      success: true,
      message: 'Mã xác thực OTP đã được gửi thành công.',
      data: {
        phone: normalizedPhone,
        mock_otp: otp,
        expires_in_seconds: expiresInSeconds,
        customer_name: customer.full_name
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi gửi mã OTP: ' + error.message
    });
  }
}

// 9.2 Kiểm tra tính hợp lệ của mã OTP
async function verifyForgotPasswordOtp(req, res) {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ số điện thoại và mã OTP.'
      });
    }

    const normalizedPhone = phone.trim();
    const record = otpStore.get(normalizedPhone);

    if (!record || record.expiresAt < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Mã OTP không tồn tại hoặc đã hết hạn (quá 5 phút). Vui lòng bấm gửi lại mã mới.'
      });
    }

    if (record.otp !== otp.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Mã xác thực OTP không chính xác. Vui lòng kiểm tra lại.'
      });
    }

    // Đánh dấu mã OTP đã được xác minh thành công
    record.verified = true;

    return res.status(200).json({
      success: true,
      message: 'Xác thực mã OTP thành công! Bạn có thể đặt mật khẩu mới.'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi xác minh mã OTP: ' + error.message
    });
  }
}

// 9.3 Đặt lại mật khẩu mới
async function resetForgotPassword(req, res) {
  try {
    const { phone, otp, new_password } = req.body;

    if (!phone || !otp || !new_password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng điền đầy đủ số điện thoại, mã OTP và mật khẩu mới.'
      });
    }

    if (new_password.trim().length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu mới phải có tối thiểu 6 ký tự.'
      });
    }

    const normalizedPhone = phone.trim();
    const record = otpStore.get(normalizedPhone);

    if (!record || record.expiresAt < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Phiên xác thực đã hết hạn. Vui lòng thực hiện lại từ đầu.'
      });
    }

    if (record.otp !== otp.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Mã OTP không khớp.'
      });
    }

    // Băm mật khẩu mới bằng bcrypt
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(new_password.trim(), salt);

    // Cập nhật vào CSDL
    await pool.query(
      'UPDATE customers SET password = ? WHERE id = ?',
      [hashedPassword, record.customerId]
    );

    // Xóa mã OTP khỏi bộ nhớ sau khi hoàn thành
    otpStore.delete(normalizedPhone);

    return res.status(200).json({
      success: true,
      message: 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay bằng mật khẩu mới.'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi đặt lại mật khẩu: ' + error.message
    });
  }
}

// 9.4 Nhân viên / Admin cấp lại mật khẩu mặc định cho khách hàng tại quầy
async function staffResetCustomerPassword(req, res) {
  try {
    const { phone, customer_id, default_password } = req.body;

    let targetCustomer = null;
    if (customer_id) {
      const [rows] = await pool.query('SELECT id, phone, full_name FROM customers WHERE id = ?', [customer_id]);
      if (rows.length > 0) targetCustomer = rows[0];
    } else if (phone) {
      const [rows] = await pool.query('SELECT id, phone, full_name FROM customers WHERE phone = ?', [phone.trim()]);
      if (rows.length > 0) targetCustomer = rows[0];
    }

    if (!targetCustomer) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy thông tin khách hàng.'
      });
    }

    const newPass = default_password && default_password.trim() ? default_password.trim() : '123456';
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPass, salt);

    await pool.query('UPDATE customers SET password = ? WHERE id = ?', [hashedPassword, targetCustomer.id]);

    return res.status(200).json({
      success: true,
      message: `Đã đặt lại mật khẩu của khách hàng "${targetCustomer.full_name}" (${targetCustomer.phone}) về mặc định: "${newPass}".`,
      data: {
        customer_id: targetCustomer.id,
        phone: targetCustomer.phone,
        default_password: newPass
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi đặt lại mật khẩu: ' + error.message
    });
  }
}

// 10. Đổi mật khẩu chủ động trong phiên đăng nhập (Dành cho cả Customer, Staff, Admin)
async function changePassword(req, res) {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    const { old_password, new_password } = req.body;

    if (!old_password || !new_password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.'
      });
    }

    if (new_password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu mới phải có tối thiểu 6 ký tự.'
      });
    }

    const tableName = userRole === 'customer' ? 'customers' : 'users';

    const [rows] = await pool.query(
      `SELECT id, password FROM ${tableName} WHERE id = ?`,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tài khoản người dùng.'
      });
    }

    const currentHash = rows[0].password;
    const isMatch = await bcrypt.compare(old_password, currentHash);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu hiện tại không chính xác.'
      });
    }

    const isSame = await bcrypt.compare(new_password, currentHash);
    if (isSame) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu mới không được trùng với mật khẩu hiện tại.'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const newHash = await bcrypt.hash(new_password, salt);

    await pool.query(
      `UPDATE ${tableName} SET password = ? WHERE id = ?`,
      [newHash, userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Đổi mật khẩu thành công! Mật khẩu mới đã được cập nhật an toàn.'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ khi đổi mật khẩu: ' + error.message
    });
  }
}

// 14. Quản lý tài khoản Khách hàng (Dành riêng cho Admin: Danh sách, Khóa/Mở, Loại hội viên, Xóa)
async function getAllCustomers(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT
        c.id,
        c.phone,
        c.full_name,
        c.is_active,
        COALESCE(c.membership_tier, 'standard') AS membership_tier,
        c.created_at,
        COUNT(DISTINCT b.id) AS booking_count,
        COALESCE(SUM(CASE WHEN b.status != 'cancelled' THEN b.total_price ELSE 0 END), 0) AS total_spent
      FROM customers c
      LEFT JOIN bookings b ON b.customer_id = c.id
      GROUP BY c.id, c.phone, c.full_name, c.is_active, c.membership_tier, c.created_at
      ORDER BY c.id DESC
    `);

    return res.status(200).json({
      success: true,
      total: rows.length,
      data: rows
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy danh sách khách hàng: ' + error.message
    });
  }
}

async function toggleCustomerStatus(req, res) {
  try {
    const customerId = Number(req.params.id);
    const [rows] = await pool.query('SELECT id, full_name, is_active FROM customers WHERE id = ?', [customerId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Khách hàng không tồn tại.' });
    }

    const currentActive = Number(rows[0].is_active) === 1 ? 1 : 0;
    const nextActive = currentActive === 1 ? 0 : 1;

    await pool.query('UPDATE customers SET is_active = ? WHERE id = ?', [nextActive, customerId]);

    return res.status(200).json({
      success: true,
      message: nextActive === 1
        ? `Đã mở khóa tài khoản "${rows[0].full_name}" thành công!`
        : `Đã khóa tài khoản "${rows[0].full_name}" thành công!`,
      data: { id: customerId, is_active: nextActive }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi cập nhật trạng thái khách hàng: ' + error.message
    });
  }
}

async function updateCustomerMembership(req, res) {
  try {
    const customerId = Number(req.params.id);
    const { membership_tier } = req.body;
    const allowedTiers = ['standard', 'silver', 'gold', 'vip'];
    const tier = allowedTiers.includes(membership_tier) ? membership_tier : null;

    if (!tier) {
      return res.status(400).json({
        success: false,
        message: 'Loại hội viên không hợp lệ. Chỉ chấp nhận: standard, silver, gold, vip.'
      });
    }

    const [rows] = await pool.query('SELECT id, full_name FROM customers WHERE id = ?', [customerId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Khách hàng không tồn tại.' });
    }

    await pool.query('UPDATE customers SET membership_tier = ? WHERE id = ?', [tier, customerId]);
    broadcastCustomerMembershipUpdated({ customer_id: customerId, membership_tier: tier });

    return res.status(200).json({
      success: true,
      message: `Đã cập nhật loại hội viên cho "${rows[0].full_name}" thành công!`,
      data: { id: customerId, membership_tier: tier }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi cập nhật loại hội viên: ' + error.message
    });
  }
}

async function deleteCustomer(req, res) {
  const conn = await pool.getConnection();
  try {
    const customerId = Number(req.params.id);
    const [rows] = await conn.query('SELECT id, full_name FROM customers WHERE id = ?', [customerId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Khách hàng không tồn tại.' });
    }

    await conn.beginTransaction();
    // Gỡ liên kết khóa ngoại an toàn (giữ lại lịch sử doanh thu đơn đặt sân)
    await conn.query('UPDATE bookings SET customer_id = NULL WHERE customer_id = ?', [customerId]);
    try {
      await conn.query('UPDATE match_posts SET customer_id = NULL WHERE customer_id = ?', [customerId]);
    } catch (_) {}
    await conn.query('DELETE FROM customers WHERE id = ?', [customerId]);
    await conn.commit();

    return res.status(200).json({
      success: true,
      message: `Đã xóa tài khoản khách hàng "${rows[0].full_name}" thành công!`
    });
  } catch (error) {
    await conn.rollback();
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi xóa khách hàng: ' + error.message
    });
  } finally {
    conn.release();
  }
}

module.exports = {
  login,
  getProfile,
  createStaff,
  customerRegister,
  customerLogin,
  getAllStaff,
  deleteStaff,
  updateStaffShift,
  sendForgotPasswordOtp,
  verifyForgotPasswordOtp,
  resetForgotPassword,
  staffResetCustomerPassword,
  changePassword,
  getAllCustomers,
  toggleCustomerStatus,
  updateCustomerMembership,
  deleteCustomer
};