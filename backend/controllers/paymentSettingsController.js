const pool = require('../config/db');

// Lấy cấu hình thanh toán hiện tại (Public cho khách hàng, lễ tân và admin)
exports.getPaymentSettings = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, account_name, account_number, bank_code, qr_image_url, instructions, content_template, updated_at FROM payment_settings ORDER BY id ASC LIMIT 1'
    );

    if (rows.length > 0) {
      return res.status(200).json({
        success: true,
        data: {
          ...rows[0],
          content_template: rows[0].content_template || '{phone}'
        }
      });
    }

    // Dữ liệu dự phòng mặc định
    return res.status(200).json({
      success: true,
      data: {
        account_name: 'UNILAND SPORT PARK',
        account_number: '0987654321',
        bank_code: 'MB',
        qr_image_url: null,
        instructions: 'Mở ứng dụng Ngân hàng hoặc Ví điện tử quét mã QR của chủ sân và ghi số điện thoại đặt sân vào nội dung chuyển khoản.',
        content_template: '{phone}'
      }
    });
  } catch (error) {
    console.error('Lỗi lấy cấu hình thanh toán:', error);
    // Vẫn trả về fallback để không chặn luồng thanh toán
    return res.status(200).json({
      success: true,
      data: {
        account_name: 'UNILAND SPORT PARK',
        account_number: '0987654321',
        bank_code: 'MB',
        qr_image_url: null,
        instructions: 'Mở ứng dụng Ngân hàng hoặc Ví điện tử quét mã QR của chủ sân và ghi số điện thoại đặt sân vào nội dung chuyển khoản.',
        content_template: '{phone}'
      }
    });
  }
};

// Cập nhật cấu hình thanh toán (Dành riêng cho Admin)
exports.updatePaymentSettings = async (req, res) => {
  try {
    const { account_name, account_number, bank_code, qr_image_url, instructions, content_template } = req.body;

    if (!account_name || !account_name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập Tên chủ tài khoản (Người thụ hưởng)!'
      });
    }

    if (!account_number || !account_number.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập Số tài khoản nhận tiền!'
      });
    }

    const cleanAccountName = account_name.trim().toUpperCase();
    const cleanAccountNo = account_number.trim().replace(/\s+/g, '');
    const cleanBankCode = (bank_code || 'MB').trim().toUpperCase();
    const cleanQrImageUrl = qr_image_url && qr_image_url.trim() ? qr_image_url.trim() : null;
    const cleanInstructions = instructions && instructions.trim() ? instructions.trim() : null;
    const cleanContentTemplate = content_template && content_template.trim() ? content_template.trim() : '{phone}';

    // Kiểm tra đã có bản ghi hay chưa
    const [rows] = await pool.query('SELECT id FROM payment_settings ORDER BY id ASC LIMIT 1');

    if (rows.length > 0) {
      const settingId = rows[0].id;
      await pool.query(
        `UPDATE payment_settings 
         SET account_name = ?, account_number = ?, bank_code = ?, qr_image_url = ?, instructions = ?, content_template = ?
         WHERE id = ?`,
        [cleanAccountName, cleanAccountNo, cleanBankCode, cleanQrImageUrl, cleanInstructions, cleanContentTemplate, settingId]
      );
    } else {
      await pool.query(
        `INSERT INTO payment_settings (account_name, account_number, bank_code, qr_image_url, instructions, content_template)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [cleanAccountName, cleanAccountNo, cleanBankCode, cleanQrImageUrl, cleanInstructions, cleanContentTemplate]
      );
    }

    // Lấy lại dữ liệu mới nhất
    const [updatedRows] = await pool.query('SELECT * FROM payment_settings ORDER BY id ASC LIMIT 1');

    return res.status(200).json({
      success: true,
      message: 'Cập nhật cấu hình thanh toán và mã QR thành công!',
      data: updatedRows[0]
    });
  } catch (error) {
    console.error('Lỗi cập nhật cấu hình thanh toán:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ khi cập nhật cấu hình thanh toán: ' + error.message
    });
  }
};
