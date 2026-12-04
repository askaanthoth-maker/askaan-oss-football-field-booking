const pool = require('../config/db');

async function resolveCustomerPhone(user) {
  if (!user) return null;
  if (user.phone && String(user.phone).trim()) return String(user.phone).trim();
  if (user.id) {
    const [rows] = await pool.query('SELECT phone FROM customers WHERE id = ? LIMIT 1', [user.id]);
    if (rows.length > 0 && rows[0].phone) return String(rows[0].phone).trim();
  }
  return null;
}

// GET /api/notifications — Lấy thông báo theo đúng vai trò (admin/staff hoặc customer)
async function getNotifications(req, res) {
  try {
    const role = req.user?.role;
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 40));
    const unreadOnly = String(req.query.unread_only || '').toLowerCase() === 'true';

    if (role === 'admin' || role === 'staff') {
      const whereClause = unreadOnly
        ? "recipient_type = 'admin_staff' AND is_read = 0"
        : "recipient_type = 'admin_staff'";

      const [rows] = await pool.query(
        `SELECT id, recipient_type, phone_number, title, message, type, reference_id, is_read, created_at
         FROM notifications
         WHERE ${whereClause}
         ORDER BY id DESC
         LIMIT ?`,
        [limit]
      );
      const [cntRows] = await pool.query(
        `SELECT COUNT(*) AS unread_count
         FROM notifications
         WHERE recipient_type = 'admin_staff' AND is_read = 0`
      );
      return res.status(200).json({
        success: true,
        unread_count: Number(cntRows[0]?.unread_count || 0),
        data: rows
      });
    }

    // Khách hàng
    const phone = await resolveCustomerPhone(req.user);
    if (!phone) {
      return res.status(200).json({ success: true, unread_count: 0, data: [] });
    }

    const whereClause = unreadOnly
      ? "recipient_type = 'customer' AND phone_number = ? AND is_read = 0"
      : "recipient_type = 'customer' AND phone_number = ?";

    const [rows] = await pool.query(
      `SELECT id, recipient_type, phone_number, title, message, type, reference_id, is_read, created_at
       FROM notifications
       WHERE ${whereClause}
       ORDER BY id DESC
       LIMIT ?`,
      [phone, limit]
    );
    const [cntRows] = await pool.query(
      `SELECT COUNT(*) AS unread_count
       FROM notifications
       WHERE recipient_type = 'customer' AND phone_number = ? AND is_read = 0`,
      [phone]
    );

    return res.status(200).json({
      success: true,
      unread_count: Number(cntRows[0]?.unread_count || 0),
      data: rows
    });
  } catch (err) {
    console.error('Lỗi lấy danh sách thông báo:', err);
    return res.status(500).json({ success: false, message: 'Không thể tải thông báo: ' + err.message });
  }
}

// PATCH /api/notifications/:id/read — Đánh dấu 1 thông báo đã đọc
async function markNotificationRead(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'ID thông báo không hợp lệ.' });
    }
    const role = req.user?.role;
    if (role === 'admin' || role === 'staff') {
      await pool.query(
        "UPDATE notifications SET is_read = 1 WHERE id = ? AND recipient_type = 'admin_staff'",
        [id]
      );
    } else {
      const phone = await resolveCustomerPhone(req.user);
      if (phone) {
        await pool.query(
          "UPDATE notifications SET is_read = 1 WHERE id = ? AND recipient_type = 'customer' AND phone_number = ?",
          [id, phone]
        );
      }
    }
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Không thể cập nhật thông báo: ' + err.message });
  }
}

// PATCH /api/notifications/read-all — Đánh dấu toàn bộ thông báo đã đọc
async function markAllNotificationsRead(req, res) {
  try {
    const role = req.user?.role;
    if (role === 'admin' || role === 'staff') {
      await pool.query("UPDATE notifications SET is_read = 1 WHERE recipient_type = 'admin_staff' AND is_read = 0");
    } else {
      const phone = await resolveCustomerPhone(req.user);
      if (phone) {
        await pool.query(
          "UPDATE notifications SET is_read = 1 WHERE recipient_type = 'customer' AND phone_number = ? AND is_read = 0",
          [phone]
        );
      }
    }
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Không thể đánh dấu đã đọc: ' + err.message });
  }
}

module.exports = {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead
};
