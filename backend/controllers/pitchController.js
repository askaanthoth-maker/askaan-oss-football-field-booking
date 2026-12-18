const pool = require('../config/db');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const { broadcastPitchStatusChanged, broadcastOperatingHoursUpdated } = require('../socket');
const { getPitchLinksMap, refreshPitchLinksCache } = require('../services/pitchLinkService');

function parseLinkedPitchIds(raw) {
  if (raw === undefined || raw === null || raw === '') return [];
  if (Array.isArray(raw)) {
    return [...new Set(raw.map(Number).filter(n => Number.isInteger(n) && n > 0))];
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return [...new Set(parsed.map(Number).filter(n => Number.isInteger(n) && n > 0))];
      }
    } catch (_) {
      return [...new Set(trimmed.split(',').map(Number).filter(n => Number.isInteger(n) && n > 0))];
    }
  }
  return [];
}

async function validateAndSavePitchLinks(conn, parentPitchId, rawLinkedIds) {
  const cleanIds = parseLinkedPitchIds(rawLinkedIds).filter(id => id !== Number(parentPitchId));

  if (cleanIds.length === 0) {
    await conn.query('DELETE FROM pitch_links WHERE parent_pitch_id = ?', [parentPitchId]);
    return [];
  }

  if (cleanIds.length < 2) {
    throw new Error('Mô hình Sân Gộp yêu cầu tích chọn tối thiểu 2 sân đơn thành phần.');
  }

  // Kiểm tra chính sân này không đang là sân con của sân gộp khác (tránh lồng nhiều tầng)
  const [asChild] = await conn.query('SELECT parent_pitch_id FROM pitch_links WHERE child_pitch_id = ? LIMIT 1', [parentPitchId]);
  if (asChild.length > 0) {
    throw new Error('Sân này đang là sân thành phần của một sân gộp khác, không thể biến thành sân gộp.');
  }

  // Kiểm tra tất cả sân con tồn tại và không có sân nào là sân gộp khác
  const [existingChildren] = await conn.query('SELECT id, name FROM pitches WHERE id IN (?)', [cleanIds]);
  if (existingChildren.length !== cleanIds.length) {
    throw new Error('Một hoặc nhiều sân thành phần được chọn không tồn tại.');
  }

  const [nestedParents] = await conn.query(
    'SELECT DISTINCT parent_pitch_id FROM pitch_links WHERE parent_pitch_id IN (?)',
    [cleanIds]
  );
  if (nestedParents.length > 0) {
    throw new Error('Không được chọn một Sân Gộp làm sân thành phần (chỉ chọn các sân đơn để tránh lồng vòng lặp).');
  }

  await conn.query('DELETE FROM pitch_links WHERE parent_pitch_id = ?', [parentPitchId]);
  for (const childId of cleanIds) {
    await conn.query('INSERT INTO pitch_links (parent_pitch_id, child_pitch_id) VALUES (?, ?)', [parentPitchId, childId]);
  }
  return cleanIds;
}

// 1. Lấy danh sách toàn bộ các sân bóng kèm điểm đánh giá sao
async function getAllPitches(req, res) {
  try {
    const showAll = req.query.all === 'true';
    const pitchType = req.query.type;
    let query = `
      SELECT 
        p.id, 
        p.name, 
        p.type, 
        p.price_default, 
        p.status, 
        p.avatar_url,
        p.avatar_url AS image,
        p.spec_size,
        p.spec_grass,
        p.spec_lighting,
        p.spec_netting,
        COALESCE(ROUND(AVG(r.rating), 1), 5.0) AS average_rating,
        COUNT(r.id) AS total_reviews
      FROM pitches p
      LEFT JOIN pitch_reviews r ON p.id = r.pitch_id
      WHERE 1=1
    `;
    const params = [];

    if (!showAll) {
      query += ` AND p.status = 'active'`;
    }

    if (pitchType && pitchType !== 'all') {
      query += ` AND p.type LIKE ?`;
      params.push(`%${pitchType}%`);
    }

    query += `
      GROUP BY p.id
      ORDER BY p.id ASC
    `;

    const [rows] = await pool.query(query, params);

    // Kèm địa chỉ & link Google Maps chung của cụm sân (ST-25) & quan hệ sân gộp (ST-32)
    let venueInfo = { address: '', google_maps_url: '' };
    try {
      const [vRows] = await pool.query('SELECT venue_name, address, google_maps_url FROM venue_settings ORDER BY id ASC LIMIT 1');
      if (vRows.length > 0) venueInfo = vRows[0];
    } catch (_) {}

    const { childrenByParent, parentsByChild } = await getPitchLinksMap(pool);
    const [allPitchNamesRows] = await pool.query('SELECT id, name, status FROM pitches');
    const pitchInfoById = new Map(allPitchNamesRows.map(p => [Number(p.id), p]));

    const enriched = rows.map(r => {
      const pid = Number(r.id);
      const childIds = childrenByParent.get(pid) || [];
      const parentIds = parentsByChild.get(pid) || [];
      const childNames = childIds.map(cid => pitchInfoById.get(cid)?.name).filter(Boolean);
      const hasChildMaintenance = childIds.some(cid => pitchInfoById.get(cid)?.status === 'maintenance');
      return {
        ...r,
        status: hasChildMaintenance ? 'maintenance' : r.status,
        raw_status: r.status,
        is_composite: childIds.length > 0,
        linked_pitch_ids: childIds,
        linked_pitch_names: childNames,
        parent_pitch_ids: parentIds,
        venue_address: venueInfo.address || '',
        venue_google_maps_url: venueInfo.google_maps_url || ''
      };
    });

    return res.status(200).json({
      success: true,
      total: enriched.length,
      venue: venueInfo,
      data: enriched
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy danh sách sân bóng: ' + error.message
    });
  }
}

// 2. Lấy chi tiết một sân bóng đầy đủ: Thông tin cơ bản, danh sách ảnh mô tả, danh sách review & điểm sao trung bình
async function getPitchById(req, res) {
  try {
    const pitchId = req.params.id;

    const [pitchRows] = await pool.query(
      'SELECT id, name, type, price_default, status, avatar_url, spec_size, spec_grass, spec_lighting, spec_netting FROM pitches WHERE id = ?',
      [pitchId]
    );

    if (pitchRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sân bóng yêu cầu.'
      });
    }

    // 1. Danh sách ảnh mô tả (pitch images)
    const [imageRows] = await pool.query(
      'SELECT id, image_url, caption, created_at FROM pitch_images WHERE pitch_id = ? ORDER BY id DESC',
      [pitchId]
    );

    // 2. Danh sách đánh giá & góp ý (reviews)
    const [reviewRows] = await pool.query(
      `SELECT id, customer_name, customer_phone, rating, comment, 
              DATE_FORMAT(created_at, '%d/%m/%Y %H:%i') AS created_at_formatted,
              created_at
       FROM pitch_reviews 
       WHERE pitch_id = ? 
       ORDER BY id DESC`,
      [pitchId]
    );

    // 3. Tính điểm sao trung bình tự động
    const totalReviews = reviewRows.length;
    const avgRating = totalReviews > 0
      ? Number((reviewRows.reduce((sum, r) => sum + Number(r.rating), 0) / totalReviews).toFixed(1))
      : 5.0;

    let venueInfo = { address: '', google_maps_url: '' };
    try {
      const [vRows] = await pool.query('SELECT venue_name, address, google_maps_url FROM venue_settings ORDER BY id ASC LIMIT 1');
      if (vRows.length > 0) venueInfo = vRows[0];
    } catch (_) {}

    const { childrenByParent, parentsByChild } = await getPitchLinksMap(pool);
    const childIds = childrenByParent.get(Number(pitchId)) || [];
    const parentIds = parentsByChild.get(Number(pitchId)) || [];
    let childNames = [];
    let hasChildMaintenance = false;
    if (childIds.length > 0) {
      const [cRows] = await pool.query('SELECT id, name, status FROM pitches WHERE id IN (?)', [childIds]);
      childNames = cRows.map(c => c.name);
      hasChildMaintenance = cRows.some(c => c.status === 'maintenance');
    }

    const pitchData = {
      ...pitchRows[0],
      status: hasChildMaintenance ? 'maintenance' : pitchRows[0].status,
      raw_status: pitchRows[0].status,
      is_composite: childIds.length > 0,
      linked_pitch_ids: childIds,
      linked_pitch_names: childNames,
      parent_pitch_ids: parentIds,
      image: pitchRows[0].avatar_url,
      venue_address: venueInfo.address || '',
      venue_google_maps_url: venueInfo.google_maps_url || '',
      images: imageRows, // Danh sách ảnh mô tả kèm id, image_url, caption
      gallery_urls: imageRows.map(img => img.image_url),
      reviews: reviewRows, // Danh sách review
      rating_stats: {
        average_rating: avgRating,
        total_reviews: totalReviews
      }
    };

    return res.status(200).json({
      success: true,
      data: pitchData
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy chi tiết sân: ' + error.message
    });
  }
}

// 3. Lấy danh sách các khung giờ cố định trong ngày
async function getTimeSlots(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT id, start_time, end_time, price_multiplier FROM time_slots ORDER BY start_time ASC'
    );
    return res.status(200).json({
      success: true,
      data: rows
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy danh sách khung giờ: ' + error.message
    });
  }
}

// 4. Admin tạo sân bóng mới (Hỗ trợ upload ảnh từ máy)
async function createPitch(req, res) {
  try {
    const { name, type, price_default, spec_size, spec_grass, spec_lighting, spec_netting } = req.body;

    if (!name || !type || !price_default) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ: Tên sân, Loại sân và Đơn giá.'
      });
    }

    // Chuyển đổi ảnh upload sang Base64 nếu <= 500KB; nếu lớn hơn lưu đường dẫn tĩnh /uploads/pitches để tránh lỗi MySQL ECONNRESET (ST-33)
    let avatarUrl = req.body.avatar_url || 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=800';
    if (req.file) {
      try {
        const fileBuffer = fs.readFileSync(req.file.path);
        if (fileBuffer.length <= 500 * 1024) {
          const mimeType = req.file.mimetype || 'image/jpeg';
          avatarUrl = `data:${mimeType};base64,${fileBuffer.toString('base64')}`;
        } else {
          avatarUrl = `/uploads/pitches/${req.file.filename}`;
        }
      } catch (e) {
        avatarUrl = `/uploads/pitches/${req.file.filename}`;
      }
    }

    const sSize = spec_size ? String(spec_size).trim() : null;
    const sGrass = spec_grass ? String(spec_grass).trim() : null;
    const sLighting = spec_lighting ? String(spec_lighting).trim() : null;
    const sNetting = spec_netting ? String(spec_netting).trim() : null;

    const conn = await pool.getConnection();
    let newPitchId;
    let savedLinkedIds = [];
    try {
      await conn.beginTransaction();
      const [result] = await conn.query(
        'INSERT INTO pitches (name, type, price_default, status, avatar_url, spec_size, spec_grass, spec_lighting, spec_netting) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [name.trim(), type.trim(), Number(price_default), 'active', avatarUrl, sSize, sGrass, sLighting, sNetting]
      );
      newPitchId = result.insertId;
      if (req.body.linked_pitch_ids !== undefined) {
        savedLinkedIds = await validateAndSavePitchLinks(conn, newPitchId, req.body.linked_pitch_ids);
      }
      await conn.commit();
    } catch (txErr) {
      try { await conn.rollback(); } catch (_) {}
      const statusCode = txErr.code ? 500 : 400;
      return res.status(statusCode).json({ success: false, message: 'Lỗi khi tạo sân bóng: ' + txErr.message });
    } finally {
      conn.release();
    }

    await refreshPitchLinksCache();

    return res.status(201).json({
      success: true,
      message: savedLinkedIds.length > 0
        ? `Thêm Sân Gộp "${name.trim()}" (liên kết ${savedLinkedIds.length} sân con) thành công!`
        : 'Thêm sân bóng mới thành công.',
      data: {
        id: newPitchId,
        name,
        type,
        price_default: Number(price_default),
        avatar_url: avatarUrl,
        spec_size: sSize,
        spec_grass: sGrass,
        spec_lighting: sLighting,
        spec_netting: sNetting,
        is_composite: savedLinkedIds.length > 0,
        linked_pitch_ids: savedLinkedIds
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi tạo sân bóng: ' + error.message
    });
  }
}

// 5. Admin xóa sân bóng
async function deletePitch(req, res) {
  try {
    const pitchId = req.params.id;

    const [existing] = await pool.query('SELECT id, name FROM pitches WHERE id = ?', [pitchId]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Sân bóng không tồn tại.'
      });
    }

    await pool.query('DELETE FROM pitches WHERE id = ?', [pitchId]);

    return res.status(200).json({
      success: true,
      message: `Đã xóa sân "${existing[0].name}" thành công!`
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi xóa sân: ' + error.message
    });
  }
}

// 6. Admin cập nhật trạng thái Bảo trì / Hoạt động
async function updatePitchStatus(req, res) {
  try {
    const pitchId = req.params.id;
    const { status } = req.body;

    if (!['active', 'maintenance'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái chỉ có thể là active hoặc maintenance.'
      });
    }

    await pool.query('UPDATE pitches SET status = ? WHERE id = ?', [status, pitchId]);

    // Phát broadcast real-time cho toàn bộ các client đang kết nối
    broadcastPitchStatusChanged(Number(pitchId), status);

    return res.status(200).json({
      success: true,
      message: `Đã chuyển trạng thái sân sang: ${status === 'maintenance' ? 'Đang bảo trì' : 'Đang hoạt động'}.`
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi cập nhật trạng thái sân: ' + error.message
    });
  }
}

// 7. Lấy danh sách quy định 4 ca và hệ số giá (Bao gồm ngày thường và cuối tuần T7/CN)
async function getTimeRules(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT id, shift_name, start_time, end_time, price_multiplier, weekend_multiplier, note FROM time_slot_rules ORDER BY start_time ASC'
    );
    return res.status(200).json({
      success: true,
      data: rows
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy danh sách cấu hình ca giờ: ' + error.message
    });
  }
}

// 8. Admin cập nhật tên ca, khung giờ và hệ số giá (Ngày thường & cuối tuần Thứ 7, Chủ Nhật)
async function updateTimeRule(req, res) {
  try {
    const ruleId = req.params.id;
    const { shift_name, start_time, end_time, price_multiplier, weekend_multiplier, note } = req.body;

    const [existingRows] = await pool.query(
      'SELECT id, shift_name, start_time, end_time FROM time_slot_rules WHERE id = ?',
      [ruleId]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy khung giờ ca cần cập nhật.'
      });
    }
    const existing = existingRows[0];

    if (price_multiplier === undefined || price_multiplier === null || Number(price_multiplier) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Hệ số giá ngày thường phải là một số lớn hơn 0.'
      });
    }

    if (weekend_multiplier !== undefined && (weekend_multiplier === null || Number(weekend_multiplier) <= 0)) {
      return res.status(400).json({
        success: false,
        message: 'Hệ số giá cuối tuần (Thứ 7 & CN) phải là một số lớn hơn 0.'
      });
    }

    const normalizeRuleTime = (val, fallback) => {
      if (val === undefined || val === null || String(val).trim() === '') return fallback;
      const raw = String(val).trim();
      const match = raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
      if (!match) return null;
      const h = Number(match[1]);
      const m = Number(match[2]);
      if (h < 0 || h > 23 || (m !== 0 && m !== 30)) return null;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
    };

    const finalStart = normalizeRuleTime(start_time, existing.start_time);
    const finalEnd = normalizeRuleTime(end_time, existing.end_time);

    if (!finalStart || !finalEnd) {
      return res.status(400).json({
        success: false,
        message: 'Giờ bắt đầu và giờ kết thúc phải hợp lệ theo mốc chẵn 30 phút (HH:00 hoặc HH:30).'
      });
    }

    if (finalStart >= finalEnd) {
      return res.status(400).json({
        success: false,
        message: 'Giờ bắt đầu phải nhỏ hơn giờ kết thúc.'
      });
    }

    // Kiểm tra chống chồng lấn khung giờ với các ca khác
    const [overlap] = await pool.query(
      `SELECT id, shift_name, start_time, end_time
       FROM time_slot_rules
       WHERE id != ? AND start_time < ? AND end_time > ?
       LIMIT 1`,
      [ruleId, finalEnd, finalStart]
    );

    if (overlap.length > 0) {
      const ov = overlap[0];
      return res.status(409).json({
        success: false,
        message: `Khung giờ bị chồng lấn với "${ov.shift_name}" (${String(ov.start_time).slice(0, 5)} - ${String(ov.end_time).slice(0, 5)}). Vui lòng điều chỉnh lại!`
      });
    }

    const finalShiftName = (shift_name !== undefined && String(shift_name).trim())
      ? String(shift_name).trim()
      : existing.shift_name;
    const wkMultiplier = weekend_multiplier ? Number(weekend_multiplier) : Number(price_multiplier);

    await pool.query(
      'UPDATE time_slot_rules SET shift_name = ?, start_time = ?, end_time = ?, price_multiplier = ?, weekend_multiplier = ?, note = ? WHERE id = ?',
      [finalShiftName, finalStart, finalEnd, Number(price_multiplier), wkMultiplier, note || null, ruleId]
    );

    return res.status(200).json({
      success: true,
      message: 'Cập nhật khung giờ và hệ số ca thành công!'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi cập nhật hệ số khung giờ: ' + error.message
    });
  }
}

// 8. Admin cập nhật thông tin sân bóng (Tên, Loại, Đơn giá, Ảnh nếu có)
async function updatePitch(req, res) {
  try {
    const pitchId = req.params.id;
    const { name, type, price_default, spec_size, spec_grass, spec_lighting, spec_netting } = req.body;

    if (!name || !type || !price_default) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ: Tên sân, Loại sân và Đơn giá.'
      });
    }

    const [existing] = await pool.query('SELECT * FROM pitches WHERE id = ?', [pitchId]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Sân bóng không tồn tại.'
      });
    }

    let avatarUrl = existing[0].avatar_url;
    if (req.file) {
      try {
        const fileBuffer = fs.readFileSync(req.file.path);
        if (fileBuffer.length <= 500 * 1024) {
          const mimeType = req.file.mimetype || 'image/jpeg';
          avatarUrl = `data:${mimeType};base64,${fileBuffer.toString('base64')}`;
        } else {
          avatarUrl = `/uploads/pitches/${req.file.filename}`;
        }
      } catch (e) {
        avatarUrl = `/uploads/pitches/${req.file.filename}`;
      }
    } else if (req.body.avatar_url) {
      avatarUrl = req.body.avatar_url;
    }

    const sSize = spec_size !== undefined ? (String(spec_size).trim() || null) : existing[0].spec_size;
    const sGrass = spec_grass !== undefined ? (String(spec_grass).trim() || null) : existing[0].spec_grass;
    const sLighting = spec_lighting !== undefined ? (String(spec_lighting).trim() || null) : existing[0].spec_lighting;
    const sNetting = spec_netting !== undefined ? (String(spec_netting).trim() || null) : existing[0].spec_netting;

    const conn = await pool.getConnection();
    let savedLinkedIds;
    try {
      await conn.beginTransaction();
      await conn.query(
        'UPDATE pitches SET name = ?, type = ?, price_default = ?, avatar_url = ?, spec_size = ?, spec_grass = ?, spec_lighting = ?, spec_netting = ? WHERE id = ?',
        [name.trim(), type.trim(), Number(price_default), avatarUrl, sSize, sGrass, sLighting, sNetting, pitchId]
      );
      if (req.body.linked_pitch_ids !== undefined) {
        savedLinkedIds = await validateAndSavePitchLinks(conn, pitchId, req.body.linked_pitch_ids);
      }
      await conn.commit();
    } catch (txErr) {
      try { await conn.rollback(); } catch (_) {}
      const statusCode = txErr.code ? 500 : 400;
      return res.status(statusCode).json({ success: false, message: 'Lỗi khi cập nhật sân: ' + txErr.message });
    } finally {
      conn.release();
    }

    await refreshPitchLinksCache();

    return res.status(200).json({
      success: true,
      message: `Đã cập nhật sân "${name}" thành công!`,
      data: {
        id: Number(pitchId),
        name: name.trim(),
        type: type.trim(),
        price_default: Number(price_default),
        avatar_url: avatarUrl,
        spec_size: sSize,
        spec_grass: sGrass,
        spec_lighting: sLighting,
        spec_netting: sNetting,
        ...(savedLinkedIds !== undefined ? { is_composite: savedLinkedIds.length > 0, linked_pitch_ids: savedLinkedIds } : {})
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi cập nhật sân: ' + error.message
    });
  }
}

// 9. Thêm ảnh mô tả cho sân bóng (Upload file hoặc gửi URL)
async function addPitchImage(req, res) {
  try {
    const pitchId = req.params.id;
    const { caption } = req.body;

    const [existing] = await pool.query('SELECT id, name FROM pitches WHERE id = ?', [pitchId]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Sân bóng không tồn tại.' });
    }

    let imageUrl = req.body.image_url;
    if (req.file) {
      try {
        const mimeType = req.file.mimetype || 'image/jpeg';
        const fileBuffer = fs.readFileSync(req.file.path);
        imageUrl = `data:${mimeType};base64,${fileBuffer.toString('base64')}`;
      } catch (e) {
        imageUrl = `/uploads/pitches/${req.file.filename}`;
      }
    }

    if (!imageUrl) {
      return res.status(400).json({ success: false, message: 'Vui lòng tải lên file ảnh hoặc nhập đường dẫn ảnh.' });
    }

    const [result] = await pool.query(
      'INSERT INTO pitch_images (pitch_id, image_url, caption) VALUES (?, ?, ?)',
      [pitchId, imageUrl, caption || null]
    );

    return res.status(201).json({
      success: true,
      message: 'Đã thêm ảnh mô tả thành công!',
      data: {
        id: result.insertId,
        pitch_id: Number(pitchId),
        image_url: imageUrl,
        caption: caption || null
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi thêm ảnh mô tả: ' + error.message
    });
  }
}

// 10. Xóa ảnh mô tả của sân
async function deletePitchImage(req, res) {
  try {
    const { id, imageId } = req.params;

    const [existing] = await pool.query('SELECT id FROM pitch_images WHERE id = ? AND pitch_id = ?', [imageId, id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Ảnh mô tả không tồn tại.' });
    }

    await pool.query('DELETE FROM pitch_images WHERE id = ?', [imageId]);

    return res.status(200).json({
      success: true,
      message: 'Đã xóa ảnh mô tả thành công!'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi xóa ảnh: ' + error.message
    });
  }
}

// 11. Thêm đánh giá & góp ý cho sân bóng
async function addPitchReview(req, res) {
  try {
    const pitchId = req.params.id;
    let { customer_name, customer_phone, rating, comment } = req.body;

    // Nếu không truyền customer_name từ body, thử lấy từ JWT Bearer token nếu có
    if ((!customer_name || customer_name.trim() === '') && req.headers['authorization']) {
      try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        if (token) {
          const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || 'do_an_tot_nghiep_san_bong_secret_key_2026'
          );
          if (decoded && decoded.role === 'customer') {
            const [cust] = await pool.query('SELECT full_name, phone FROM customers WHERE id = ?', [decoded.id]);
            if (cust.length > 0) {
              customer_name = cust[0].full_name || cust[0].phone;
              customer_phone = customer_phone || cust[0].phone;
            }
          } else if (decoded && decoded.username) {
            customer_name = decoded.username;
          }
        }
      } catch (err) {
        // Token không giải mã được hoặc hết hạn, bỏ qua
      }
    }

    if (!customer_name || customer_name.trim() === '') {
      customer_name = 'Khách hàng';
    }

    const star = Math.min(5, Math.max(1, Number(rating) || 5));

    const [existing] = await pool.query('SELECT id FROM pitches WHERE id = ?', [pitchId]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Sân bóng không tồn tại.' });
    }


    const [result] = await pool.query(
      'INSERT INTO pitch_reviews (pitch_id, customer_name, customer_phone, rating, comment) VALUES (?, ?, ?, ?, ?)',
      [pitchId, customer_name.trim(), customer_phone ? customer_phone.trim() : null, star, comment ? comment.trim() : null]
    );

    return res.status(201).json({
      success: true,
      message: 'Cảm ơn bạn đã gửi đánh giá & góp ý!',
      data: {
        id: result.insertId,
        pitch_id: Number(pitchId),
        customer_name: customer_name.trim(),
        rating: star,
        comment: comment || null
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi thêm đánh giá: ' + error.message
    });
  }
}

// 12. Lấy toàn bộ đánh giá của tất cả các sân (Dành cho Admin quản lý)
async function getAllPitchReviews(req, res) {
  try {
    const { pitch_id } = req.query;
    let query = `
      SELECT r.id, r.pitch_id, r.customer_name, r.customer_phone, r.rating, r.comment,
             DATE_FORMAT(r.created_at, '%d/%m/%Y %H:%i') AS created_at_formatted,
             r.created_at, p.name AS pitch_name
      FROM pitch_reviews r
      JOIN pitches p ON r.pitch_id = p.id
    `;
    const params = [];

    if (pitch_id) {
      query += ' WHERE r.pitch_id = ?';
      params.push(pitch_id);
    }

    query += ' ORDER BY r.id DESC';

    const [rows] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      total: rows.length,
      data: rows
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy danh sách đánh giá: ' + error.message
    });
  }
}

// 13. Xóa đánh giá & góp ý (Dành cho Admin)
async function deletePitchReview(req, res) {
  try {
    const reviewId = req.params.reviewId;

    const [existing] = await pool.query('SELECT id FROM pitch_reviews WHERE id = ?', [reviewId]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Đánh giá không tồn tại.' });
    }

    await pool.query('DELETE FROM pitch_reviews WHERE id = ?', [reviewId]);

    return res.status(200).json({
      success: true,
      message: 'Đã xóa đánh giá thành công!'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi xóa đánh giá: ' + error.message
    });
  }
}

// 14. Lấy & Cập nhật địa chỉ cụm sân + link Google Maps + giờ hoạt động (ST-25, ST-39)
async function getVenueInfo(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT id, venue_name, address, google_maps_url, open_time, close_time, updated_at FROM venue_settings ORDER BY id ASC LIMIT 1'
    );
    const info = rows[0] ? {
      ...rows[0],
      open_time: rows[0].open_time || '05:00',
      close_time: rows[0].close_time || '23:00'
    } : {
      venue_name: 'Uniland Sport Park',
      address: '98 Cách Mạng Tháng 8, Cẩm Lệ, Đà Nẵng',
      google_maps_url: 'https://www.google.com/maps?q=16.0185,108.2104',
      open_time: '05:00',
      close_time: '23:00'
    };
    return res.status(200).json({ success: true, data: info });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy thông tin địa chỉ cụm sân: ' + error.message
    });
  }
}

async function updateVenueInfo(req, res) {
  try {
    const { venue_name, address, google_maps_url } = req.body;
    const cleanAddress = String(address || '').trim();
    const cleanMapsUrl = String(google_maps_url || '').trim();
    const cleanVenueName = String(venue_name || 'Uniland Sport Park').trim() || 'Uniland Sport Park';

    if (!cleanAddress) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập địa chỉ hiển thị của sân bóng.'
      });
    }

    const [rows] = await pool.query('SELECT id FROM venue_settings ORDER BY id ASC LIMIT 1');
    if (rows.length > 0) {
      await pool.query(
        'UPDATE venue_settings SET venue_name = ?, address = ?, google_maps_url = ? WHERE id = ?',
        [cleanVenueName, cleanAddress, cleanMapsUrl || null, rows[0].id]
      );
    } else {
      await pool.query(
        'INSERT INTO venue_settings (venue_name, address, google_maps_url) VALUES (?, ?, ?)',
        [cleanVenueName, cleanAddress, cleanMapsUrl || null]
      );
    }

    return res.status(200).json({
      success: true,
      message: 'Đã lưu địa chỉ sân & link Google Maps thành công!',
      data: {
        venue_name: cleanVenueName,
        address: cleanAddress,
        google_maps_url: cleanMapsUrl || null
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lưu địa chỉ cụm sân: ' + error.message
    });
  }
}

// 15. Admin cập nhật Giờ mở cửa & Giờ đóng cửa của cụm sân (xuyên suốt, không nghỉ trưa — ST-39)
async function updateOperatingHours(req, res) {
  try {
    const { open_time, close_time } = req.body || {};
    const timeRegex = /^([01]\d|2[0-4]):(00|30)$/;
    const cleanOpen = String(open_time || '').trim();
    const cleanClose = String(close_time || '').trim();

    if (!timeRegex.test(cleanOpen) || !timeRegex.test(cleanClose)) {
      return res.status(400).json({
        success: false,
        message: 'Giờ mở cửa và giờ đóng cửa phải đúng định dạng HH:00 hoặc HH:30.'
      });
    }

    const toMin = (t) => {
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    };
    const openMin = toMin(cleanOpen);
    const closeMin = toMin(cleanClose);

    if (openMin >= closeMin || closeMin > 24 * 60) {
      return res.status(400).json({
        success: false,
        message: 'Giờ đóng cửa phải lớn hơn giờ mở cửa và không vượt quá 24:00.'
      });
    }
    if (closeMin - openMin < 60) {
      return res.status(400).json({
        success: false,
        message: 'Khoảng thời gian hoạt động tối thiểu phải từ 60 phút trở lên.'
      });
    }

    const [rows] = await pool.query('SELECT id FROM venue_settings ORDER BY id ASC LIMIT 1');
    if (rows.length > 0) {
      await pool.query(
        'UPDATE venue_settings SET open_time = ?, close_time = ? WHERE id = ?',
        [cleanOpen, cleanClose, rows[0].id]
      );
    } else {
      await pool.query(
        `INSERT INTO venue_settings (venue_name, address, google_maps_url, open_time, close_time)
         VALUES ('Uniland Sport Park', '98 Cách Mạng Tháng 8, Cẩm Lệ, Đà Nẵng', 'https://www.google.com/maps?q=16.0185,108.2104', ?, ?)`,
        [cleanOpen, cleanClose]
      );
    }

    broadcastOperatingHoursUpdated({ open_time: cleanOpen, close_time: cleanClose });

    return res.status(200).json({
      success: true,
      message: `Đã lưu giờ hoạt động của sân: ${cleanOpen} – ${cleanClose} (xuyên suốt không nghỉ trưa)!`,
      data: { open_time: cleanOpen, close_time: cleanClose }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lưu giờ hoạt động: ' + error.message
    });
  }
}

module.exports = {
  getAllPitches,
  getPitchById,
  getTimeSlots,
  createPitch,
  updatePitch,
  deletePitch,
  updatePitchStatus,
  getTimeRules,
  updateTimeRule,
  addPitchImage,
  deletePitchImage,
  addPitchReview,
  getAllPitchReviews,
  deletePitchReview,
  getVenueInfo,
  updateVenueInfo,
  updateOperatingHours
};