const pool = require('../config/db');
const { broadcastMatchmakingCreated, broadcastMatchmakingUpdated } = require('../socket');
const { createNotification } = require('../services/notificationService');

// Helper trích xuất tọa độ latitude, longitude từ URL Google Maps hoặc chuỗi nhập
function extractCoordinates(url, lat, lng) {
  if (lat && lng && !isNaN(parseFloat(lat)) && !isNaN(parseFloat(lng))) {
    return { lat: parseFloat(lat), lng: parseFloat(lng) };
  }
  if (!url || typeof url !== 'string') return { lat: null, lng: null };

  const atMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };
  }

  const qMatch = url.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/) || url.match(/\/(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (qMatch) {
    return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };
  }

  const commaMatch = url.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
  if (commaMatch) {
    return { lat: parseFloat(commaMatch[1]), lng: parseFloat(commaMatch[2]) };
  }

  return { lat: null, lng: null };
}

// 1. Lấy danh sách các bài đăng ghép trận / tìm đối thủ
async function getMatchPosts(req, res) {
  try {
    // Dùng ngày/giờ cục bộ của server (tránh lệch múi giờ MySQL UTC vs +07:00)
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const nowTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    // Tự động chuyển các bài đăng 'open' đã qua thời gian đá sang trạng thái 'expired'
    await pool.query(
      `UPDATE match_posts
       SET status = 'expired'
       WHERE status = 'open'
         AND match_date IS NOT NULL
         AND (
           match_date < ?
           OR (match_date = ? AND COALESCE(end_time, start_time) IS NOT NULL AND COALESCE(end_time, start_time) < ?)
         )`,
      [todayStr, todayStr, nowTimeStr]
    );

    const { post_type, date, pitch_id, skill_level, status } = req.query;

    let query = `
      SELECT 
        mp.*,
        DATE_FORMAT(mp.match_date, '%Y-%m-%d') AS match_date,
        c.full_name AS author_name,
        c.avatar_url AS author_avatar,
        COALESCE(c.reputation_score, 100) AS author_reputation,
        p.name AS linked_pitch_name,
        p.avatar_url AS pitch_avatar,
        b.status AS booking_status
      FROM match_posts mp
      LEFT JOIN customers c ON mp.customer_id = c.id
      LEFT JOIN pitches p ON mp.pitch_id = p.id
      LEFT JOIN bookings b ON mp.booking_id = b.id
      WHERE 1=1
    `;
    const params = [];

    // Lọc theo trạng thái (mặc định lấy các bài 'open'/'matched' còn hạn; nếu status='all' cho Admin lấy tất cả)
    if (status && status !== 'all') {
      query += ' AND mp.status = ?';
      params.push(status);
    } else if (!status) {
      query += " AND mp.status IN ('open', 'matched')";
    }

    // Luồng công khai (Web & Mobile App): ẩn hoàn toàn các kèo đã qua ngày/giờ thi đấu
    if (status !== 'all') {
      query += ` AND (
        mp.match_date IS NULL
        OR mp.match_date > ?
        OR (
          mp.match_date = ?
          AND (COALESCE(mp.end_time, mp.start_time) IS NULL OR COALESCE(mp.end_time, mp.start_time) >= ?)
        )
      )`;
      params.push(todayStr, todayStr, nowTimeStr);
    }

    // Lọc theo loại kèo (team_vs_team: tìm đối | need_players: tuyển quân)
    if (post_type && post_type !== 'all') {
      query += ' AND mp.post_type = ?';
      params.push(post_type);
    }

    // Lọc theo ngày đá
    if (date) {
      if (date === 'today') {
        query += ' AND mp.match_date = CURDATE()';
      } else if (date === 'tomorrow') {
        query += ' AND mp.match_date = DATE_ADD(CURDATE(), INTERVAL 1 DAY)';
      } else {
        query += ' AND mp.match_date = ?';
        params.push(date);
      }
    }

    // Lọc theo sân bóng
    if (pitch_id && pitch_id !== 'all') {
      query += ' AND mp.pitch_id = ?';
      params.push(Number(pitch_id));
    }

    // Lọc theo trình độ
    if (skill_level && skill_level !== 'all') {
      query += ' AND mp.skill_level = ?';
      params.push(skill_level);
    }

    query += `
      ORDER BY 
        CASE WHEN mp.status = 'open' THEN 0 ELSE 1 END,
        mp.match_date ASC, 
        mp.start_time ASC, 
        mp.id DESC
    `;

    const [rows] = await pool.query(query, params);

    if (rows.length > 0) {
      const postIds = rows.map(r => r.id);
      const [partRows] = await pool.query(
        `SELECT mp.id, mp.post_id, mp.customer_id, mp.participant_name, mp.participant_phone,
                mp.note, mp.deposit_status, mp.status, mp.reputation_delta, mp.created_at,
                COALESCE(c.reputation_score, 100) AS reputation_score
         FROM match_participants mp
         LEFT JOIN customers c ON c.id = mp.customer_id
         WHERE mp.post_id IN (?) AND mp.status != 'cancelled'
         ORDER BY mp.id ASC`,
        [postIds]
      );
      const partMap = new Map();
      for (const p of partRows) {
        if (!partMap.has(p.post_id)) partMap.set(p.post_id, []);
        partMap.get(p.post_id).push(p);
      }
      for (const r of rows) {
        const list = partMap.get(r.id) || [];
        r.participants = list;
        r.slots_needed = Math.max(1, Number(r.slots_needed || 1));
        r.slots_filled = list.filter(p => p.status === 'joined' || p.status === 'completed').length;
        r.deposit_amount = Number(r.deposit_amount || 0);
        r.author_reputation = Number(r.author_reputation ?? 100);
      }
    }

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows
    });
  } catch (error) {
    console.error('Lỗi khi lấy danh sách ghép trận:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi hệ thống khi tải danh sách ghép trận: ' + error.message
    });
  }
}

// 2. Tạo bài đăng ghép trận mới (Chống spam tối đa 3 bài/ngày)
async function createMatchPost(req, res) {
  try {
    let customerId = req.user && req.user.role === 'customer' ? req.user.id : (req.user ? req.user.id : null);
    const userId = req.user && (req.user.role === 'admin' || req.user.role === 'staff') ? req.user.id : null;

    // Nếu chưa có customerId nhưng có số điện thoại liên hệ, tra cứu theo SĐT khách hàng
    if (!customerId && req.body && req.body.contact_phone) {
      const [custRows] = await pool.query('SELECT id FROM customers WHERE phone = ?', [req.body.contact_phone.trim()]);
      if (custRows.length > 0) {
        customerId = custRows[0].id;
      }
    }

    // Kiểm tra giới hạn 3 bài/ngày/người
    if (customerId) {
      const [limitCheck] = await pool.query(
        'SELECT COUNT(*) AS count FROM match_posts WHERE customer_id = ? AND DATE(created_at) = CURDATE()',
        [customerId]
      );
      if (limitCheck[0].count >= 3) {
        return res.status(400).json({
          success: false,
          message: 'Bạn đã đăng 3 kèo trong ngày hôm nay. Giới hạn tối đa 3 bài/ngày để tránh spam hệ thống!'
        });
      }
    }

    let {
      booking_id,
      pitch_id,
      pitch_type,
      pitch_name,
      pitch_address,
      google_maps_url,
      latitude,
      longitude,
      post_type,
      title,
      match_date,
      start_time,
      end_time,
      price_share_type,
      skill_level,
      positions_needed,
      contact_name,
      contact_phone,
      zalo_link,
      facebook_link,
      description,
      slots_needed,
      deposit_amount,
      deposit_info
    } = req.body;

    // Nếu người dùng chọn từ đơn đặt sân đã có
    if (booking_id) {
      const [bookingRows] = await pool.query(
        `SELECT b.id, b.pitch_id, b.booking_date, b.start_time, b.end_time, b.customer_name, b.customer_phone, p.name AS pitch_name, p.type AS pitch_type
         FROM bookings b
         LEFT JOIN pitches p ON b.pitch_id = p.id
         WHERE b.id = ?`,
        [booking_id]
      );

      if (bookingRows.length > 0) {
        const b = bookingRows[0];
        pitch_id = b.pitch_id;
        pitch_name = b.pitch_name || pitch_name;
        pitch_type = b.pitch_type || pitch_type;
        match_date = b.booking_date;
        start_time = b.start_time;
        end_time = b.end_time || end_time;
        if (!contact_name) contact_name = b.customer_name;
        if (!contact_phone) contact_phone = b.customer_phone;
      }
    }

    // Validate dữ liệu bắt buộc: chỉ cần Tên liên hệ và Số điện thoại (ngày/giờ không bắt buộc, không cần đặt trước)
    if (!contact_name || !contact_phone) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng điền đầy đủ Tên liên hệ và Số điện thoại!'
      });
    }

    // Trích xuất tọa độ từ link Google Maps hoặc tọa độ truyền trực tiếp
    const coords = extractCoordinates(google_maps_url, latitude, longitude);
    let finalLat = coords.lat;
    let finalLng = coords.lng;

    // Nếu không có tọa độ GPS nào, cấp tọa độ mặc định (Đà Nẵng / Trung tâm) kèm jitter nhẹ
    if (!finalLat || !finalLng) {
      const baseLat = 16.054407;
      const baseLng = 108.202167;
      const jitterLat = (Math.random() - 0.5) * 0.04;
      const jitterLng = (Math.random() - 0.5) * 0.04;
      finalLat = Number((baseLat + jitterLat).toFixed(6));
      finalLng = Number((baseLng + jitterLng).toFixed(6));
    }

    // Nếu có pitch_id mà chưa có pitch_name, query lấy pitch_name
    if (pitch_id && !pitch_name) {
      const [pRows] = await pool.query('SELECT name, type FROM pitches WHERE id = ?', [pitch_id]);
      if (pRows.length > 0) {
        pitch_name = pRows[0].name;
        if (!pitch_type) pitch_type = pRows[0].type;
      }
    }

    const selectedPitchType = pitch_type || 'Sân 5';
    const finalPitchName = pitch_name ? pitch_name.trim() : `${selectedPitchType} (Khu vực tự do)`;
    const type = post_type === 'need_players' ? 'need_players' : 'team_vs_team';
    const finalTitle = title ? title.trim() : (type === 'team_vs_team' ? `Tìm đối giao lưu - ${selectedPitchType}` : `Tuyển thành viên đá ghép - ${selectedPitchType}`);
    const finalSlotsNeeded = type === 'need_players'
      ? Math.min(22, Math.max(1, parseInt(slots_needed, 10) || 1))
      : 1;
    const finalDepositAmount = Math.max(0, Math.round(Number(deposit_amount) || 0));
    const finalDepositInfo = deposit_info && String(deposit_info).trim() ? String(deposit_info).trim().slice(0, 255) : null;

    const [insertResult] = await pool.query(
      `INSERT INTO match_posts (
        customer_id, booking_id, pitch_id, pitch_type, post_type, title,
        match_date, start_time, end_time, pitch_name, pitch_address,
        google_maps_url, latitude, longitude,
        price_share_type, skill_level, positions_needed,
        contact_name, contact_phone, zalo_link, facebook_link,
        description, slots_needed, deposit_amount, deposit_info, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')`,
      [
        customerId,
        booking_id || null,
        pitch_id || null,
        selectedPitchType,
        type,
        finalTitle,
        match_date || null,
        start_time || null,
        end_time || null,
        finalPitchName,
        pitch_address || (google_maps_url ? 'Theo vị trí Google Maps' : 'Chưa định vị cụ thể'),
        google_maps_url || null,
        finalLat,
        finalLng,
        price_share_type || '50_50',
        skill_level || 'vui_ve',
        positions_needed || null,
        contact_name.trim(),
        contact_phone.trim(),
        zalo_link && zalo_link.trim() ? zalo_link.trim() : contact_phone.trim(),
        null, // facebook_link loại bỏ hoàn toàn
        description ? description.trim() : null,
        finalSlotsNeeded,
        finalDepositAmount,
        finalDepositInfo
      ]
    );

    const newPostId = insertResult.insertId;

    // Lấy thông tin bài vừa tạo để trả về và broadcast realtime
    const [createdRows] = await pool.query(
      `SELECT 
        mp.*,
        DATE_FORMAT(mp.match_date, '%Y-%m-%d') AS match_date,
        c.full_name AS author_name,
        c.avatar_url AS author_avatar,
        COALESCE(c.reputation_score, 100) AS author_reputation,
        p.name AS linked_pitch_name,
        p.avatar_url AS pitch_avatar
       FROM match_posts mp
       LEFT JOIN customers c ON mp.customer_id = c.id
       LEFT JOIN pitches p ON mp.pitch_id = p.id
       WHERE mp.id = ?`,
      [newPostId]
    );

    const createdPost = createdRows[0];
    if (createdPost) {
      createdPost.participants = [];
      createdPost.slots_needed = Math.max(1, Number(createdPost.slots_needed || 1));
      createdPost.slots_filled = 0;
      createdPost.deposit_amount = Number(createdPost.deposit_amount || 0);
      createdPost.author_reputation = Number(createdPost.author_reputation ?? 100);
    }

    // Phát broadcast WebSocket thời gian thực
    try {
      broadcastMatchmakingCreated(createdPost);
    } catch (e) {
      console.warn('Lỗi gửi broadcast matchmaking:', e);
    }

    return res.status(201).json({
      success: true,
      message: 'Đăng tin ghép trận / tìm đối thủ thành công!',
      data: createdPost
    });
  } catch (error) {
    console.error('Lỗi khi đăng bài ghép trận:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi tạo bài đăng ghép trận: ' + error.message
    });
  }
}

// 3. Đóng kèo / Đã tìm thấy đối (status -> 'matched')
async function closeMatchPost(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM match_posts WHERE id = ?', [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài đăng ghép trận này.'
      });
    }

    const post = rows[0];
    // Kiểm tra chủ bài: khớp customer_id HOẶC khớp số điện thoại
    const isOwner = Boolean(
      req.user && (
        (post.customer_id && Number(post.customer_id) === Number(req.user.id)) ||
        (req.user.phone && post.contact_phone && String(req.user.phone).trim() === String(post.contact_phone).trim())
      )
    );
    const isStaff = Boolean(req.user && (req.user.role === 'admin' || req.user.role === 'staff'));

    if (!isOwner && !isStaff) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền đóng bài viết này.'
      });
    }

    await pool.query("UPDATE match_posts SET status = 'matched' WHERE id = ?", [id]);
    post.status = 'matched';

    try {
      broadcastMatchmakingUpdated(post);
    } catch (e) {
      console.warn('Lỗi broadcast matchmaking update:', e);
    }

    return res.status(200).json({
      success: true,
      message: 'Đã đóng kèo thành công! Bài đăng sẽ hiển thị trạng thái "Đã tìm thấy đối".',
      data: post
    });
  } catch (error) {
    console.error('Lỗi khi đóng bài ghép trận:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi hệ thống khi đóng bài ghép trận: ' + error.message
    });
  }
}

// 4. Xóa bài đăng ghép trận (Chủ bài hoặc Admin)
async function deleteMatchPost(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM match_posts WHERE id = ?', [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài đăng ghép trận.'
      });
    }

    const post = rows[0];
    // Kiểm tra chủ bài: khớp customer_id HOẶC khớp số điện thoại
    const isOwner = Boolean(
      req.user && (
        (post.customer_id && Number(post.customer_id) === Number(req.user.id)) ||
        (req.user.phone && post.contact_phone && String(req.user.phone).trim() === String(post.contact_phone).trim())
      )
    );
    const isStaff = Boolean(req.user && (req.user.role === 'admin' || req.user.role === 'staff'));

    if (!isOwner && !isStaff) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xóa bài đăng này.'
      });
    }

    await pool.query('DELETE FROM match_posts WHERE id = ?', [id]);

    try {
      broadcastMatchmakingUpdated({ id: Number(id), status: 'deleted' });
    } catch (e) {
      console.warn('Lỗi broadcast matchmaking delete:', e);
    }

    return res.status(200).json({
      success: true,
      message: 'Đã xóa bài đăng ghép trận thành công!'
    });
  } catch (error) {
    console.error('Lỗi khi xóa bài ghép trận:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi hệ thống khi xóa bài đăng: ' + error.message
    });
  }
}

// Helper điều chỉnh điểm uy tín khách hàng (0..100)
async function adjustCustomerReputation(customerId, delta, connection = pool) {
  if (!customerId || !delta) return null;
  await connection.query(
    `UPDATE customers
     SET reputation_score = LEAST(100, GREATEST(0, COALESCE(reputation_score, 100) + ?))
     WHERE id = ?`,
    [delta, customerId]
  );
  const [rows] = await connection.query('SELECT COALESCE(reputation_score, 100) AS reputation_score FROM customers WHERE id = ?', [customerId]);
  return rows.length > 0 ? Number(rows[0].reputation_score) : null;
}

function isPostOwnerOrStaff(post, user) {
  if (!user) return { isOwner: false, isStaff: false };
  const isOwner = Boolean(
    (post.customer_id && Number(post.customer_id) === Number(user.id)) ||
    (user.phone && post.contact_phone && String(user.phone).trim() === String(post.contact_phone).trim())
  );
  const isStaff = Boolean(user.role === 'admin' || user.role === 'staff');
  return { isOwner, isStaff };
}

// 5. Chủ bài / Admin tăng giảm số lượng cần tuyển (ST-41)
async function updateMatchSlots(req, res) {
  try {
    const { id } = req.params;
    const { slots_needed } = req.body || {};
    const targetSlots = parseInt(slots_needed, 10);
    if (!Number.isInteger(targetSlots) || targetSlots < 1 || targetSlots > 22) {
      return res.status(400).json({ success: false, message: 'Số lượng cần tuyển phải từ 1 đến 22.' });
    }

    const [rows] = await pool.query('SELECT * FROM match_posts WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Không tìm thấy bài đăng.' });
    const post = rows[0];

    const { isOwner, isStaff } = isPostOwnerOrStaff(post, req.user);
    if (!isOwner && !isStaff) {
      return res.status(403).json({ success: false, message: 'Chỉ chủ bài đăng hoặc quản trị viên mới được chỉnh số lượng.' });
    }

    const [cntRows] = await pool.query(
      "SELECT COUNT(*) AS filled FROM match_participants WHERE post_id = ? AND status IN ('joined', 'completed')",
      [id]
    );
    const filled = Number(cntRows[0]?.filled || 0);
    if (targetSlots < filled) {
      return res.status(400).json({
        success: false,
        message: `Hiện đã có ${filled} người tham gia, không thể giảm số lượng thấp hơn ${filled}.`
      });
    }

    let nextStatus = post.status;
    if (post.status === 'matched' && targetSlots > filled) nextStatus = 'open';
    else if (post.status === 'open' && targetSlots <= filled) nextStatus = 'matched';

    await pool.query('UPDATE match_posts SET slots_needed = ?, status = ? WHERE id = ?', [targetSlots, nextStatus, id]);
    try { broadcastMatchmakingUpdated({ id: Number(id), slots_needed: targetSlots, status: nextStatus }); } catch (_) {}

    return res.status(200).json({
      success: true,
      message: `Đã cập nhật số lượng cần tuyển thành ${targetSlots} (hiện có ${filled}/${targetSlots}).`,
      data: { id: Number(id), slots_needed: targetSlots, slots_filled: filled, status: nextStatus }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật số lượng: ' + err.message });
  }
}

// 6. Khách hàng tham gia kèo / xin slot tuyển quân (lưu vào match_participants — ST-41)
async function joinMatchPost(req, res) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { id } = req.params;
    const customerId = req.user?.id;
    if (!customerId || req.user?.role !== 'customer') {
      await conn.rollback();
      return res.status(403).json({ success: false, message: 'Vui lòng đăng nhập tài khoản Khách hàng để tham gia kèo.' });
    }

    const [postRows] = await conn.query('SELECT * FROM match_posts WHERE id = ? FOR UPDATE', [id]);
    if (postRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài đăng ghép trận.' });
    }
    const post = postRows[0];

    if (post.status !== 'open') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Kèo này đã đủ người hoặc đã đóng.' });
    }

    const { isOwner } = isPostOwnerOrStaff(post, req.user);
    if (isOwner) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Bạn là chủ bài đăng này nên không cần bấm tham gia.' });
    }

    const [custRows] = await conn.query(
      'SELECT id, full_name, phone, COALESCE(reputation_score, 100) AS reputation_score FROM customers WHERE id = ?',
      [customerId]
    );
    if (custRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản khách hàng.' });
    }
    const cust = custRows[0];
    const slotsNeeded = Math.max(1, Number(post.slots_needed || 1));

    const [activeParts] = await conn.query(
      "SELECT id, customer_id FROM match_participants WHERE post_id = ? AND status IN ('joined', 'completed')",
      [id]
    );
    if (activeParts.some(p => Number(p.customer_id) === Number(customerId))) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Bạn đã tham gia bài đăng này rồi!' });
    }
    if (activeParts.length >= slotsNeeded) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Bài đăng này đã đủ số lượng người tham gia!' });
    }

    const participantName = String(req.body?.participant_name || cust.full_name || 'Thành viên').trim();
    const participantPhone = String(req.body?.participant_phone || cust.phone || '').trim();
    const note = req.body?.note ? String(req.body.note).trim().slice(0, 255) : null;
    const depositStatus = Number(post.deposit_amount || 0) > 0 ? 'pending' : 'none';

    // Nếu trước đây từng hủy bài này -> cho phép tham gia lại (UPDATE thay vì lỗi UNIQUE)
    const [prevRows] = await conn.query(
      'SELECT id FROM match_participants WHERE post_id = ? AND customer_id = ?',
      [id, customerId]
    );
    let participantId;
    if (prevRows.length > 0) {
      participantId = prevRows[0].id;
      await conn.query(
        `UPDATE match_participants
         SET participant_name = ?, participant_phone = ?, note = ?, deposit_status = ?, status = 'joined', reputation_delta = 0
         WHERE id = ?`,
        [participantName, participantPhone, note, depositStatus, participantId]
      );
    } else {
      const [ins] = await conn.query(
        `INSERT INTO match_participants (post_id, customer_id, participant_name, participant_phone, note, deposit_status, status)
         VALUES (?, ?, ?, ?, ?, ?, 'joined')`,
        [id, customerId, participantName, participantPhone, note, depositStatus]
      );
      participantId = ins.insertId;
    }

    const newFilled = activeParts.length + 1;
    const nextPostStatus = newFilled >= slotsNeeded ? 'matched' : 'open';
    if (nextPostStatus !== post.status) {
      await conn.query('UPDATE match_posts SET status = ? WHERE id = ?', [nextPostStatus, id]);
    }

    await conn.commit();
    try { broadcastMatchmakingUpdated({ id: Number(id), slots_filled: newFilled, status: nextPostStatus }); } catch (_) {}

    if (post.contact_phone) {
      createNotification({
        recipientType: 'customer',
        phoneNumber: post.contact_phone,
        title: `⚽ Có người tham gia kèo #${id}`,
        message: `${participantName} (${participantPhone}) vừa tham gia "${post.title || post.pitch_name}" (${newFilled}/${slotsNeeded}).`,
        type: 'match_join',
        referenceId: Number(id)
      });
    }

    return res.status(200).json({
      success: true,
      message: Number(post.deposit_amount || 0) > 0
        ? `Tham gia thành công (${newFilled}/${slotsNeeded})! Vui lòng chuyển cọc ${Number(post.deposit_amount).toLocaleString('vi-VN')}đ và bấm "Đã chuyển cọc".`
        : `Tham gia thành công (${newFilled}/${slotsNeeded})! Thông tin của bạn đã được lưu vào bài đăng.`,
      data: { participant_id: participantId, slots_filled: newFilled, slots_needed: slotsNeeded, status: nextPostStatus }
    });
  } catch (err) {
    try { await conn.rollback(); } catch (_) {}
    return res.status(500).json({ success: false, message: 'Lỗi khi tham gia kèo: ' + err.message });
  } finally {
    conn.release();
  }
}

// 7. Người tham gia hủy / rời kèo (tự trừ điểm uy tín: Tuyển quân -5đ, Tìm đối -15đ — ST-41)
async function leaveMatchPost(req, res) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { id } = req.params;
    const customerId = req.user?.id;

    const [postRows] = await conn.query('SELECT * FROM match_posts WHERE id = ? FOR UPDATE', [id]);
    if (postRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài đăng.' });
    }
    const post = postRows[0];

    const [partRows] = await conn.query(
      "SELECT * FROM match_participants WHERE post_id = ? AND customer_id = ? AND status = 'joined' FOR UPDATE",
      [id, customerId]
    );
    if (partRows.length === 0) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Bạn không nằm trong danh sách đang tham gia bài này.' });
    }

    const penalty = post.post_type === 'need_players' ? -5 : -15;
    await conn.query(
      "UPDATE match_participants SET status = 'cancelled', reputation_delta = ? WHERE id = ?",
      [penalty, partRows[0].id]
    );
    const newRep = await adjustCustomerReputation(customerId, penalty, conn);

    // Mở lại kèo nếu đang ở trạng thái matched
    const [cntRows] = await conn.query(
      "SELECT COUNT(*) AS filled FROM match_participants WHERE post_id = ? AND status IN ('joined', 'completed')",
      [id]
    );
    const filled = Number(cntRows[0]?.filled || 0);
    const nextStatus = (post.status === 'matched' && filled < Number(post.slots_needed || 1)) ? 'open' : post.status;
    if (nextStatus !== post.status) {
      await conn.query('UPDATE match_posts SET status = ? WHERE id = ?', [nextStatus, id]);
    }

    await conn.commit();
    try { broadcastMatchmakingUpdated({ id: Number(id), slots_filled: filled, status: nextStatus }); } catch (_) {}

    if (post.contact_phone) {
      createNotification({
        recipientType: 'customer',
        phoneNumber: post.contact_phone,
        title: `⚠️ Có thành viên rút khỏi kèo #${id}`,
        message: `${partRows[0].participant_name} đã hủy tham gia "${post.title || post.pitch_name}" (còn ${filled}/${post.slots_needed || 1}).`,
        type: 'match_leave',
        referenceId: Number(id)
      });
    }

    return res.status(200).json({
      success: true,
      message: `Bạn đã hủy tham gia kèo. Điểm uy tín bị trừ ${Math.abs(penalty)} điểm (còn ${newRep ?? 100}/100).`,
      data: { reputation_delta: penalty, reputation_score: newRep, slots_filled: filled, status: nextStatus }
    });
  } catch (err) {
    try { await conn.rollback(); } catch (_) {}
    return res.status(500).json({ success: false, message: 'Lỗi khi hủy tham gia: ' + err.message });
  } finally {
    conn.release();
  }
}

// 8. Cập nhật trạng thái cọc tiền (Người tham gia báo 'submitted' | Chủ bài/Admin xác nhận 'confirmed' — ST-41)
async function updateParticipantDeposit(req, res) {
  try {
    const { id, participantId } = req.params;
    const { deposit_status } = req.body || {};
    if (!['submitted', 'confirmed', 'pending'].includes(deposit_status)) {
      return res.status(400).json({ success: false, message: 'Trạng thái cọc không hợp lệ.' });
    }

    const [postRows] = await pool.query('SELECT * FROM match_posts WHERE id = ?', [id]);
    if (postRows.length === 0) return res.status(404).json({ success: false, message: 'Không tìm thấy bài đăng.' });
    const post = postRows[0];

    const [partRows] = await pool.query('SELECT * FROM match_participants WHERE id = ? AND post_id = ?', [participantId, id]);
    if (partRows.length === 0) return res.status(404).json({ success: false, message: 'Không tìm thấy người tham gia.' });
    const part = partRows[0];

    const { isOwner, isStaff } = isPostOwnerOrStaff(post, req.user);
    const isSelf = req.user && Number(req.user.id) === Number(part.customer_id);

    if (deposit_status === 'submitted' && !isSelf && !isOwner && !isStaff) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền báo đã chuyển cọc cho người này.' });
    }
    if ((deposit_status === 'confirmed' || deposit_status === 'pending') && !isOwner && !isStaff) {
      return res.status(403).json({ success: false, message: 'Chỉ chủ bài đăng hoặc quản trị viên mới được xác nhận đã nhận cọc.' });
    }

    await pool.query('UPDATE match_participants SET deposit_status = ? WHERE id = ?', [deposit_status, participantId]);
    try { broadcastMatchmakingUpdated({ id: Number(id), participant_id: Number(participantId), deposit_status }); } catch (_) {}

    if (deposit_status === 'submitted' && post.contact_phone) {
      createNotification({
        recipientType: 'customer',
        phoneNumber: post.contact_phone,
        title: `💰 Đã báo chuyển cọc kèo #${id}`,
        message: `${part.participant_name} (${part.participant_phone}) báo đã chuyển tiền cọc ${Number(post.deposit_amount || 0).toLocaleString('vi-VN')}đ cho "${post.title || post.pitch_name}". Vui lòng kiểm tra và xác nhận.`,
        type: 'match_deposit',
        referenceId: Number(id)
      });
    } else if (deposit_status === 'confirmed' && part.participant_phone) {
      createNotification({
        recipientType: 'customer',
        phoneNumber: part.participant_phone,
        title: `✅ Chủ kèo đã xác nhận cọc #${id}`,
        message: `Chủ kèo "${post.title || post.pitch_name}" đã xác nhận nhận đủ tiền cọc của bạn.`,
        type: 'match_deposit',
        referenceId: Number(id)
      });
    }

    return res.status(200).json({
      success: true,
      message: deposit_status === 'confirmed'
        ? `Đã xác nhận nhận tiền cọc từ ${part.participant_name}!`
        : deposit_status === 'submitted'
          ? 'Đã gửi thông báo chuyển cọc! Chờ chủ bài xác nhận.'
          : 'Đã cập nhật trạng thái cọc.'
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật trạng thái cọc: ' + err.message });
  }
}

// 9. Chủ bài / Admin đánh dấu Hoàn thành (+2 uy tín) hoặc Bùng kèo no_show (-10đ tuyển quân / -25đ tìm đối — ST-41)
async function updateParticipantStatus(req, res) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { id, participantId } = req.params;
    const { status } = req.body || {};
    if (!['completed', 'no_show'].includes(status)) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Trạng thái chỉ hỗ trợ completed hoặc no_show.' });
    }

    const [postRows] = await conn.query('SELECT * FROM match_posts WHERE id = ? FOR UPDATE', [id]);
    if (postRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài đăng.' });
    }
    const post = postRows[0];
    const { isOwner, isStaff } = isPostOwnerOrStaff(post, req.user);
    if (!isOwner && !isStaff) {
      await conn.rollback();
      return res.status(403).json({ success: false, message: 'Chỉ chủ bài đăng hoặc quản trị viên mới được đánh giá người tham gia.' });
    }

    const [partRows] = await conn.query(
      'SELECT * FROM match_participants WHERE id = ? AND post_id = ? FOR UPDATE',
      [participantId, id]
    );
    if (partRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy người tham gia.' });
    }
    const part = partRows[0];
    if (part.status !== 'joined') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Người tham gia này đã được xử lý trước đó.' });
    }

    let delta = 0;
    if (status === 'completed') delta = 2;
    else if (status === 'no_show') delta = post.post_type === 'need_players' ? -10 : -25;

    await conn.query('UPDATE match_participants SET status = ?, reputation_delta = ? WHERE id = ?', [status, delta, participantId]);
    const newRep = await adjustCustomerReputation(part.customer_id, delta, conn);

    await conn.commit();
    try { broadcastMatchmakingUpdated({ id: Number(id), participant_id: Number(participantId), status }); } catch (_) {}

    if (part.participant_phone) {
      createNotification({
        recipientType: 'customer',
        phoneNumber: part.participant_phone,
        title: status === 'completed'
          ? `⭐ Cộng +2 điểm uy tín (Kèo #${id})`
          : `⚠️ Bị trừ ${Math.abs(delta)} điểm uy tín (Kèo #${id})`,
        message: status === 'completed'
          ? `Bạn được xác nhận hoàn thành trận "${post.title || post.pitch_name}". Điểm uy tín hiện tại: ${newRep ?? 100}/100.`
          : `Bạn bị báo bùng kèo "${post.title || post.pitch_name}" (${delta} điểm). Điểm uy tín hiện tại: ${newRep ?? 100}/100.`,
        type: 'reputation_changed',
        referenceId: Number(id)
      });
    }

    return res.status(200).json({
      success: true,
      message: status === 'completed'
        ? `Đã xác nhận ${part.participant_name} hoàn thành trận (+2 điểm uy tín → ${newRep}/100).`
        : `Đã báo ${part.participant_name} bùng kèo (${delta} điểm uy tín → ${newRep}/100).`,
      data: { reputation_delta: delta, reputation_score: newRep }
    });
  } catch (err) {
    try { await conn.rollback(); } catch (_) {}
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật trạng thái người tham gia: ' + err.message });
  } finally {
    conn.release();
  }
}

module.exports = {
  getMatchPosts,
  createMatchPost,
  closeMatchPost,
  deleteMatchPost,
  updateMatchSlots,
  joinMatchPost,
  leaveMatchPost,
  updateParticipantDeposit,
  updateParticipantStatus
};

