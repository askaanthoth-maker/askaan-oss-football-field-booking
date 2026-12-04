const fs = require('fs');
const pool = require('../config/db');
const { broadcastEventsUpdated } = require('../socket');

const ALLOWED_TYPES = ['event', 'tournament', 'promotion', 'maintenance', 'notice'];

function resolveUploadedImage(file, fallbackUrl = null) {
  if (file) {
    try {
      const MAX_INLINE_BASE64_BYTES = 500 * 1024;
      const stat = fs.statSync(file.path);
      if (stat.size <= MAX_INLINE_BASE64_BYTES) {
        const buffer = fs.readFileSync(file.path);
        const base64 = buffer.toString('base64');
        return `data:${file.mimetype};base64,${base64}`;
      }
      return `/uploads/events/${file.filename}`;
    } catch (_) {
      return `/uploads/events/${file.filename}`;
    }
  }
  return fallbackUrl;
}

// 1. Công khai: Lấy danh sách sự kiện đang hiển thị & chưa hết hạn (Web Khách + Mobile App)
async function getPublicEvents(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT
        id, title, content, event_type, image_url,
        DATE_FORMAT(start_date, '%Y-%m-%d') AS start_date,
        DATE_FORMAT(end_date, '%Y-%m-%d') AS end_date,
        is_pinned, is_active, created_at, updated_at
       FROM events
       WHERE is_active = 1
         AND (end_date IS NULL OR end_date >= CURDATE())
       ORDER BY is_pinned DESC, created_at DESC
       LIMIT 20`
    );
    return res.status(200).json({ success: true, total: rows.length, data: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi khi tải thông báo sự kiện: ' + err.message });
  }
}

// 2. Admin / Staff: Lấy toàn bộ danh sách sự kiện (gồm cả đang ẩn & đã hết hạn)
async function getAllEventsAdmin(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT
        id, title, content, event_type, image_url,
        DATE_FORMAT(start_date, '%Y-%m-%d') AS start_date,
        DATE_FORMAT(end_date, '%Y-%m-%d') AS end_date,
        is_pinned, is_active, created_by, created_at, updated_at
       FROM events
       ORDER BY is_pinned DESC, id DESC`
    );
    return res.status(200).json({ success: true, total: rows.length, data: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi khi tải danh sách sự kiện quản trị: ' + err.message });
  }
}

// 3. Admin: Tạo sự kiện / thông báo mới
async function createEvent(req, res) {
  try {
    const {
      title,
      content,
      event_type = 'event',
      start_date = null,
      end_date = null,
      is_pinned = 0,
      is_active = 1,
      image_url = null
    } = req.body || {};

    if (!title || !String(title).trim() || !content || !String(content).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ Tiêu đề và Nội dung sự kiện.'
      });
    }

    const safeType = ALLOWED_TYPES.includes(event_type) ? event_type : 'event';
    const cleanStart = start_date && String(start_date).trim() ? String(start_date).trim().slice(0, 10) : null;
    const cleanEnd = end_date && String(end_date).trim() ? String(end_date).trim().slice(0, 10) : null;
    if (cleanStart && cleanEnd && cleanEnd < cleanStart) {
      return res.status(400).json({
        success: false,
        message: 'Ngày kết thúc không được nhỏ hơn ngày bắt đầu.'
      });
    }

    const finalImageUrl = resolveUploadedImage(req.file, image_url && String(image_url).trim() ? String(image_url).trim() : null);
    const pinnedFlag = (is_pinned === true || is_pinned === 'true' || Number(is_pinned) === 1) ? 1 : 0;
    const activeFlag = (is_active === false || is_active === 'false' || Number(is_active) === 0) ? 0 : 1;

    const [result] = await pool.query(
      `INSERT INTO events (title, content, event_type, image_url, start_date, end_date, is_pinned, is_active, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(title).trim(),
        String(content).trim(),
        safeType,
        finalImageUrl,
        cleanStart,
        cleanEnd,
        pinnedFlag,
        activeFlag,
        req.user?.id || null
      ]
    );

    const eventId = result.insertId;
    broadcastEventsUpdated({ action: 'created', event_id: eventId, title: String(title).trim() });

    return res.status(201).json({
      success: true,
      message: 'Đã đăng thông báo sự kiện lên Web & Mobile App thành công!',
      data: { id: eventId }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi khi tạo sự kiện: ' + err.message });
  }
}

// 4. Admin: Cập nhật sự kiện
async function updateEvent(req, res) {
  try {
    const { id } = req.params;
    const [existingRows] = await pool.query('SELECT * FROM events WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sự kiện.' });
    }
    const existing = existingRows[0];

    const {
      title,
      content,
      event_type,
      start_date,
      end_date,
      is_pinned,
      is_active,
      image_url,
      remove_image
    } = req.body || {};

    const finalTitle = title !== undefined ? String(title).trim() : existing.title;
    const finalContent = content !== undefined ? String(content).trim() : existing.content;
    if (!finalTitle || !finalContent) {
      return res.status(400).json({ success: false, message: 'Tiêu đề và nội dung sự kiện không được để trống.' });
    }

    const safeType = event_type && ALLOWED_TYPES.includes(event_type) ? event_type : existing.event_type;
    const cleanStart = start_date !== undefined
      ? (String(start_date || '').trim() ? String(start_date).trim().slice(0, 10) : null)
      : existing.start_date;
    const cleanEnd = end_date !== undefined
      ? (String(end_date || '').trim() ? String(end_date).trim().slice(0, 10) : null)
      : existing.end_date;

    if (cleanStart && cleanEnd && String(cleanEnd).slice(0, 10) < String(cleanStart).slice(0, 10)) {
      return res.status(400).json({ success: false, message: 'Ngày kết thúc không được nhỏ hơn ngày bắt đầu.' });
    }

    let finalImageUrl = existing.image_url;
    if (remove_image === true || remove_image === 'true' || Number(remove_image) === 1) {
      finalImageUrl = null;
    } else if (req.file) {
      finalImageUrl = resolveUploadedImage(req.file, existing.image_url);
    } else if (image_url !== undefined && String(image_url).trim()) {
      finalImageUrl = String(image_url).trim();
    }

    const pinnedFlag = is_pinned !== undefined
      ? ((is_pinned === true || is_pinned === 'true' || Number(is_pinned) === 1) ? 1 : 0)
      : existing.is_pinned;
    const activeFlag = is_active !== undefined
      ? ((is_active === false || is_active === 'false' || Number(is_active) === 0) ? 0 : 1)
      : existing.is_active;

    await pool.query(
      `UPDATE events
       SET title = ?, content = ?, event_type = ?, image_url = ?, start_date = ?, end_date = ?, is_pinned = ?, is_active = ?
       WHERE id = ?`,
      [finalTitle, finalContent, safeType, finalImageUrl, cleanStart, cleanEnd, pinnedFlag, activeFlag, id]
    );

    broadcastEventsUpdated({ action: 'updated', event_id: Number(id), title: finalTitle });

    return res.status(200).json({
      success: true,
      message: 'Đã cập nhật thông báo sự kiện thành công!'
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi khi cập nhật sự kiện: ' + err.message });
  }
}

// 5. Admin: Bật/tắt hiển thị nhanh 1-click
async function toggleEventActive(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT id, is_active, title FROM events WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sự kiện.' });
    }
    const nextState = Number(rows[0].is_active) === 1 ? 0 : 1;
    await pool.query('UPDATE events SET is_active = ? WHERE id = ?', [nextState, id]);
    broadcastEventsUpdated({ action: 'toggled', event_id: Number(id), is_active: nextState });

    return res.status(200).json({
      success: true,
      message: nextState === 1 ? 'Đã bật hiển thị sự kiện trên Web & App.' : 'Đã ẩn sự kiện khỏi Web & App.',
      data: { id: Number(id), is_active: nextState }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi khi đổi trạng thái sự kiện: ' + err.message });
  }
}

// 6. Admin: Xóa sự kiện
async function deleteEvent(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM events WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sự kiện để xóa.' });
    }
    broadcastEventsUpdated({ action: 'deleted', event_id: Number(id) });
    return res.status(200).json({ success: true, message: 'Đã xóa sự kiện thành công.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi khi xóa sự kiện: ' + err.message });
  }
}

module.exports = {
  getPublicEvents,
  getAllEventsAdmin,
  createEvent,
  updateEvent,
  toggleEventActive,
  deleteEvent
};
