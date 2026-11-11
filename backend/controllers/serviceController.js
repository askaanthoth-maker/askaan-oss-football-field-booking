const pool = require('../config/db');

// Danh sách các mặt hàng dịch vụ tiêu chuẩn theo 4 danh mục thực tế (Phase 15)
const DEFAULT_SEED_SERVICES = [
  // 1. Cho thuê dụng cụ (rental)
  { name: 'Áo bib phân đội (bộ 7 áo)', category: 'rental', price: 30000, unit: 'bộ/trận' },
  { name: 'Bóng thi đấu Động Lực số 5', category: 'rental', price: 30000, unit: 'quả/trận' },
  { name: 'Găng tay thủ môn chuyên dụng', category: 'rental', price: 25000, unit: 'đôi/trận' },
  { name: 'Giày đá bóng sân cỏ nhân tạo', category: 'rental', price: 30000, unit: 'đôi/trận' },

  // 2. Ăn uống & Giải khát (fnb)
  { name: 'Nước khoáng Aquafina 500ml', category: 'fnb', price: 10000, unit: 'chai' },
  { name: 'Nước điện giải Revive chanh muối', category: 'fnb', price: 15000, unit: 'chai' },
  { name: 'Nước tăng lực Redbull (Bò húc)', category: 'fnb', price: 20000, unit: 'lon' },
  { name: 'Nước ngọt Coca-Cola / Sting dâu', category: 'fnb', price: 15000, unit: 'chai' },
  { name: 'Mì ly xúc xích trứng nóng hổi', category: 'fnb', price: 20000, unit: 'ly' },
  { name: 'Bánh snack khoai tây Lay\'s / Ostar', category: 'fnb', price: 12000, unit: 'gói' },

  // 3. Y tế & Chăm sóc sức khỏe (medical)
  { name: 'Băng keo thể thao cuốn cổ chân (cuộn 5cm)', category: 'medical', price: 35000, unit: 'cuộn' },
  { name: 'Băng cuốn cơ thể thao tự dính (cuộn 3cm)', category: 'medical', price: 25000, unit: 'cuộn' },
  { name: 'Chai xịt lạnh giảm đau tức thì Magicode', category: 'medical', price: 120000, unit: 'chai' },
  { name: 'Túi chườm đá lạnh cấp tốc', category: 'medical', price: 15000, unit: 'túi' },

  // 4. Dịch vụ nhân sự & Tổ chức giải đấu (event)
  { name: 'Thuê Trọng tài chính bắt trận phủi', category: 'event', price: 250000, unit: 'trận' },
  { name: 'Quay phát Livestream có BLV chuyên nghiệp', category: 'event', price: 1200000, unit: 'trận' },
  { name: 'Thợ chụp ảnh thể thao (Photo Match HD)', category: 'event', price: 500000, unit: 'trận' },
  { name: 'Gói tổ chức giải đấu trọn gói (Cúp, Cờ, Bảng đấu)', category: 'event', price: 3500000, unit: 'giải' }
];

// Hàm tự động nạp dữ liệu mẫu tiện ích nếu chưa có trong database
let hasCheckedSeed = false;
async function ensureSeedServices() {
  if (hasCheckedSeed) return;
  try {
    for (const item of DEFAULT_SEED_SERVICES) {
      const [existing] = await pool.query('SELECT id FROM services WHERE name = ?', [item.name]);
      if (existing.length === 0) {
        await pool.query(
          'INSERT INTO services (name, category, price, unit, is_active) VALUES (?, ?, ?, ?, 1)',
          [item.name, item.category, item.price, item.unit]
        );
      }
    }
    // Cập nhật các bản ghi cũ category='drink' hoặc 'snack' sang 'fnb' cho chuẩn hóa
    await pool.query('UPDATE services SET category = "fnb" WHERE category IN ("drink", "snack")');
    hasCheckedSeed = true;
  } catch (err) {
    // Không làm gián đoạn hệ thống nếu MySQL chưa kết nối
    console.error('[SEED SERVICES] Lỗi kiểm tra seed:', err.message);
  }
}

// 1. Lấy toàn bộ danh sách dịch vụ / quầy nước (Hỗ trợ lọc theo danh mục và trạng thái)
async function getAllServices(req, res) {
  try {
    await ensureSeedServices();

    const { category, all } = req.query;
    let sql = 'SELECT id, name, category, price, unit, is_active FROM services WHERE 1=1';
    const params = [];

    // Nếu không phải admin xem tất cả thì chỉ lấy các món đang bật bán (is_active = 1)
    if (all !== 'true') {
      sql += ' AND is_active = 1';
    }

    if (category && category !== 'all') {
      // Hỗ trợ gom nhóm fnb (bao gồm cả drink, snack nếu còn sót)
      if (category === 'fnb') {
        sql += ' AND category IN ("fnb", "drink", "snack")';
      } else {
        sql += ' AND category = ?';
        params.push(category);
      }
    }

    sql += ' ORDER BY FIELD(category, "rental", "fnb", "medical", "event"), price ASC, name ASC';

    const [rows] = await pool.query(sql, params);
    const normalizedRows = rows.map(r => ({
      ...r,
      is_active: (Buffer.isBuffer(r.is_active) ? r.is_active[0] : Number(r.is_active)) === 1 ? 1 : 0
    }));

    return res.status(200).json({
      success: true,
      total: normalizedRows.length,
      data: normalizedRows
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy danh sách tiện ích: ' + error.message
    });
  }
}

// 2. Admin thêm món tiện ích mới vào quầy (Lựa chọn [A] - Tự do đặt tên, giá, đơn vị tính)
async function createService(req, res) {
  try {
    const { name, category, price, unit } = req.body;

    if (!name || price === undefined || !unit) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ: Tên món, Đơn giá và Đơn vị tính.'
      });
    }

    const resolvedCategory = (category && category.trim()) ? category.trim() : 'fnb';

    const [result] = await pool.query(
      'INSERT INTO services (name, category, price, unit, is_active) VALUES (?, ?, ?, ?, 1)',
      [name.trim(), resolvedCategory, price, unit.trim()]
    );

    return res.status(201).json({
      success: true,
      message: `Đã thêm dịch vụ "${name.trim()}" vào quầy thành công!`,
      data: {
        id: result.insertId,
        name: name.trim(),
        category: resolvedCategory,
        price,
        unit: unit.trim(),
        is_active: 1
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi tạo tiện ích: ' + error.message
    });
  }
}

// 2.1 Admin cập nhật chỉnh sửa tiện ích (Lựa chọn [C])
async function updateService(req, res) {
  try {
    const serviceId = req.params.id;
    const { name, category, price, unit, is_active } = req.body;

    const [existing] = await pool.query('SELECT id, name FROM services WHERE id = ?', [serviceId]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tiện ích cần cập nhật.'
      });
    }

    const updates = [];
    const params = [];

    if (name && name.trim()) {
      updates.push('name = ?');
      params.push(name.trim());
    }
    if (category && category.trim()) {
      updates.push('category = ?');
      params.push(category.trim());
    }
    if (price !== undefined) {
      updates.push('price = ?');
      params.push(price);
    }
    if (unit && unit.trim()) {
      updates.push('unit = ?');
      params.push(unit.trim());
    }
    if (is_active !== undefined) {
      const activeVal = (is_active === 1 || is_active === '1' || is_active === true) ? 1 : 0;
      updates.push('is_active = ?');
      params.push(activeVal);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Không có thông tin nào để cập nhật.'
      });
    }

    params.push(serviceId);
    await pool.query(`UPDATE services SET ${updates.join(', ')} WHERE id = ?`, params);

    return res.status(200).json({
      success: true,
      message: `Đã cập nhật dịch vụ "${name || existing[0].name}" thành công!`
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi cập nhật tiện ích: ' + error.message
    });
  }
}

// 2.2 Admin bật/tắt trạng thái kinh doanh dịch vụ (Đang bán / Tạm ngưng) (Lựa chọn [C])
async function toggleServiceStatus(req, res) {
  try {
    const serviceId = req.params.id;

    const [existing] = await pool.query('SELECT id, name, is_active FROM services WHERE id = ?', [serviceId]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tiện ích.'
      });
    }

    const rawActive = existing[0].is_active;
    const currentActive = (Buffer.isBuffer(rawActive) ? rawActive[0] : Number(rawActive)) === 1;
    const newStatus = currentActive ? 0 : 1;

    await pool.query('UPDATE services SET is_active = ? WHERE id = ?', [newStatus, serviceId]);

    const statusText = newStatus === 1 ? 'ĐANG BÁN' : 'TẠM NGƯNG BÁN';
    return res.status(200).json({
      success: true,
      message: `Đã chuyển trạng thái món "${existing[0].name}" sang: ${statusText}.`,
      data: {
        id: Number(serviceId),
        is_active: newStatus
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi đổi trạng thái tiện ích: ' + error.message
    });
  }
}

// 3. Nhân viên thêm tiện ích (nước, bóng, áo...) vào đơn ca đá của khách
async function addServiceToBooking(req, res) {
  try {
    const { booking_id, service_id, quantity } = req.body;

    if (!booking_id || !service_id) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp booking_id và service_id.'
      });
    }

    const qty = Number(quantity) > 0 ? Number(quantity) : 1;

    const [serviceRows] = await pool.query('SELECT price, name FROM services WHERE id = ?', [service_id]);
    if (serviceRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Món tiện ích không tồn tại.'
      });
    }

    const unitPrice = serviceRows[0].price;

    const [existing] = await pool.query(
      'SELECT id, quantity FROM booking_services WHERE booking_id = ? AND service_id = ?',
      [booking_id, service_id]
    );

    if (existing.length > 0) {
      const newQty = existing[0].quantity + qty;
      await pool.query(
        'UPDATE booking_services SET quantity = ? WHERE id = ?',
        [newQty, existing[0].id]
      );
    } else {
      await pool.query(
        'INSERT INTO booking_services (booking_id, service_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [booking_id, service_id, qty, unitPrice]
      );
    }

    return res.status(200).json({
      success: true,
      message: `Đã thêm ${qty} ${serviceRows[0].name} vào đơn ca đá!`
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi thêm tiện ích vào đơn: ' + error.message
    });
  }
}

// 4. Lấy chi tiết toàn bộ các món tiện ích mà 1 ca đá đã gọi kèm tổng tiền
async function getBookingServices(req, res) {
  try {
    const bookingId = req.params.bookingId;

    const [rows] = await pool.query(
      `SELECT 
        bs.id,
        bs.service_id,
        s.name AS service_name,
        s.unit,
        s.category,
        bs.quantity,
        bs.unit_price,
        (bs.quantity * bs.unit_price) AS total_item_price,
        bs.created_at
       FROM booking_services bs
       JOIN services s ON bs.service_id = s.id
       WHERE bs.booking_id = ?
       ORDER BY bs.id ASC`,
      [bookingId]
    );

    const totalServiceAmount = rows.reduce((sum, item) => sum + Number(item.total_item_price), 0);

    return res.status(200).json({
      success: true,
      booking_id: Number(bookingId),
      total_service_amount: totalServiceAmount,
      data: rows
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy chi tiết dịch vụ: ' + error.message
    });
  }
}

// 5. Admin xóa món tiện ích / dịch vụ khỏi quầy
async function deleteService(req, res) {
  try {
    const serviceId = req.params.id;

    const [existing] = await pool.query('SELECT id, name FROM services WHERE id = ?', [serviceId]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Món tiện ích không tồn tại.'
      });
    }

    await pool.query('DELETE FROM services WHERE id = ?', [serviceId]);

    return res.status(200).json({
      success: true,
      message: `Đã xóa món "${existing[0].name}" khỏi quầy thành công!`
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi xóa tiện ích: ' + error.message
    });
  }
}

module.exports = {
  getAllServices,
  createService,
  updateService,
  toggleServiceStatus,
  addServiceToBooking,
  getBookingServices,
  deleteService
};