const pool = require('../config/db');
const { broadcastMatchmakingCreated, broadcastMatchmakingUpdated } = require('../socket');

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
        c.full_name AS author_name,
        c.avatar_url AS author_avatar,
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
      description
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

    const [insertResult] = await pool.query(
      `INSERT INTO match_posts (
        customer_id, booking_id, pitch_id, pitch_type, post_type, title,
        match_date, start_time, end_time, pitch_name, pitch_address,
        google_maps_url, latitude, longitude,
        price_share_type, skill_level, positions_needed,
        contact_name, contact_phone, zalo_link, facebook_link,
        description, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')`,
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
        description ? description.trim() : null
      ]
    );

    const newPostId = insertResult.insertId;

    // Lấy thông tin bài vừa tạo để trả về và broadcast realtime
    const [createdRows] = await pool.query(
      `SELECT 
        mp.*,
        c.full_name AS author_name,
        c.avatar_url AS author_avatar,
        p.name AS linked_pitch_name,
        p.avatar_url AS pitch_avatar
       FROM match_posts mp
       LEFT JOIN customers c ON mp.customer_id = c.id
       LEFT JOIN pitches p ON mp.pitch_id = p.id
       WHERE mp.id = ?`,
      [newPostId]
    );

    const createdPost = createdRows[0];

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

module.exports = {
  getMatchPosts,
  createMatchPost,
  closeMatchPost,
  deleteMatchPost
};

