const pool = require('../config/db');
const { broadcastNotificationCreated } = require('../socket');

/**
 * Tạo và phát realtime một thông báo vào bảng `notifications`.
 * Không ném lỗi ra ngoài để tránh làm hỏng giao dịch nghiệp vụ chính.
 */
async function createNotification({
  recipientType = 'customer',
  phoneNumber = null,
  title,
  message,
  type = 'general',
  referenceId = null
}) {
  try {
    if (!title || !message) return null;
    const cleanPhone = phoneNumber ? String(phoneNumber).trim() : null;
    if (recipientType === 'customer' && !cleanPhone) return null;

    const [result] = await pool.query(
      `INSERT INTO notifications (recipient_type, phone_number, title, message, type, reference_id, is_read)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [
        recipientType === 'admin_staff' ? 'admin_staff' : 'customer',
        recipientType === 'admin_staff' ? null : cleanPhone,
        String(title).slice(0, 150),
        String(message),
        String(type || 'general').slice(0, 50),
        referenceId ? Number(referenceId) : null
      ]
    );

    const payload = {
      id: result.insertId,
      recipient_type: recipientType === 'admin_staff' ? 'admin_staff' : 'customer',
      phone_number: recipientType === 'admin_staff' ? null : cleanPhone,
      title: String(title).slice(0, 150),
      message: String(message),
      type: String(type || 'general').slice(0, 50),
      reference_id: referenceId ? Number(referenceId) : null,
      is_read: 0,
      created_at: new Date().toISOString()
    };

    try {
      broadcastNotificationCreated(payload);
    } catch (_) {}

    return payload;
  } catch (err) {
    console.warn('[notificationService] Lỗi tạo thông báo:', err.message);
    return null;
  }
}

module.exports = {
  createNotification
};
