const pool = require('../config/db');
const { broadcastBookingCreated, broadcastBookingCancelled, broadcastBookingExtended, broadcastBookingRescheduled, broadcastCheckInSuccess, broadcastNotificationCreated, getHeldSlotsForDate } = require('../socket');
const { createNotification } = require('../services/notificationService');
const { evaluateCustomerMembership } = require('../services/membershipService');
const { getPitchLinksMap, getConflictPitchIds, getConflictPitchIdsFromMaps, getChildPitchIds } = require('../services/pitchLinkService');

// Hàm bổ trợ: Đánh giá tự động thăng hạng / gia hạn / giữ hạng theo tổng chi tiêu (Sân + Dịch vụ) (ST-31)
async function syncCustomerMembershipTier(customerId) {
  if (!customerId) return;
  try {
    await evaluateCustomerMembership(customerId, { emitSocket: true });
  } catch (err) {
    console.warn('⚠️ [MEMBERSHIP] Không thể đồng bộ hạng tự động:', err.message);
  }
}

// Hàm bổ trợ: Chuyển đổi chuỗi "HH:mm" thành số phút trong ngày
function timeToMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

// Hàm bổ trợ: Đọc giờ mở cửa / đóng cửa động từ bảng venue_settings (ST-39 — xuyên suốt, không nghỉ trưa)
async function getOperatingHours(connection = pool) {
  try {
    const [rows] = await connection.query('SELECT open_time, close_time FROM venue_settings ORDER BY id ASC LIMIT 1');
    if (rows.length > 0 && rows[0].open_time && rows[0].close_time) {
      return {
        open_time: String(rows[0].open_time).slice(0, 5),
        close_time: String(rows[0].close_time).slice(0, 5)
      };
    }
  } catch (_) {}
  return { open_time: '05:00', close_time: '23:00' };
}

function getShiftLabelForMinutes(minutes) {
  if (minutes < 12 * 60) return 'Ca Sáng';
  if (minutes < 18 * 60) return 'Ca Trưa & Chiều';
  if (minutes < 22 * 60) return 'Ca Tối (Giờ Vàng)';
  return 'Ca Đêm Muộn';
}

// Hàm bổ trợ: Tính toán giá tiền theo từng block 30 phút dựa vào hệ số ca thực tế (áp dụng weekend_multiplier nếu rơi vào T7 hoặc Chủ Nhật)
async function calculateBookingPrice(pitchId, startTimeStr, endTimeStr, bookingDateStr, connection = pool) {
  const startMin = timeToMinutes(startTimeStr);
  const endMin = timeToMinutes(endTimeStr);

  const [pitchRows] = await connection.query('SELECT price_default FROM pitches WHERE id = ?', [pitchId]);
  if (pitchRows.length === 0) return null;
  const basePricePerHour = Number(pitchRows[0].price_default);
  const pricePer30Min = basePricePerHour / 2;

  // Xác định ngày đặt có phải Thứ 7 (6) hoặc Chủ Nhật (0) không
  let isWeekend = false;
  if (bookingDateStr) {
    const [y, m, d] = bookingDateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const dayOfWeek = dt.getDay();
    isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);
  }

  // Lấy danh sách quy định 4 ca (bao gồm cả price_multiplier và weekend_multiplier)
  const [rules] = await connection.query('SELECT start_time, end_time, price_multiplier, weekend_multiplier FROM time_slot_rules');

  let totalPrice = 0;
  let cur = startMin;

  while (cur < endMin) {
    const curH = String(Math.floor(cur / 60)).padStart(2, '0');
    const curM = String(cur % 60).padStart(2, '0');
    const curTimeFormatted = `${curH}:${curM}:00`;

    // Tìm rule khớp với mốc 30 phút hiện tại
    const matchedRule = rules.find(r => curTimeFormatted >= r.start_time && curTimeFormatted < r.end_time);
    let multiplier = 1.0;
    if (matchedRule) {
      if (isWeekend && matchedRule.weekend_multiplier) {
        multiplier = Number(matchedRule.weekend_multiplier);
      } else {
        multiplier = Number(matchedRule.price_multiplier);
      }
    }

    totalPrice += pricePer30Min * multiplier;
    cur += 30;
  }

  return Math.round(totalPrice);
}

// Kiểm tra 5 Business Rules: BR-BOOKING-01 -> BR-BOOKING-05
async function validateBookingRules({ pitch_id, booking_date, start_time, end_time }, connection = pool) {
  // BR-BOOKING-01: Không cho phép đặt sân trong quá khứ
  const [startH, startM] = start_time.split(':').map(Number);
  const [bYear, bMonth, bDay] = booking_date.split('-').map(Number);
  const bookingDateTime = new Date(bYear, bMonth - 1, bDay, startH, startM, 0);
  const now = new Date();
  if (bookingDateTime < now) {
    return {
      isValid: false,
      status: 400,
      code: 'BR-BOOKING-01',
      message: 'Không cho phép đặt sân trong quá khứ. Vui lòng chọn ngày và giờ trong tương lai.'
    };
  }

  // BR-BOOKING-02: start_time phải nhỏ hơn end_time
  const startMin = timeToMinutes(start_time);
  const endMin = timeToMinutes(end_time);
  if (startMin >= endMin) {
    return {
      isValid: false,
      status: 400,
      code: 'BR-BOOKING-02',
      message: 'Giờ bắt đầu phải nhỏ hơn giờ kết thúc.'
    };
  }

  // BR-BOOKING-05: Thời lượng đặt sân tối thiểu là 60 phút
  if (endMin - startMin < 60) {
    return {
      isValid: false,
      status: 400,
      code: 'BR-BOOKING-05',
      message: 'Thời lượng đặt sân tối thiểu là 60 phút (1 tiếng).'
    };
  }

  // Kiểm tra mốc chẵn theo 30 phút
  if (startMin % 30 !== 0 || endMin % 30 !== 0) {
    return {
      isValid: false,
      status: 400,
      code: 'BR-BOOKING-STEP',
      message: 'Giờ bắt đầu và kết thúc phải là mốc chẵn theo 30 phút.'
    };
  }

  // BR-BOOKING-03: Booking phải nằm trong giờ hoạt động động của sân (open_time -> close_time, không nghỉ trưa — ST-39)
  const { open_time, close_time } = await getOperatingHours(connection);
  const openTime = timeToMinutes(open_time);
  const closeTime = timeToMinutes(close_time);

  if (startMin < openTime || endMin > closeTime) {
    return {
      isValid: false,
      status: 400,
      code: 'BR-BOOKING-03',
      message: `Khung giờ đặt phải nằm trong giờ hoạt động của sân (${open_time} - ${close_time}).`
    };
  }

  // BR-BOOKING-04: Không cho phép booking trùng thời gian với booking đã tồn tại (kể cả Sân Gộp / Sân Con liên kết — ST-32)
  const conflictPitchIds = await getConflictPitchIds(pitch_id, connection);
  const [conflict] = await connection.query(
    `SELECT b.id, b.pitch_id, p.name AS pitch_name
     FROM bookings b
     LEFT JOIN pitches p ON p.id = b.pitch_id
     WHERE b.pitch_id IN (?) 
       AND b.booking_date = ? 
       AND b.status != 'cancelled'
       AND b.start_time < ? 
       AND b.end_time > ? 
     LIMIT 1 FOR UPDATE`,
    [conflictPitchIds, booking_date, end_time, start_time]
  );

  if (conflict.length > 0) {
    const isLinkedConflict = Number(conflict[0].pitch_id) !== Number(pitch_id);
    return {
      isValid: false,
      status: 409,
      code: 'BR-BOOKING-04',
      message: isLinkedConflict
        ? `Khung giờ này bị trùng với sân liên kết "${conflict[0].pitch_name || `#${conflict[0].pitch_id}`}" đã có lịch đặt. Vui lòng chọn khung giờ khác!`
        : 'Khung giờ này vừa có khách hàng khác nhanh tay đặt trước. Vui lòng chọn khung giờ khác!'
    };
  }

  return { isValid: true };
}

// 1. Kiểm tra lịch các sân trong ngày (Lấy cả sân active và maintenance)
async function checkAvailability(req, res) {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp ngày cần kiểm tra (YYYY-MM-DD).'
      });
    }

    const [pitches] = await pool.query('SELECT id, name, type, price_default, status FROM pitches ORDER BY id ASC');

    const [bookings] = await pool.query(
      `SELECT id, pitch_id, start_time, end_time, customer_name, status, payment_status, total_price 
       FROM bookings 
       WHERE booking_date = ? AND status != 'cancelled'`,
      [date]
    );

    const [rules] = await pool.query('SELECT shift_name, start_time, end_time, price_multiplier, weekend_multiplier, note FROM time_slot_rules ORDER BY start_time ASC');
    const operatingHours = await getOperatingHours(pool);

    // Sinh liên tục các mốc 30 phút từ open_time đến close_time (không nghỉ trưa — ST-39)
    const timePoints = [];
    let cur = timeToMinutes(operatingHours.open_time);
    const endLimit = timeToMinutes(operatingHours.close_time);
    while (cur < endLimit) {
      const h = String(Math.floor(cur / 60)).padStart(2, '0');
      const m = String(cur % 60).padStart(2, '0');
      const nextCur = cur + 30;
      const nextH = String(Math.floor(nextCur / 60)).padStart(2, '0');
      const nextM = String(nextCur % 60).padStart(2, '0');

      timePoints.push({
        start_time: `${h}:${m}:00`,
        end_time: `${nextH}:${nextM}:00`,
        label: `${h}:${m} - ${nextH}:${nextM}`,
        shift: getShiftLabelForMinutes(cur)
      });
      cur += 30;
    }

    const [bYear, bMonth, bDay] = date.split('-').map(Number);
    const now = new Date();
    const heldSlotsList = getHeldSlotsForDate(date);
    const { childrenByParent, parentsByChild } = await getPitchLinksMap(pool);
    const pitchById = new Map(pitches.map(p => [Number(p.id), p]));

    const matrix = pitches.map(pitch => {
      const pid = Number(pitch.id);
      const childIds = childrenByParent.get(pid) || [];
      const childNames = childIds.map(cid => pitchById.get(cid)?.name).filter(Boolean);
      const conflictIds = getConflictPitchIdsFromMaps(pid, childrenByParent, parentsByChild);
      const hasChildMaintenance = childIds.some(cid => pitchById.get(cid)?.status === 'maintenance');
      const isPitchMaintenance = pitch.status === 'maintenance' || hasChildMaintenance;

      const pitchSlots = timePoints.map(tp => {
        const occupied = bookings.find(b => {
          return conflictIds.includes(Number(b.pitch_id)) &&
                 b.start_time <= tp.start_time &&
                 b.end_time >= tp.end_time;
        });

        const held = heldSlotsList.find(h => {
          return conflictIds.includes(Number(h.pitch_id)) &&
                 h.start_time < tp.end_time &&
                 h.end_time > tp.start_time;
        });

        const [startH, startM] = tp.start_time.split(':').map(Number);
        const slotDateTime = new Date(bYear, bMonth - 1, bDay, startH, startM, 0);
        const isPast = slotDateTime < now;
        const isLocked = !occupied && !isPast && !isPitchMaintenance && !!held;
        const isAvailable = !isPast && !occupied && !isPitchMaintenance && !isLocked;
        const blockedByPitchName = occupied && Number(occupied.pitch_id) !== pid
          ? (pitchById.get(Number(occupied.pitch_id))?.name || null)
          : null;

        return {
          start_time: tp.start_time,
          end_time: tp.end_time,
          label: tp.label,
          shift: tp.shift,
          is_booked: !!occupied,
          is_locked: isLocked,
          hold_until: isLocked ? held.hold_until : null,
          is_past: isPast,
          is_available: isAvailable,
          booking_id: occupied ? occupied.id : null,
          booking_status: occupied ? occupied.status : null,
          payment_status: occupied ? occupied.payment_status : null,
          total_price: occupied ? occupied.total_price : null,
          customer_name: occupied ? occupied.customer_name : null,
          blocked_by_pitch_name: blockedByPitchName,
          is_maintenance: isPitchMaintenance
        };
      });

      return {
        pitch_id: pitch.id,
        pitch_name: pitch.name,
        pitch_type: pitch.type,
        pitch_status: isPitchMaintenance ? 'maintenance' : pitch.status,
        is_composite: childIds.length > 0,
        linked_pitch_ids: childIds,
        linked_pitch_names: childNames,
        price_default: pitch.price_default,
        slots: pitchSlots
      };
    });

    return res.status(200).json({
      success: true,
      date,
      operating_hours: operatingHours,
      rules,
      held_slots: heldSlotsList,
      data: matrix,
      raw_bookings: bookings
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi kiểm tra lịch sân: ' + error.message
    });
  }
}

// 2. Khách hàng đặt sân trực tuyến (Áp dụng MySQL Transaction + FOR UPDATE chống Race Condition / Double Booking)
async function createOnlineBooking(req, res) {
  let { pitch_id, booking_date, start_time, end_time, customer_name, customer_phone, note, services } = req.body;
  const customerId = req.user ? req.user.id : null;

  // Tự động trích xuất thông tin khách hàng đã đăng nhập nếu client không gửi kèm
  if ((!customer_name || !customer_phone) && req.user) {
    if (req.user.role === 'customer') {
      const [cRows] = await pool.query('SELECT full_name, phone FROM customers WHERE id = ?', [req.user.id]);
      if (cRows.length > 0) {
        customer_name = customer_name || cRows[0].full_name;
        customer_phone = customer_phone || cRows[0].phone;
      }
    } else {
      const [uRows] = await pool.query('SELECT full_name, username FROM users WHERE id = ?', [req.user.id]);
      if (uRows.length > 0) {
        customer_name = customer_name || uRows[0].full_name;
        customer_phone = customer_phone || uRows[0].username;
      }
    }
  }

  if (!pitch_id || !booking_date || !start_time || !end_time || !customer_name || !customer_phone) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp đầy đủ: Sân, Ngày đá, Giờ bắt đầu, Giờ kết thúc, Tên và SĐT.'
    });
  }

  // Khởi tạo Transaction với khóa Pessimistic Locking (FOR UPDATE)
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Khóa đồng thời tất cả sân liên quan (sắp xếp ID tăng dần) để tuần tự hóa & triệt tiêu Deadlock (ST-32)
    const lockIdsOnline = await getConflictPitchIds(pitch_id, conn);
    const childIdsOnline = await getChildPitchIds(pitch_id, conn);
    const [pitchChecks] = await conn.query(
      'SELECT id, name, status FROM pitches WHERE id IN (?) ORDER BY id ASC FOR UPDATE',
      [lockIdsOnline]
    );
    const targetPitch = pitchChecks.find(p => Number(p.id) === Number(pitch_id));
    if (!targetPitch) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Sân bóng không tồn tại.' });
    }
    const maintChildOnline = pitchChecks.find(
      p => childIdsOnline.includes(Number(p.id)) && p.status === 'maintenance'
    );
    if (targetPitch.status === 'maintenance' || maintChildOnline) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: maintChildOnline
          ? `Sân thành phần "${maintChildOnline.name}" đang bảo trì, tạm ngưng nhận lịch cho sân gộp này!`
          : 'Sân này đang trong thời gian bảo trì, không thể nhận lịch đặt!'
      });
    }

    // 2. Kiểm tra toàn bộ 5 quy tắc nghiệp vụ BR-BOOKING-01 -> BR-BOOKING-05 với connection đang giữ lock
    const ruleCheck = await validateBookingRules({ pitch_id, booking_date, start_time, end_time }, conn);
    if (!ruleCheck.isValid) {
      await conn.rollback();
      return res.status(ruleCheck.status).json({
        success: false,
        code: ruleCheck.code,
        message: ruleCheck.message
      });
    }

    const totalPrice = await calculateBookingPrice(pitch_id, start_time, end_time, booking_date, conn);

    // 3. Xử lý danh sách tiện ích dịch vụ đính kèm (Phase 16)
    const validServices = Array.isArray(services)
      ? services
          .map(s => ({
            service_id: Number(s.service_id),
            quantity: Math.floor(Number(s.quantity) || 0)
          }))
          .filter(s => s.service_id > 0 && s.quantity > 0)
      : [];

    let totalServicePrice = 0;
    const servicesToInsert = [];

    if (validServices.length > 0) {
      const serviceIds = validServices.map(s => s.service_id);
      const [serviceRows] = await conn.query(
        'SELECT id, name, price, is_active FROM services WHERE id IN (?)',
        [serviceIds]
      );

      const serviceMap = new Map();
      for (const s of serviceRows) {
        const rawActive = s.is_active;
        const isActive = (Buffer.isBuffer(rawActive) ? rawActive[0] : Number(rawActive)) === 1;
        if (isActive) {
          serviceMap.set(Number(s.id), { ...s, price: Number(s.price) });
        }
      }

      for (const item of validServices) {
        const s = serviceMap.get(item.service_id);
        if (!s) {
          await conn.rollback();
          return res.status(400).json({
            success: false,
            message: `Tiện ích (ID: ${item.service_id}) hiện không tồn tại hoặc đang tạm ngưng mở bán.`
          });
        }
        const itemTotal = s.price * item.quantity;
        totalServicePrice += itemTotal;
        servicesToInsert.push({
          service_id: item.service_id,
          name: s.name,
          quantity: item.quantity,
          unit_price: s.price,
          total_price: itemTotal
        });
      }
    }

    // 3.8 Áp dụng % giảm giá hội viên (ST-22: đọc động từ bảng membership_tiers)
    const originalPitchPrice = Number(totalPrice || 0);
    let discountPercent = 0;
    let discountAmount = 0;
    let finalPitchPrice = originalPitchPrice;

    if (customerId) {
      try {
        const [tierRows] = await conn.query(
          `SELECT COALESCE(mt.discount_percent, 0) AS discount_percent
           FROM customers c
           LEFT JOIN membership_tiers mt ON mt.tier_key = COALESCE(c.membership_tier, 'standard')
           WHERE c.id = ?`,
          [customerId]
        );
        if (tierRows.length > 0) {
          discountPercent = Number(tierRows[0].discount_percent || 0);
          if (discountPercent > 0 && discountPercent <= 100) {
            discountAmount = Math.round((originalPitchPrice * discountPercent) / 100);
            finalPitchPrice = Math.max(0, originalPitchPrice - discountAmount);
          }
        }
      } catch (_) {}
    }

    // 4. Thực thi chèn đơn đặt sân an toàn 100% không bao giờ trùng lặp
    const [result] = await conn.query(
      `INSERT INTO bookings 
       (customer_id, pitch_id, start_time, end_time, booking_date, customer_name, customer_phone, total_price, status, payment_status, note) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'unpaid', ?)`,
      [customerId, pitch_id, start_time, end_time, booking_date, customer_name.trim(), customer_phone.trim(), finalPitchPrice, note || null]
    );

    const bookingId = result.insertId;

    // 5. Lưu danh sách dịch vụ vào bảng booking_services
    for (const item of servicesToInsert) {
      await conn.query(
        'INSERT INTO booking_services (booking_id, service_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [bookingId, item.service_id, item.quantity, item.unit_price]
      );
    }

    await conn.commit();

    const grandTotal = finalPitchPrice + totalServicePrice;

    // Phát broadcast real-time cho kênh ngày tương ứng
    broadcastBookingCreated({
      id: bookingId,
      pitch_id: Number(pitch_id),
      booking_date,
      start_time,
      end_time,
      customer_name: customer_name.trim(),
      status: 'pending',
      original_pitch_price: originalPitchPrice,
      discount_percent: discountPercent,
      discount_amount: discountAmount,
      pitch_price: finalPitchPrice,
      total_service_price: totalServicePrice,
      total_price: grandTotal,
      service_count: servicesToInsert.length
    });

    // Thông báo cho Admin & Staff có đơn đặt sân online mới
    createNotification({
      recipientType: 'admin_staff',
      title: `🆕 Đơn đặt sân mới #${bookingId}`,
      message: `${customer_name.trim()} (${customer_phone.trim()}) vừa đặt sân ngày ${booking_date} (${String(start_time).slice(0, 5)}–${String(end_time).slice(0, 5)}) — Tổng ${grandTotal.toLocaleString('vi-VN')}đ.`,
      type: 'booking_created',
      referenceId: bookingId
    });

    return res.status(201).json({
      success: true,
      message: discountAmount > 0
        ? `Đặt sân thành công! Đã áp dụng ưu đãi hội viên -${discountPercent}% (-${discountAmount.toLocaleString('vi-VN')}đ).`
        : 'Đặt sân thành công! Vui lòng chờ nhân viên trực ban duyệt đơn.',
      data: {
        booking_id: bookingId,
        original_pitch_price: originalPitchPrice,
        discount_percent: discountPercent,
        discount_amount: discountAmount,
        pitch_price: finalPitchPrice,
        total_service_price: totalServicePrice,
        total_price: grandTotal,
        services: servicesToInsert,
        status: 'pending'
      }
    });
  } catch (error) {
    await conn.rollback();
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi tạo đơn đặt sân: ' + error.message
    });
  } finally {
    conn.release();
  }
}

// 3. Nhân viên đặt hộ tại quầy (Áp dụng MySQL Transaction + FOR UPDATE chống trùng với online)
async function createDeskBooking(req, res) {
  const { pitch_id, booking_date, start_time, end_time, customer_name, customer_phone, payment_status, note, services } = req.body;
  const staffId = req.user ? req.user.id : null;

  if (!pitch_id || !booking_date || !start_time || !end_time || !customer_name || !customer_phone) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp đầy đủ thông tin đặt sân.'
    });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Khóa đồng thời các sân liên quan theo thứ tự ID tăng dần (ST-32)
    const lockIdsDesk = await getConflictPitchIds(pitch_id, conn);
    const childIdsDesk = await getChildPitchIds(pitch_id, conn);
    const [pitchChecksDesk] = await conn.query(
      'SELECT id, name, status FROM pitches WHERE id IN (?) ORDER BY id ASC FOR UPDATE',
      [lockIdsDesk]
    );
    const targetPitchDesk = pitchChecksDesk.find(p => Number(p.id) === Number(pitch_id));
    if (!targetPitchDesk) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Sân bóng không tồn tại.' });
    }
    const maintChildDesk = pitchChecksDesk.find(
      p => childIdsDesk.includes(Number(p.id)) && p.status === 'maintenance'
    );
    if (targetPitchDesk.status === 'maintenance' || maintChildDesk) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: maintChildDesk
          ? `Sân thành phần "${maintChildDesk.name}" đang bảo trì, không thể tạo đơn cho sân gộp này!`
          : 'Sân đang bảo trì, không thể tạo đơn đặt tại quầy!'
      });
    }

    // 2. Kiểm tra toàn bộ 5 quy tắc nghiệp vụ BR-BOOKING-01 -> BR-BOOKING-05 với connection đang giữ lock
    const ruleCheckDesk = await validateBookingRules({ pitch_id, booking_date, start_time, end_time }, conn);
    if (!ruleCheckDesk.isValid) {
      await conn.rollback();
      return res.status(ruleCheckDesk.status).json({
        success: false,
        code: ruleCheckDesk.code,
        message: ruleCheckDesk.message
      });
    }

    const totalPrice = await calculateBookingPrice(pitch_id, start_time, end_time, booking_date, conn);

    // Xử lý danh sách tiện ích dịch vụ đính kèm nếu có (Phase 16)
    const validServices = Array.isArray(services)
      ? services
          .map(s => ({
            service_id: Number(s.service_id),
            quantity: Math.floor(Number(s.quantity) || 0)
          }))
          .filter(s => s.service_id > 0 && s.quantity > 0)
      : [];

    let totalServicePrice = 0;
    const servicesToInsert = [];

    if (validServices.length > 0) {
      const serviceIds = validServices.map(s => s.service_id);
      const [serviceRows] = await conn.query(
        'SELECT id, name, price, is_active FROM services WHERE id IN (?)',
        [serviceIds]
      );

      const serviceMap = new Map();
      for (const s of serviceRows) {
        const rawActive = s.is_active;
        const isActive = (Buffer.isBuffer(rawActive) ? rawActive[0] : Number(rawActive)) === 1;
        if (isActive) {
          serviceMap.set(Number(s.id), { ...s, price: Number(s.price) });
        }
      }

      for (const item of validServices) {
        const s = serviceMap.get(item.service_id);
        if (!s) {
          await conn.rollback();
          return res.status(400).json({
            success: false,
            message: `Tiện ích (ID: ${item.service_id}) không tồn tại hoặc tạm ngưng bán.`
          });
        }
        const itemTotal = s.price * item.quantity;
        totalServicePrice += itemTotal;
        servicesToInsert.push({
          service_id: item.service_id,
          name: s.name,
          quantity: item.quantity,
          unit_price: s.price,
          total_price: itemTotal
        });
      }
    }

    // 3. Chèn đơn đặt sân
    const [result] = await conn.query(
      `INSERT INTO bookings 
       (customer_id, pitch_id, start_time, end_time, booking_date, customer_name, customer_phone, total_price, status, payment_status, created_by_user_id, note) 
       VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?, ?)`,
      [pitch_id, start_time, end_time, booking_date, customer_name.trim(), customer_phone.trim(), totalPrice, payment_status || 'unpaid', staffId, note || null]
    );

    const bookingId = result.insertId;

    for (const item of servicesToInsert) {
      await conn.query(
        'INSERT INTO booking_services (booking_id, service_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [bookingId, item.service_id, item.quantity, item.unit_price]
      );
    }

    await conn.commit();

    const grandTotal = totalPrice + totalServicePrice;

    // Phát broadcast real-time cho kênh ngày tương ứng
    broadcastBookingCreated({
      id: bookingId,
      pitch_id: Number(pitch_id),
      booking_date,
      start_time,
      end_time,
      customer_name: customer_name.trim(),
      status: 'confirmed',
      pitch_price: totalPrice,
      total_service_price: totalServicePrice,
      total_price: grandTotal,
      service_count: servicesToInsert.length
    });

    return res.status(201).json({
      success: true,
      message: 'Đặt sân tại quầy thành công!',
      data: {
        booking_id: bookingId,
        pitch_price: totalPrice,
        total_service_price: totalServicePrice,
        total_price: grandTotal,
        services: servicesToInsert,
        status: 'confirmed'
      }
    });
  } catch (error) {
    await conn.rollback();
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi tạo đơn tại quầy: ' + error.message
    });
  } finally {
    conn.release();
  }
}

// 4. Lấy danh sách toàn bộ các đơn đặt sân (Dành cho Admin/Staff)
async function getAllBookings(req, res) {
  try {
    const { date, status } = req.query;
    let query = `
      SELECT 
        b.id,
        b.customer_id,
        b.customer_name,
        b.customer_phone,
        b.pitch_id,
        DATE_FORMAT(b.booking_date, '%Y-%m-%d') AS booking_date,
        b.start_time,
        b.end_time,
        b.total_price AS pitch_price,
        COALESCE((SELECT SUM(bs.quantity * bs.unit_price) FROM booking_services bs WHERE bs.booking_id = b.id), 0) AS total_service_price,
        (b.total_price + COALESCE((SELECT SUM(bs.quantity * bs.unit_price) FROM booking_services bs WHERE bs.booking_id = b.id), 0)) AS total_price,
        COALESCE((SELECT COUNT(*) FROM booking_services bs WHERE bs.booking_id = b.id), 0) AS service_count,
        b.status,
        b.payment_status,
        b.note,
        b.created_at,
        p.name AS pitch_name,
        p.type AS pitch_type
      FROM bookings b
      JOIN pitches p ON b.pitch_id = p.id
      WHERE 1=1
    `;
    const params = [];

    if (date) {
      query += ' AND b.booking_date = ?';
      params.push(date);
    }
    if (status) {
      query += ' AND b.status = ?';
      params.push(status);
    }

    query += ' ORDER BY b.id DESC';

    const [rows] = await pool.query(query, params);

    if (rows.length > 0) {
      const bookingIds = rows.map(r => r.id);
      const [svcRows] = await pool.query(
        `SELECT bs.booking_id, bs.service_id, s.name AS service_name, s.unit, bs.quantity, bs.unit_price,
                (bs.quantity * bs.unit_price) AS total_item_price
         FROM booking_services bs
         JOIN services s ON s.id = bs.service_id
         WHERE bs.booking_id IN (?)`,
        [bookingIds]
      );
      const svcMap = new Map();
      for (const s of svcRows) {
        if (!svcMap.has(s.booking_id)) svcMap.set(s.booking_id, []);
        svcMap.get(s.booking_id).push(s);
      }
      for (const r of rows) {
        r.services = svcMap.get(r.id) || [];
      }
    }

    return res.status(200).json({
      success: true,
      total: rows.length,
      data: rows
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy danh sách đơn đặt: ' + error.message
    });
  }
}

// 5. Cập nhật trạng thái đơn (Dành cho Admin/Staff)
async function updateBookingStatus(req, res) {
  try {
    const bookingId = req.params.id;
    const { status } = req.body;

    if (!['pending', 'confirmed', 'checked_in', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ.' });
    }

    const [existing] = await pool.query(
      'SELECT id, customer_id, customer_phone, customer_name, pitch_id, DATE_FORMAT(booking_date, "%Y-%m-%d") AS booking_date, start_time, end_time FROM bookings WHERE id = ?',
      [bookingId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Đơn đặt sân không tồn tại.' });
    }

    await pool.query('UPDATE bookings SET status = ? WHERE id = ?', [status, bookingId]);

    // Tự động kiểm tra thăng hạng hội viên khi đơn check-in hoặc hoàn thành
    if ((status === 'checked_in' || status === 'completed') && existing[0].customer_id) {
      await syncCustomerMembershipTier(existing[0].customer_id);
    }

    // Thông báo cho khách hàng khi Admin/Staff duyệt, hoàn thành hoặc hủy đơn
    if (existing[0].customer_phone && ['confirmed', 'completed', 'cancelled'].includes(status)) {
      const statusMeta = {
        confirmed: { title: `✅ Đơn #${bookingId} đã được xác nhận`, msg: `Đơn đặt sân ngày ${existing[0].booking_date} (${String(existing[0].start_time).slice(0, 5)}–${String(existing[0].end_time).slice(0, 5)}) của bạn đã được xác nhận.` },
        completed: { title: `🏁 Đơn #${bookingId} đã hoàn thành`, msg: `Cảm ơn bạn đã sử dụng sân bóng Uniland Sport Park ngày ${existing[0].booking_date}!` },
        cancelled: { title: `❌ Đơn #${bookingId} đã bị hủy`, msg: `Đơn đặt sân ngày ${existing[0].booking_date} (${String(existing[0].start_time).slice(0, 5)}–${String(existing[0].end_time).slice(0, 5)}) đã chuyển sang trạng thái đã hủy.` }
      }[status];
      createNotification({
        recipientType: 'customer',
        phoneNumber: existing[0].customer_phone,
        title: statusMeta.title,
        message: statusMeta.msg,
        type: 'booking_status',
        referenceId: Number(bookingId)
      });
    }

    // Phát socket broadcast tương ứng
    if (status === 'cancelled') {
      broadcastBookingCancelled({
        booking_id: Number(bookingId),
        pitch_id: existing[0].pitch_id,
        booking_date: existing[0].booking_date,
        start_time: existing[0].start_time,
        end_time: existing[0].end_time
      });
    } else if (status === 'checked_in') {
      broadcastCheckInSuccess({
        booking_id: Number(bookingId),
        pitch_id: existing[0].pitch_id,
        booking_date: existing[0].booking_date
      });
    }

    return res.status(200).json({
      success: true,
      message: `Đã cập nhật trạng thái đơn #${bookingId} thành ${status}.`
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi cập nhật trạng thái: ' + error.message
    });
  }
}

// 6. Check-in đón khách vào sân (Dành cho Admin/Staff)
async function checkinBooking(req, res) {
  try {
    const bookingId = req.params.id;

    const [rows] = await pool.query(
      'SELECT id, customer_id, status, customer_name, pitch_id, DATE_FORMAT(booking_date, "%Y-%m-%d") AS booking_date FROM bookings WHERE id = ?',
      [bookingId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Mã đơn không tồn tại.' });
    }

    if (rows[0].status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Đơn này đã bị hủy, không thể check-in.' });
    }

    await pool.query('UPDATE bookings SET status = "checked_in" WHERE id = ?', [bookingId]);

    // Tự động kiểm tra thăng hạng hội viên sau khi khách check-in
    if (rows[0].customer_id) {
      await syncCustomerMembershipTier(rows[0].customer_id);
    }

    // Phát broadcast check-in real-time
    broadcastCheckInSuccess({
      booking_id: Number(bookingId),
      pitch_id: rows[0].pitch_id,
      booking_date: rows[0].booking_date
    });

    return res.status(200).json({
      success: true,
      message: `Khách hàng ${rows[0].customer_name} (Đơn #${bookingId}) đã check-in vào sân!`
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi check-in: ' + error.message
    });
  }
}

// 7. Cập nhật trạng thái thanh toán (Dành cho Admin/Staff)
async function updatePaymentStatus(req, res) {
  try {
    const bookingId = req.params.id;
    const { payment_status } = req.body;

    if (!['unpaid', 'deposited', 'paid'].includes(payment_status)) {
      return res.status(400).json({ success: false, message: 'Trạng thái thanh toán không hợp lệ.' });
    }

    await pool.query('UPDATE bookings SET payment_status = ? WHERE id = ?', [payment_status, bookingId]);

    const [bRows] = await pool.query('SELECT customer_id, customer_phone, total_price FROM bookings WHERE id = ? LIMIT 1', [bookingId]);
    if (payment_status === 'paid' && bRows.length > 0 && bRows[0].customer_id) {
      await syncCustomerMembershipTier(bRows[0].customer_id);
    }
    if (bRows.length > 0 && bRows[0].customer_phone && ['paid', 'deposited'].includes(payment_status)) {
      createNotification({
        recipientType: 'customer',
        phoneNumber: bRows[0].customer_phone,
        title: payment_status === 'paid'
          ? `💳 Đã xác nhận thanh toán đơn #${bookingId}`
          : `💰 Đã xác nhận tiền cọc đơn #${bookingId}`,
        message: payment_status === 'paid'
          ? `Đơn đặt sân #${bookingId} (${Number(bRows[0].total_price || 0).toLocaleString('vi-VN')}đ) đã được xác nhận thanh toán đầy đủ.`
          : `Đơn đặt sân #${bookingId} đã được xác nhận đặt cọc thành công.`,
        type: 'payment_confirmed',
        referenceId: Number(bookingId)
      });
    }

    return res.status(200).json({
      success: true,
      message: `Cập nhật thanh toán đơn #${bookingId} thành: ${payment_status}.`
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi cập nhật thanh toán: ' + error.message
    });
  }
}

// 8. Khách hàng xem lịch sử đặt sân của chính mình
async function getMyBookings(req, res) {
  try {
    const customerId = req.user.id;

    const [rows] = await pool.query(
      `SELECT 
        b.id,
        b.pitch_id,
        b.customer_name,
        b.customer_phone,
        DATE_FORMAT(b.booking_date, '%Y-%m-%d') AS booking_date,
        b.start_time,
        b.end_time,
        b.total_price AS pitch_price,
        COALESCE((SELECT SUM(bs.quantity * bs.unit_price) FROM booking_services bs WHERE bs.booking_id = b.id), 0) AS total_service_price,
        (b.total_price + COALESCE((SELECT SUM(bs.quantity * bs.unit_price) FROM booking_services bs WHERE bs.booking_id = b.id), 0)) AS total_price,
        COALESCE((SELECT COUNT(*) FROM booking_services bs WHERE bs.booking_id = b.id), 0) AS service_count,
        b.status,
        b.payment_status,
        b.note,
        b.created_at,
        p.name AS pitch_name,
        p.type AS pitch_type,
        p.avatar_url AS pitch_avatar
      FROM bookings b
      JOIN pitches p ON b.pitch_id = p.id
      WHERE b.customer_id = ?
      ORDER BY b.id DESC`,
      [customerId]
    );

    if (rows.length > 0) {
      const bookingIds = rows.map(r => r.id);
      const [svcRows] = await pool.query(
        `SELECT bs.booking_id, bs.service_id, s.name AS service_name, s.unit, bs.quantity, bs.unit_price,
                (bs.quantity * bs.unit_price) AS total_item_price
         FROM booking_services bs
         JOIN services s ON s.id = bs.service_id
         WHERE bs.booking_id IN (?)`,
        [bookingIds]
      );
      const svcMap = new Map();
      for (const s of svcRows) {
        if (!svcMap.has(s.booking_id)) svcMap.set(s.booking_id, []);
        svcMap.get(s.booking_id).push(s);
      }
      for (const r of rows) {
        r.services = svcMap.get(r.id) || [];
      }
    }

    return res.status(200).json({
      success: true,
      total: rows.length,
      data: rows
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy lịch sử đặt sân: ' + error.message
    });
  }
}

// 9. Xem chi tiết 1 đơn đặt sân kèm các món nước/tiện ích đi kèm
async function getBookingDetail(req, res) {
  try {
    const bookingId = req.params.id;

    const [bookingRows] = await pool.query(
      `SELECT 
        b.id,
        b.customer_id,
        b.customer_name,
        b.customer_phone,
        b.pitch_id,
        DATE_FORMAT(b.booking_date, '%Y-%m-%d') AS booking_date,
        b.start_time,
        b.end_time,
        b.total_price,
        b.status,
        b.payment_status,
        b.note,
        b.created_at,
        p.name AS pitch_name,
        p.type AS pitch_type,
        p.price_default AS pitch_price,
        p.avatar_url AS pitch_avatar
      FROM bookings b
      JOIN pitches p ON b.pitch_id = p.id
      WHERE b.id = ?`,
      [bookingId]
    );

    if (bookingRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn đặt sân này.'
      });
    }

    const booking = bookingRows[0];

    // Lấy danh sách nước uống / dịch vụ đi kèm đơn này
    const [serviceRows] = await pool.query(
      `SELECT 
        bs.id,
        bs.service_id,
        s.name AS service_name,
        s.unit,
        bs.quantity,
        bs.unit_price,
        (bs.quantity * bs.unit_price) AS total_item_price
      FROM booking_services bs
      JOIN services s ON bs.service_id = s.id
      WHERE bs.booking_id = ?`,
      [bookingId]
    );

    const totalServiceAmount = serviceRows.reduce((sum, item) => sum + Number(item.total_item_price), 0);
    const finalAmount = Number(booking.total_price) + totalServiceAmount;

    return res.status(200).json({
      success: true,
      data: {
        ...booking,
        pitch_price: Number(booking.total_price || 0),
        services: serviceRows,
        total_service_amount: totalServiceAmount,
        final_total_amount: finalAmount
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy chi tiết đơn đặt sân: ' + error.message
    });
  }
}

// 10. Khách hàng hủy đơn đặt sân của mình
async function cancelMyBooking(req, res) {
  try {
    const bookingId = req.params.id;
    const customerId = req.user.id;

    const [rows] = await pool.query(
      'SELECT id, customer_id, pitch_id, DATE_FORMAT(booking_date, "%Y-%m-%d") AS booking_date, start_time, end_time, status FROM bookings WHERE id = ?',
      [bookingId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Đơn đặt sân không tồn tại.'
      });
    }

    const booking = rows[0];

    // Kiểm tra quyền sở hữu đơn
    if (booking.customer_id !== customerId) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền hủy đơn đặt sân của người khác.'
      });
    }

    // Kiểm tra trạng thái
    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Đơn đặt sân này đã được hủy trước đó.'
      });
    }

    if (['checked_in', 'completed'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: 'Ca đá đã check-in hoặc đã kết thúc, không thể hủy đơn!'
      });
    }

    // Cập nhật trạng thái thành 'cancelled'
    await pool.query('UPDATE bookings SET status = "cancelled" WHERE id = ?', [bookingId]);

    // Phát broadcast hủy đơn để nhả slot ngay lập tức trên UI các client
    broadcastBookingCancelled({
      booking_id: Number(bookingId),
      pitch_id: booking.pitch_id,
      booking_date: booking.booking_date,
      start_time: booking.start_time,
      end_time: booking.end_time
    });

    createNotification({
      recipientType: 'admin_staff',
      title: `❌ Khách hủy đơn #${bookingId}`,
      message: `${booking.customer_name || 'Khách hàng'} (${booking.customer_phone || ''}) đã hủy đơn ngày ${booking.booking_date} (${String(booking.start_time).slice(0, 5)}–${String(booking.end_time).slice(0, 5)}).`,
      type: 'booking_cancelled',
      referenceId: Number(bookingId)
    });

    return res.status(200).json({
      success: true,
      message: `Đã hủy đơn đặt sân #${bookingId} thành công.`
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi hủy đơn đặt sân: ' + error.message
    });
  }
}

// 10. Gia hạn trận đấu (Extend Match / Đá thêm giờ: 30p hoặc 60p)
async function extendBooking(req, res) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const bookingId = Number(req.params.id);
    const additionalMinutes = Number(req.body.additional_minutes || 30);

    if (isNaN(additionalMinutes) || additionalMinutes < 15 || additionalMinutes > 360 || additionalMinutes % 15 !== 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Thời gian gia hạn không hợp lệ (tối thiểu 15 phút, tối đa 360 phút và là bội số của 15 phút).'
      });
    }

    // 1. Khóa và lấy thông tin đơn đặt sân hiện tại
    const [rows] = await connection.query(
      'SELECT * FROM bookings WHERE id = ? FOR UPDATE',
      [bookingId]
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn đặt sân cần gia hạn.'
      });
    }

    const booking = rows[0];

    // Kiểm tra quyền: Khách hàng chỉ được gia hạn đơn của chính mình
    if (req.user.role === 'customer' && booking.customer_id !== req.user.id) {
      await connection.rollback();
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền gia hạn đơn đặt sân của người khác.'
      });
    }

    // Chỉ cho phép gia hạn các đơn đã duyệt (confirmed) hoặc đang đá (checked_in)
    if (!['confirmed', 'checked_in'].includes(booking.status)) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Đơn đặt sân đang ở trạng thái "${booking.status}", không thể gia hạn!`
      });
    }

    // Format ngày đặt sân YYYY-MM-DD
    const rawDate = booking.booking_date;
    let bookingDateStr;
    if (rawDate instanceof Date) {
      const y = rawDate.getFullYear();
      const m = String(rawDate.getMonth() + 1).padStart(2, '0');
      const d = String(rawDate.getDate()).padStart(2, '0');
      bookingDateStr = `${y}-${m}-${d}`;
    } else {
      bookingDateStr = String(rawDate).slice(0, 10);
    }

    // Tính mốc giờ mới
    const oldEndStr = String(booking.end_time).slice(0, 5);
    const oldEndMin = timeToMinutes(oldEndStr);
    const newEndMin = oldEndMin + additionalMinutes;

    const { open_time: extOpen, close_time: extClose } = await getOperatingHours(connection);
    const closeLimitMin = timeToMinutes(extClose);
    if (newEndMin > closeLimitMin) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Không thể gia hạn vượt quá giờ đóng cửa của sân (${extClose})!`
      });
    }

    const newEndH = String(Math.floor(newEndMin / 60)).padStart(2, '0');
    const newEndM = String(newEndMin % 60).padStart(2, '0');
    const newEndTimeFormatted = `${newEndH}:${newEndM}:00`;
    const oldEndTimeFormatted = String(booking.end_time).length === 5 ? `${booking.end_time}:00` : String(booking.end_time);

    // 2. Kiểm tra xung đột trên cùng sân & các sân gộp/sân con liên kết trong khoảng [oldEndTime, newEndTime] (ST-32)
    const extendConflictIds = await getConflictPitchIds(booking.pitch_id, connection);
    const [conflictBookings] = await connection.query(
      `SELECT id, start_time, end_time, customer_name, customer_phone FROM bookings
       WHERE pitch_id IN (?) AND booking_date = ? AND id != ?
         AND status IN ('confirmed', 'checked_in', 'pending')
         AND start_time < ? AND end_time > ?
       FOR UPDATE`,
      [extendConflictIds, bookingDateStr, booking.id, newEndTimeFormatted, oldEndTimeFormatted]
    );

    // Kiểm tra trong In-Memory Hold Slots
    const heldSlotsList = getHeldSlotsForDate ? getHeldSlotsForDate(bookingDateStr) : [];
    const isHeldByOther = heldSlotsList.some(h =>
      extendConflictIds.includes(Number(h.pitch_id)) &&
      h.date === bookingDateStr &&
      h.start_time < newEndTimeFormatted &&
      h.end_time > oldEndTimeFormatted
    );

    // NẾU BỊ TRÙNG: Tìm danh sách các sân khác đang trống cùng khung giờ để gợi ý đổi sân
    if (conflictBookings.length > 0 || isHeldByOther) {
      const [availablePitches] = await connection.query(
        `SELECT id, pitch_name, pitch_type, price_default FROM pitches
         WHERE status = 'active' AND id != ?
           AND id NOT IN (
             SELECT DISTINCT pitch_id FROM bookings
             WHERE booking_date = ? AND status IN ('confirmed', 'checked_in', 'pending')
               AND start_time < ? AND end_time > ?
           )`,
        [booking.pitch_id, bookingDateStr, newEndTimeFormatted, oldEndTimeFormatted]
      );

      await connection.rollback();
      return res.status(409).json({
        success: false,
        conflict: true,
        message: `Sân này trong khung giờ kế tiếp (${oldEndStr} - ${newEndH}:${newEndM}) đã có khách đặt trước!`,
        suggested_pitches: availablePitches
      });
    }

    // 3. NẾU TRỐNG: Tính tiền phát sinh thêm cho khoảng gia hạn
    const additionalPrice = await calculateBookingPrice(
      booking.pitch_id,
      oldEndTimeFormatted,
      newEndTimeFormatted,
      bookingDateStr,
      connection
    );

    const newTotalPrice = Number(booking.total_price) + (additionalPrice || 0);
    const extendNote = ` | [Gia hạn +${additionalMinutes}p: ${oldEndStr}->${newEndH}:${newEndM}]`;

    // Cập nhật CSDL
    await connection.query(
      `UPDATE bookings SET
        end_time = ?,
        total_price = ?,
        note = CONCAT(IFNULL(note, ''), ?)
       WHERE id = ?`,
      [newEndTimeFormatted, newTotalPrice, extendNote, booking.id]
    );

    await connection.commit();

    // 4. Phát sóng Socket.io thời gian thực
    broadcastBookingExtended({
      booking_id: booking.id,
      pitch_id: booking.pitch_id,
      date: bookingDateStr,
      old_end_time: oldEndTimeFormatted,
      new_end_time: newEndTimeFormatted,
      total_price: newTotalPrice
    });

    createNotification({
      recipientType: 'admin_staff',
      title: `⏱️ Gia hạn đơn #${booking.id}`,
      message: `Đơn #${booking.id} (${booking.customer_name || 'Khách'}) đã gia hạn thêm ${additionalMinutes} phút đến ${newEndH}:${newEndM}.`,
      type: 'booking_extended',
      referenceId: booking.id
    });

    return res.status(200).json({
      success: true,
      message: `Gia hạn trận đấu thành công thêm ${additionalMinutes} phút! Giờ kết thúc mới: ${newEndH}:${newEndM}`,
      data: {
        booking_id: booking.id,
        pitch_id: booking.pitch_id,
        booking_date: bookingDateStr,
        start_time: booking.start_time,
        old_end_time: oldEndTimeFormatted,
        new_end_time: newEndTimeFormatted,
        additional_minutes: additionalMinutes,
        additional_price: additionalPrice,
        total_price: newTotalPrice
      }
    });

  } catch (err) {
    await connection.rollback();
    return res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ khi gia hạn trận đấu: ' + err.message
    });
  } finally {
    connection.release();
  }
}

// 12. Admin / Staff chuyển đổi giờ/sân đã đặt kèm ưu đãi đền bù & thông báo khách hàng (ST-34)
async function rescheduleBooking(req, res) {
  const { id } = req.params;
  const {
    pitch_id,
    booking_date,
    start_time,
    end_time,
    discount_percent = 0,
    discount_amount = 0,
    promo_note = '',
    reason = ''
  } = req.body || {};

  if (!pitch_id || !booking_date || !start_time || !end_time) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng chọn đầy đủ Sân mới, Ngày mới, Giờ bắt đầu và Giờ kết thúc.'
    });
  }

  const normStart = String(start_time).slice(0, 5);
  const normEnd = String(end_time).slice(0, 5);
  const normStartSql = `${normStart}:00`;
  const normEndSql = `${normEnd}:00`;
  const newPitchId = Number(pitch_id);

  // Kiểm tra quy tắc thời gian cơ bản (BR-BOOKING-01, 02, 03, 05)
  const [startH, startM] = normStart.split(':').map(Number);
  const [bYear, bMonth, bDay] = String(booking_date).split('-').map(Number);
  const bookingDateTime = new Date(bYear, bMonth - 1, bDay, startH, startM, 0);
  if (Number.isNaN(bookingDateTime.getTime())) {
    return res.status(400).json({ success: false, message: 'Định dạng ngày hoặc giờ mới không hợp lệ.' });
  }
  if (bookingDateTime < new Date()) {
    return res.status(400).json({
      success: false,
      message: 'Không thể chuyển lịch sang thời điểm trong quá khứ.'
    });
  }

  const startMin = timeToMinutes(normStart);
  const endMin = timeToMinutes(normEnd);
  if (startMin >= endMin) {
    return res.status(400).json({ success: false, message: 'Giờ bắt đầu phải nhỏ hơn giờ kết thúc.' });
  }
  if (endMin - startMin < 60) {
    return res.status(400).json({ success: false, message: 'Thời lượng đặt sân tối thiểu là 60 phút.' });
  }
  if (startMin % 30 !== 0 || endMin % 30 !== 0) {
    return res.status(400).json({ success: false, message: 'Giờ bắt đầu và kết thúc phải là mốc chẵn 30 phút.' });
  }

  const { open_time: reschOpen, close_time: reschClose } = await getOperatingHours(pool);
  const openTime = timeToMinutes(reschOpen);
  const closeTime = timeToMinutes(reschClose);
  if (startMin < openTime || endMin > closeTime) {
    return res.status(400).json({
      success: false,
      message: `Khung giờ mới phải nằm trong giờ hoạt động của sân (${reschOpen} - ${reschClose}).`
    });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Khóa đơn hiện tại & kiểm tra trạng thái hợp lệ (chỉ cho phép pending / confirmed)
    const [bookingRows] = await conn.query(
      `SELECT b.*, p.name AS pitch_name
       FROM bookings b
       LEFT JOIN pitches p ON p.id = b.pitch_id
       WHERE b.id = ? FOR UPDATE`,
      [id]
    );
    if (bookingRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn đặt sân.' });
    }

    const booking = bookingRows[0];
    if (!['pending', 'confirmed'].includes(booking.status)) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Chỉ có thể chuyển lịch cho đơn đang Chờ duyệt hoặc Đã xác nhận (trạng thái hiện tại: ${booking.status}).`
      });
    }

    // Chuẩn hóa ngày cũ
    let oldDateStr = '';
    if (booking.booking_date instanceof Date) {
      const y = booking.booking_date.getFullYear();
      const m = String(booking.booking_date.getMonth() + 1).padStart(2, '0');
      const d = String(booking.booking_date.getDate()).padStart(2, '0');
      oldDateStr = `${y}-${m}-${d}`;
    } else {
      oldDateStr = String(booking.booking_date).slice(0, 10);
    }
    const oldStartShort = String(booking.start_time).slice(0, 5);
    const oldEndShort = String(booking.end_time).slice(0, 5);
    const oldPitchId = Number(booking.pitch_id);
    const oldPitchName = booking.pitch_name || `Sân #${oldPitchId}`;

    // 2. Kiểm tra sân mới hoạt động & không có sân con bảo trì (ST-32)
    const [newPitchRows] = await conn.query('SELECT id, name, status, price_default FROM pitches WHERE id = ?', [newPitchId]);
    if (newPitchRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy sân mới được chọn.' });
    }
    const newPitch = newPitchRows[0];
    if (newPitch.status === 'maintenance') {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Sân "${newPitch.name}" hiện đang bảo trì, không thể chuyển lịch sang sân này.`
      });
    }
    const childIds = await getChildPitchIds(newPitchId, conn);
    if (childIds.length > 0) {
      const [maintChildren] = await conn.query(
        `SELECT name FROM pitches WHERE id IN (?) AND status = 'maintenance' LIMIT 1`,
        [childIds]
      );
      if (maintChildren.length > 0) {
        await conn.rollback();
        return res.status(400).json({
          success: false,
          message: `Sân gộp "${newPitch.name}" không khả dụng vì sân thành phần "${maintChildren[0].name}" đang bảo trì.`
        });
      }
    }

    // Kiểm tra xem có thực sự đổi lịch hay ưu đãi không
    const isSameSlot = (oldPitchId === newPitchId && oldDateStr === booking_date && oldStartShort === normStart && oldEndShort === normEnd);
    const parsedPct = Math.min(100, Math.max(0, Number(discount_percent) || 0));
    const parsedAmt = Math.max(0, Math.round(Number(discount_amount) || 0));
    if (isSameSlot && parsedPct === 0 && parsedAmt === 0 && !String(promo_note || '').trim()) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: 'Khung giờ mới đang trùng hoàn toàn với lịch hiện tại của đơn.'
      });
    }

    // 3. Khóa bi quan FOR UPDATE trên toàn bộ conflictPitchIds (Sân Gộp / Sân Con), loại trừ chính đơn này (b.id != id)
    const newConflictIds = await getConflictPitchIds(newPitchId, conn);
    const [conflict] = await conn.query(
      `SELECT b.id, b.pitch_id, p.name AS pitch_name
       FROM bookings b
       LEFT JOIN pitches p ON p.id = b.pitch_id
       WHERE b.pitch_id IN (?)
         AND b.booking_date = ?
         AND b.status != 'cancelled'
         AND b.id != ?
         AND b.start_time < ?
         AND b.end_time > ?
       LIMIT 1 FOR UPDATE`,
      [newConflictIds, booking_date, booking.id, normEndSql, normStartSql]
    );
    if (conflict.length > 0) {
      await conn.rollback();
      const isLinked = Number(conflict[0].pitch_id) !== newPitchId;
      return res.status(409).json({
        success: false,
        message: isLinked
          ? `Khung giờ mới bị trùng với sân liên kết "${conflict[0].pitch_name || `#${conflict[0].pitch_id}`}" (Đơn #${conflict[0].id}).`
          : `Khung giờ mới đã có đơn khác đặt trước (Đơn #${conflict[0].id}). Vui lòng chọn khung giờ trống khác!`
      });
    }

    // 4. Tính lại giá sân theo bảng giá khung giờ mới -> trừ % hội viên (nếu có) -> trừ ưu đãi đền bù
    const baseNewPrice = await calculateBookingPrice(newPitchId, normStart, normEnd, booking_date, conn);
    if (baseNewPrice === null) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Không thể tính giá cho khung giờ mới.' });
    }

    let memberDiscountPercent = 0;
    let memberDiscountAmount = 0;
    let priceAfterMember = Number(baseNewPrice);

    if (booking.customer_id) {
      try {
        const [tierRows] = await conn.query(
          `SELECT COALESCE(mt.discount_percent, 0) AS discount_percent
           FROM customers c
           LEFT JOIN membership_tiers mt ON mt.tier_key = COALESCE(c.membership_tier, 'standard')
           WHERE c.id = ?`,
          [booking.customer_id]
        );
        if (tierRows.length > 0) {
          memberDiscountPercent = Number(tierRows[0].discount_percent || 0);
          if (memberDiscountPercent > 0 && memberDiscountPercent <= 100) {
            memberDiscountAmount = Math.round((priceAfterMember * memberDiscountPercent) / 100);
            priceAfterMember = Math.max(0, priceAfterMember - memberDiscountAmount);
          }
        }
      } catch (_) {}
    }

    let promoDiscountAmount = 0;
    let promoSummaryParts = [];
    if (parsedPct > 0) {
      promoDiscountAmount = Math.round((priceAfterMember * parsedPct) / 100);
      promoSummaryParts.push(`Giảm đền bù ${parsedPct}% (-${promoDiscountAmount.toLocaleString('vi-VN')}đ)`);
    } else if (parsedAmt > 0) {
      promoDiscountAmount = Math.min(priceAfterMember, parsedAmt);
      promoSummaryParts.push(`Giảm đền bù -${promoDiscountAmount.toLocaleString('vi-VN')}đ`);
    }

    const cleanPromoNote = String(promo_note || '').trim();
    if (cleanPromoNote) {
      promoSummaryParts.push(cleanPromoNote);
    }

    const finalPitchPrice = Math.max(0, priceAfterMember - promoDiscountAmount);
    const oldPrice = Number(booking.total_price || 0);
    const priceDiff = finalPitchPrice - oldPrice;

    // 5. Xử lý trạng thái thanh toán (payment_status) khi có chênh lệch giá
    let newPaymentStatus = booking.payment_status;
    let paymentAdjustmentText = '';
    if (booking.payment_status === 'paid') {
      if (priceDiff < 0) {
        paymentAdjustmentText = `Hoàn lại / trừ tại quầy ${Math.abs(priceDiff).toLocaleString('vi-VN')}đ`;
      } else if (priceDiff > 0) {
        newPaymentStatus = 'deposited';
        paymentAdjustmentText = `Đã thanh toán ${oldPrice.toLocaleString('vi-VN')}đ, phụ thu chênh lệch ${priceDiff.toLocaleString('vi-VN')}đ tại quầy`;
      }
    }

    // 6. Nối lịch sử đổi lịch vào bookings.note (không ghi đè ghi chú cũ của khách)
    const now = new Date();
    const stamp = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const cleanReason = String(reason || '').trim();
    const promoLabel = promoSummaryParts.length > 0 ? promoSummaryParts.join(' • ') : 'Không';
    const noteLine = `[ĐỔI LỊCH ${stamp}] ${oldPitchName} ${oldDateStr} ${oldStartShort}-${oldEndShort} → ${newPitch.name} ${booking_date} ${normStart}-${normEnd} | Giá sân: ${oldPrice.toLocaleString('vi-VN')}đ → ${finalPitchPrice.toLocaleString('vi-VN')}đ | Ưu đãi: ${promoLabel}${paymentAdjustmentText ? ` | Thanh toán: ${paymentAdjustmentText}` : ''}${cleanReason ? ` | Lý do: ${cleanReason}` : ''}`;
    const updatedNote = booking.note ? `${booking.note}\n${noteLine}` : noteLine;

    await conn.query(
      `UPDATE bookings
       SET pitch_id = ?, booking_date = ?, start_time = ?, end_time = ?, total_price = ?, payment_status = ?, note = ?
       WHERE id = ?`,
      [newPitchId, booking_date, normStartSql, normEndSql, finalPitchPrice, newPaymentStatus, updatedNote, booking.id]
    );

    // 7. Lưu thông báo chi tiết vào bảng notifications cho khách hàng
    const notifTitle = `🔄 Đơn #${booking.id} đã được chuyển lịch sang ${newPitch.name}`;
    const notifLines = [
      `Lịch cũ: ${oldPitchName} • ${oldDateStr} (${oldStartShort} - ${oldEndShort})`,
      `Lịch mới: ${newPitch.name} • ${booking_date} (${normStart} - ${normEnd})`,
      `Giá sân mới: ${finalPitchPrice.toLocaleString('vi-VN')}đ${oldPrice !== finalPitchPrice ? ` (trước đó: ${oldPrice.toLocaleString('vi-VN')}đ)` : ''}`
    ];
    if (promoSummaryParts.length > 0) {
      notifLines.push(`🎁 Ưu đãi đền bù: ${promoSummaryParts.join(' • ')}`);
    }
    if (paymentAdjustmentText) {
      notifLines.push(`💳 Thanh toán: ${paymentAdjustmentText}`);
    }
    if (cleanReason) {
      notifLines.push(`💬 Lời nhắn từ Uniland Sport Park: ${cleanReason}`);
    }
    const notifMessage = notifLines.join('\n');

    let notificationId = null;
    if (booking.customer_phone) {
      const [notifRes] = await conn.query(
        `INSERT INTO notifications (recipient_type, phone_number, title, message, type, reference_id, is_read)
         VALUES ('customer', ?, ?, ?, 'booking_rescheduled', ?, 0)`,
        [booking.customer_phone, notifTitle, notifMessage, booking.id]
      );
      notificationId = notifRes.insertId;
    }

    const oldConflictIds = await getConflictPitchIds(oldPitchId, conn);

    await conn.commit();

    if (notificationId && booking.customer_phone) {
      broadcastNotificationCreated({
        id: notificationId,
        recipient_type: 'customer',
        phone_number: booking.customer_phone,
        title: notifTitle,
        message: notifMessage,
        type: 'booking_rescheduled',
        reference_id: booking.id,
        is_read: 0,
        created_at: new Date().toISOString()
      });
    }

    // 8. Đồng bộ hạng hội viên nếu đơn có thanh toán & gắn tài khoản khách
    if (booking.customer_id && (booking.payment_status === 'paid' || newPaymentStatus === 'paid')) {
      syncCustomerMembershipTier(booking.customer_id);
    }

    // 9. Phát 3 sự kiện Socket.io thời gian thực: nhả slot cũ, khóa slot mới, gửi thông báo cho khách
    broadcastBookingCancelled({
      booking_id: booking.id,
      pitch_id: oldPitchId,
      affected_pitch_ids: oldConflictIds,
      date: oldDateStr,
      start_time: oldStartShort,
      end_time: oldEndShort
    });

    broadcastBookingCreated({
      booking_id: booking.id,
      pitch_id: newPitchId,
      affected_pitch_ids: newConflictIds,
      date: booking_date,
      start_time: normStart,
      end_time: normEnd,
      customer_name: booking.customer_name,
      status: booking.status
    });

    const reschedulePayload = {
      notification_id: notificationId,
      booking_id: booking.id,
      customer_id: booking.customer_id || null,
      customer_phone: booking.customer_phone,
      customer_name: booking.customer_name,
      old_pitch_id: oldPitchId,
      old_pitch_name: oldPitchName,
      old_date: oldDateStr,
      old_start_time: oldStartShort,
      old_end_time: oldEndShort,
      new_pitch_id: newPitchId,
      new_pitch_name: newPitch.name,
      new_date: booking_date,
      new_start_time: normStart,
      new_end_time: normEnd,
      old_price: oldPrice,
      base_new_price: Number(baseNewPrice),
      member_discount_percent: memberDiscountPercent,
      member_discount_amount: memberDiscountAmount,
      promo_discount_percent: parsedPct,
      promo_discount_amount: promoDiscountAmount,
      final_pitch_price: finalPitchPrice,
      price_diff: priceDiff,
      payment_status: newPaymentStatus,
      payment_adjustment_text: paymentAdjustmentText,
      promo_note: cleanPromoNote,
      reason: cleanReason,
      title: notifTitle,
      message: notifMessage
    };

    broadcastBookingRescheduled(reschedulePayload);

    return res.status(200).json({
      success: true,
      message: `Đã chuyển lịch đơn #${booking.id} sang ${newPitch.name} (${booking_date} ${normStart}-${normEnd}) và gửi thông báo tới khách hàng!`,
      data: reschedulePayload
    });
  } catch (err) {
    try { await conn.rollback(); } catch (_) {}
    return res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ khi chuyển lịch đặt sân: ' + err.message
    });
  } finally {
    conn.release();
  }
}

// 13. Khách hàng lấy danh sách thông báo chưa đọc (đổi lịch, ưu đãi...) (ST-34)
async function getMyNotifications(req, res) {
  try {
    let phone = req.user?.phone_number || null;
    if (!phone && req.user?.id) {
      const [custRows] = await pool.query('SELECT phone_number FROM customers WHERE id = ? LIMIT 1', [req.user.id]);
      if (custRows.length > 0) phone = custRows[0].phone_number;
    }

    if (!phone) {
      return res.status(200).json({ success: true, unread_count: 0, data: [] });
    }

    const [rows] = await pool.query(
      `SELECT id, title, message, type, reference_id, is_read, created_at
       FROM notifications
       WHERE recipient_type = 'customer' AND phone_number = ? AND is_read = 0
       ORDER BY created_at DESC
       LIMIT 20`,
      [phone]
    );

    return res.status(200).json({
      success: true,
      unread_count: rows.length,
      data: rows
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi tải thông báo khách hàng: ' + err.message
    });
  }
}

// 14. Khách hàng đánh dấu đã đọc thông báo (tất cả hoặc 1 thông báo cụ thể) (ST-34)
async function markMyNotificationsRead(req, res) {
  try {
    let phone = req.user?.phone_number || null;
    if (!phone && req.user?.id) {
      const [custRows] = await pool.query('SELECT phone_number FROM customers WHERE id = ? LIMIT 1', [req.user.id]);
      if (custRows.length > 0) phone = custRows[0].phone_number;
    }

    if (!phone) {
      return res.status(200).json({ success: true, message: 'Đã cập nhật trạng thái thông báo.' });
    }

    const notifId = req.body?.notification_id ? Number(req.body.notification_id) : null;
    if (notifId) {
      await pool.query(
        `UPDATE notifications SET is_read = 1 WHERE id = ? AND recipient_type = 'customer' AND phone_number = ?`,
        [notifId, phone]
      );
    } else {
      await pool.query(
        `UPDATE notifications SET is_read = 1 WHERE recipient_type = 'customer' AND phone_number = ? AND is_read = 0`,
        [phone]
      );
    }

    return res.status(200).json({ success: true, message: 'Đã đánh dấu đã đọc thông báo.' });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi cập nhật trạng thái thông báo: ' + err.message
    });
  }
}

module.exports = {
  checkAvailability,
  createOnlineBooking,
  createDeskBooking,
  getAllBookings,
  updateBookingStatus,
  checkinBooking,
  updatePaymentStatus,
  getMyBookings,
  getBookingDetail,
  cancelMyBooking,
  extendBooking,
  rescheduleBooking,
  getMyNotifications,
  markMyNotificationsRead
};