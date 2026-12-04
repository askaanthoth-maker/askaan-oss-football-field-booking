import React, { useState, useEffect, useMemo } from 'react';
import axiosClient from '../api/axiosClient';
import { useConfirm } from '../context/ConfirmContext';

function timeToMinutes(t) {
  if (!t) return 0;
  const [h, m] = String(t).slice(0, 5).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatDateOnly(val) {
  if (!val) return new Date().toISOString().split('T')[0];
  return String(val).split('T')[0];
}

function RescheduleBookingModal({ isOpen, booking, onClose, onSuccess }) {
  const { showAlert } = useConfirm();

  const originalDuration = useMemo(() => {
    if (!booking) return 60;
    const diff = timeToMinutes(booking.end_time) - timeToMinutes(booking.start_time);
    return diff >= 60 ? diff : 60;
  }, [booking]);

  const [newDate, setNewDate] = useState('');
  const [newPitchId, setNewPitchId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [selectedSlot, setSelectedSlot] = useState(null); // { start_time, end_time }

  const [availabilityMatrix, setAvailabilityMatrix] = useState([]);
  const [timeRules, setTimeRules] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Ưu đãi đền bù & thông báo
  const [promoType, setPromoType] = useState('none'); // 'none' | 'percent' | 'amount'
  const [promoValue, setPromoValue] = useState('');
  const [promoNote, setPromoNote] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && booking) {
      setNewDate(formatDateOnly(booking.booking_date));
      setNewPitchId(String(booking.pitch_id || ''));
      setDurationMinutes(originalDuration);
      setSelectedSlot(null);
      setPromoType('none');
      setPromoValue('');
      setPromoNote('');
      setReason('');
    }
  }, [isOpen, booking, originalDuration]);

  useEffect(() => {
    if (!isOpen || !newDate) return;
    let cancelled = false;
    const fetchAvail = async () => {
      try {
        setLoadingSlots(true);
        const res = await axiosClient.get(`/bookings/check-availability?date=${newDate}`);
        if (!cancelled && res.data?.success) {
          setAvailabilityMatrix(res.data.data || []);
          setTimeRules(res.data.rules || []);
        }
      } catch (err) {
        console.error('Lỗi tải khung giờ trống:', err);
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    };
    fetchAvail();
    return () => { cancelled = true; };
  }, [isOpen, newDate]);

  // Tự động khớp sân hiện tại (fallback theo pitch_name hoặc sân active đầu tiên nếu thiếu pitch_id)
  useEffect(() => {
    if (!isOpen || !booking || availabilityMatrix.length === 0) return;
    const hasMatch = availabilityMatrix.some(p => String(p.pitch_id) === String(newPitchId));
    if (hasMatch) return;

    const byId = booking.pitch_id
      ? availabilityMatrix.find(p => String(p.pitch_id) === String(booking.pitch_id))
      : null;
    const byName = !byId && booking.pitch_name
      ? availabilityMatrix.find(p => String(p.pitch_name).trim().toLowerCase() === String(booking.pitch_name).trim().toLowerCase())
      : null;
    const firstActive = availabilityMatrix.find(p => p.pitch_status !== 'maintenance') || availabilityMatrix[0];
    const target = byId || byName || firstActive;
    if (target) {
      setNewPitchId(String(target.pitch_id));
    }
  }, [isOpen, booking, availabilityMatrix, newPitchId]);

  // Danh sách sân khả dụng trong ngày
  const selectedPitchObj = useMemo(() => {
    return availabilityMatrix.find(p => String(p.pitch_id) === String(newPitchId)) || null;
  }, [availabilityMatrix, newPitchId]);

  // Tính danh sách các khung giờ trống liên tục theo thời lượng đã chọn
  const availableWindows = useMemo(() => {
    if (!selectedPitchObj || !booking) return [];
    if (selectedPitchObj.pitch_status === 'maintenance') return [];

    const slots = selectedPitchObj.slots || [];
    const blocksNeeded = Math.max(2, Math.round(durationMinutes / 30));
    const windows = [];

    const oldDate = formatDateOnly(booking.booking_date);
    const oldStart = String(booking.start_time || '').slice(0, 5);
    const oldEnd = String(booking.end_time || '').slice(0, 5);

    for (let i = 0; i <= slots.length - blocksNeeded; i++) {
      let valid = true;
      for (let k = 0; k < blocksNeeded; k++) {
        const blk = slots[i + k];
        const ownedByThisBooking = blk.is_booked && Number(blk.booking_id) === Number(booking.id);
        const canUse = !blk.is_past && !blk.is_maintenance && !blk.is_locked && (blk.is_available || ownedByThisBooking);
        if (!canUse) {
          valid = false;
          break;
        }
        if (k > 0) {
          const prevBlk = slots[i + k - 1];
          if (prevBlk.end_time !== blk.start_time) {
            valid = false; // Không cho vượt qua giờ nghỉ trưa 11:00 - 14:00
            break;
          }
        }
      }

      if (valid) {
        const st = String(slots[i].start_time).slice(0, 5);
        const en = String(slots[i + blocksNeeded - 1].end_time).slice(0, 5);
        const isCurrentSlot = (
          String(selectedPitchObj.pitch_id) === String(booking.pitch_id) &&
          newDate === oldDate &&
          st === oldStart &&
          en === oldEnd
        );
        windows.push({
          start_time: st,
          end_time: en,
          shift: slots[i].shift,
          isCurrentSlot
        });
      }
    }
    return windows;
  }, [selectedPitchObj, booking, durationMinutes, newDate]);

  // Reset selectedSlot nếu đổi sân/ngày/thời lượng mà slot không còn hợp lệ
  useEffect(() => {
    if (!selectedSlot) return;
    const stillExists = availableWindows.some(
      w => w.start_time === selectedSlot.start_time && w.end_time === selectedSlot.end_time
    );
    if (!stillExists) setSelectedSlot(null);
  }, [availableWindows, selectedSlot]);

  // Tính preview giá sân mới theo bảng giá khung giờ mới + ưu đãi đền bù
  const pricePreview = useMemo(() => {
    if (!selectedPitchObj || !selectedSlot || !newDate) return null;
    const basePerHour = Number(selectedPitchObj.price_default || 0);
    const pricePer30 = basePerHour / 2;

    const [y, m, d] = newDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const isWeekend = dt.getDay() === 0 || dt.getDay() === 6;

    const startMin = timeToMinutes(selectedSlot.start_time);
    const endMin = timeToMinutes(selectedSlot.end_time);
    let baseNewPrice = 0;

    for (let cur = startMin; cur < endMin; cur += 30) {
      const curH = String(Math.floor(cur / 60)).padStart(2, '0');
      const curM = String(cur % 60).padStart(2, '0');
      const curFmt = `${curH}:${curM}:00`;
      const matched = timeRules.find(r => curFmt >= r.start_time && curFmt < r.end_time);
      let mult = 1.0;
      if (matched) {
        mult = isWeekend && matched.weekend_multiplier
          ? Number(matched.weekend_multiplier)
          : Number(matched.price_multiplier);
      }
      baseNewPrice += pricePer30 * mult;
    }
    baseNewPrice = Math.round(baseNewPrice);

    const numVal = Math.max(0, Number(promoValue) || 0);
    let promoDiscount = 0;
    if (promoType === 'percent') {
      const pct = Math.min(100, numVal);
      promoDiscount = Math.round((baseNewPrice * pct) / 100);
    } else if (promoType === 'amount') {
      promoDiscount = Math.min(baseNewPrice, Math.round(numVal));
    }

    const finalEstimated = Math.max(0, baseNewPrice - promoDiscount);
    const oldPrice = Number(booking?.pitch_price ?? booking?.total_price ?? 0);
    const diff = finalEstimated - oldPrice;

    return { baseNewPrice, promoDiscount, finalEstimated, oldPrice, diff, isWeekend };
  }, [selectedPitchObj, selectedSlot, newDate, timeRules, promoType, promoValue, booking]);

  if (!isOpen || !booking) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newPitchId || !newDate || !selectedSlot) {
      await showAlert({
        title: 'Chưa chọn khung giờ mới',
        message: 'Vui lòng chọn Sân mới, Ngày mới và một Khung giờ trống bên dưới.',
        type: 'warning'
      });
      return;
    }

    const payload = {
      pitch_id: Number(newPitchId),
      booking_date: newDate,
      start_time: selectedSlot.start_time,
      end_time: selectedSlot.end_time,
      discount_percent: promoType === 'percent' ? Math.min(100, Math.max(0, Number(promoValue) || 0)) : 0,
      discount_amount: promoType === 'amount' ? Math.max(0, Math.round(Number(promoValue) || 0)) : 0,
      promo_note: promoNote.trim(),
      reason: reason.trim()
    };

    try {
      setSubmitting(true);
      const res = await axiosClient.patch(`/bookings/${booking.id}/reschedule`, payload);
      if (res.data?.success) {
        await showAlert({
          title: 'Chuyển lịch thành công',
          message: res.data.message,
          type: 'success'
        });
        if (onSuccess) onSuccess(res.data.data);
        onClose();
      }
    } catch (err) {
      await showAlert({
        title: 'Không thể chuyển lịch',
        message: err.response?.data?.message || 'Có lỗi xảy ra khi chuyển lịch đặt sân.',
        type: 'danger'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const quickTemplates = [
    {
      label: '🔧 Bảo trì sân + tặng nước',
      reason: 'Sân cũ cần bảo trì kỹ thuật đột xuất. Uniland Sport Park xin lỗi vì sự bất tiện và hỗ trợ chuyển sang khung giờ mới cho quý khách.',
      promoNote: 'Tặng 2 chai nước Revive miễn phí tại quầy'
    },
    {
      label: '🏆 Nhường sân giải đấu',
      reason: 'Cụm sân tổ chức giải đấu nội bộ vào khung giờ cũ. Xin phép chuyển lịch sang sân trống tương đương kèm ưu đãi tri ân.',
      promoNote: 'Miễn phí thuê bóng thi đấu & áo bib'
    },
    {
      label: '🌧️ Dời lịch theo thời tiết',
      reason: 'Điều chỉnh khung giờ thi đấu theo thỏa thuận do điều kiện thời tiết.',
      promoNote: ''
    }
  ];

  return (
    <div className="modal-overlay" style={{ zIndex: 1100 }} onClick={onClose}>
      <div className="modal-box modal-box--wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ margin: 0, color: '#0f172a' }}>
            🔄 Chuyển Đổi Giờ / Sân &amp; Thông Báo Khách (#{booking.id})
          </h3>
          <button className="btn-close" onClick={onClose}>&times;</button>
        </div>

        {/* Tóm tắt đơn hiện tại */}
        <div style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '8px',
          padding: '10px 14px',
          marginBottom: '14px',
          fontSize: '13px',
          lineHeight: '1.6'
        }}>
          <div style={{ fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
            📋 Lịch hiện tại của khách: {booking.customer_name} ({booking.customer_phone})
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', color: '#475569' }}>
            <span>🏟️ <b>{booking.pitch_name || `Sân #${booking.pitch_id}`}</b></span>
            <span>📅 <b>{formatDateOnly(booking.booking_date)}</b></span>
            <span>⏰ <b>{String(booking.start_time || '').slice(0, 5)} – {String(booking.end_time || '').slice(0, 5)}</b></span>
            <span>💵 Giá sân cũ: <b style={{ color: '#059669' }}>{Number(booking.pitch_price ?? booking.total_price ?? 0).toLocaleString('vi-VN')} đ</b></span>
            <span>💳 Thanh toán: <b style={{ textTransform: 'uppercase' }}>{booking.payment_status}</b></span>
          </div>
          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
            ℹ️ Giữ nguyên Mã đơn, Mã QR check-in và toàn bộ nước uống/dịch vụ đi kèm.
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-two-col">
            {/* CỘT TRÁI: CHỌN LỊCH MỚI & KHUNG GIỜ TRỐNG */}
            <div className="modal-section-card">
              <div style={{ fontWeight: 800, fontSize: '12px', color: '#334155', marginBottom: '10px', textTransform: 'uppercase' }}>
                📅 1. Chọn Sân &amp; Khung Giờ Trống Mới
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.9fr', gap: '10px', marginBottom: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                    Ngày đá mới
                  </label>
                  <input
                    type="date"
                    value={newDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setNewDate(e.target.value)}
                    required
                    style={{ width: '100%', padding: '7px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#fff' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                    Thời lượng
                  </label>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    style={{ width: '100%', padding: '7px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#fff' }}
                  >
                    <option value={60}>60 phút</option>
                    <option value={90}>90 phút</option>
                    <option value={120}>120 phút</option>
                    <option value={150}>150 phút</option>
                    <option value={180}>180 phút</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '10px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                  Chọn Sân mới
                </label>
                <select
                  value={newPitchId}
                  onChange={(e) => setNewPitchId(e.target.value)}
                  required
                  style={{ width: '100%', padding: '7px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#fff' }}
                >
                  {availabilityMatrix.map(p => (
                    <option key={p.pitch_id} value={p.pitch_id} disabled={p.pitch_status === 'maintenance'}>
                      {p.pitch_name} ({p.pitch_type}) — {Number(p.price_default).toLocaleString('vi-VN')}đ/h
                      {p.is_composite ? ' [Sân gộp]' : ''}
                      {p.pitch_status === 'maintenance' ? ' [Đang bảo trì]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>
                  ⏰ Khung Giờ Trống ({availableWindows.length} khung khả dụng):
                </label>
                {loadingSlots ? (
                  <div style={{ padding: '14px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
                    Đang tải lịch trống thực tế...
                  </div>
                ) : availableWindows.length === 0 ? (
                  <div style={{ padding: '12px', background: '#fef2f2', color: '#b91c1c', borderRadius: '6px', fontSize: '12.5px' }}>
                    Không có khung giờ trống nào cho sân và ngày đã chọn.
                  </div>
                ) : (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '6px',
                    maxHeight: '210px',
                    overflowY: 'auto',
                    padding: '6px',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px'
                  }}>
                    {availableWindows.map((w) => {
                      const isSelected = selectedSlot && selectedSlot.start_time === w.start_time && selectedSlot.end_time === w.end_time;
                      return (
                        <button
                          key={`${w.start_time}-${w.end_time}`}
                          type="button"
                          onClick={() => setSelectedSlot({ start_time: w.start_time, end_time: w.end_time })}
                          style={{
                            padding: '7px 4px',
                            borderRadius: '6px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            border: isSelected ? '2px solid #059669' : '1px solid #cbd5e1',
                            background: isSelected ? '#059669' : (w.isCurrentSlot ? '#eff6ff' : '#ffffff'),
                            color: isSelected ? '#ffffff' : (w.isCurrentSlot ? '#1d4ed8' : '#0f172a')
                          }}
                        >
                          {w.start_time} – {w.end_time}
                          {w.isCurrentSlot && <div style={{ fontSize: '9px', fontWeight: 600 }}>(Giờ cũ)</div>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* CỘT PHẢI: ƯU ĐÃI ĐỀN BÙ, THÔNG BÁO & TẠM TÍNH */}
            <div>
              <div style={{
                background: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: '8px',
                padding: '12px 14px',
                marginBottom: '12px'
              }}>
                <div style={{ fontWeight: 800, fontSize: '12px', color: '#92400e', marginBottom: '8px', textTransform: 'uppercase' }}>
                  🎁 2. Ưu Đãi Đền Bù &amp; Thông Báo Khách
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.8fr', gap: '8px', marginBottom: '8px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '4px' }}>
                      Loại giảm giá
                    </label>
                    <select
                      value={promoType}
                      onChange={(e) => { setPromoType(e.target.value); setPromoValue(''); }}
                      style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12.5px', background: '#fff' }}
                    >
                      <option value="none">Không giảm thêm</option>
                      <option value="percent">Giảm theo %</option>
                      <option value="amount">Giảm tiền mặt (VNĐ)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '4px' }}>
                      {promoType === 'percent' ? 'Mức giảm (%)' : promoType === 'amount' ? 'Số tiền (VNĐ)' : 'Giá trị'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={promoType === 'percent' ? '100' : undefined}
                      step={promoType === 'amount' ? '10000' : '1'}
                      disabled={promoType === 'none'}
                      value={promoValue}
                      onChange={(e) => setPromoValue(e.target.value)}
                      placeholder={promoType === 'percent' ? '10, 20...' : promoType === 'amount' ? '50000' : '—'}
                      style={{
                        width: '100%',
                        padding: '7px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        fontSize: '12.5px',
                        background: promoType === 'none' ? '#f1f5f9' : '#fff'
                      }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '8px' }}>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '4px' }}>
                    Quà tặng kèm / Ghi chú ưu đãi
                  </label>
                  <input
                    type="text"
                    value={promoNote}
                    onChange={(e) => setPromoNote(e.target.value)}
                    placeholder="VD: Tặng 2 chai nước Revive miễn phí..."
                    style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12.5px', background: '#fff' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '4px' }}>
                    Lý do &amp; Lời nhắn gửi khách
                  </label>
                  <textarea
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Nhập lý do đổi giờ gửi ngay tới App/Web của khách..."
                    style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12.5px', background: '#fff', resize: 'vertical' }}
                  />
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '6px' }}>
                    {quickTemplates.map((tpl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => { setReason(tpl.reason); if (tpl.promoNote) setPromoNote(tpl.promoNote); }}
                        style={{
                          fontSize: '10.5px',
                          padding: '3px 7px',
                          borderRadius: '999px',
                          border: '1px solid #f59e0b',
                          background: '#fff',
                          color: '#b45309',
                          cursor: 'pointer'
                        }}
                      >
                        + {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {pricePreview && (
                <div style={{
                  background: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  fontSize: '12.5px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span>Giá khung giờ mới {pricePreview.isWeekend ? '(Cuối tuần)' : ''}:</span>
                    <b>{pricePreview.baseNewPrice.toLocaleString('vi-VN')} đ</b>
                  </div>
                  {pricePreview.promoDiscount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#b45309', marginBottom: '4px' }}>
                      <span>Ưu đãi đền bù Admin:</span>
                      <b>-{pricePreview.promoDiscount.toLocaleString('vi-VN')} đ</b>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14.5px', fontWeight: 800, color: '#065f46', borderTop: '1px dashed #6ee7b7', paddingTop: '6px' }}>
                    <span>Giá sân mới tạm tính:</span>
                    <span>{pricePreview.finalEstimated.toLocaleString('vi-VN')} đ</span>
                  </div>
                  {booking.payment_status === 'paid' && pricePreview.diff !== 0 && (
                    <div style={{ marginTop: '6px', fontSize: '11.5px', color: pricePreview.diff < 0 ? '#047857' : '#b45309', fontWeight: 600 }}>
                      {pricePreview.diff < 0
                        ? `💡 Đã trả đủ: hoàn lại / trừ tại quầy ${Math.abs(pricePreview.diff).toLocaleString('vi-VN')} đ.`
                        : `⚠️ Đã trả đủ: chuyển "Đã cọc", phụ thu ${pricePreview.diff.toLocaleString('vi-VN')} đ tại quầy.`}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
            <button type="button" className="btn-secondary" onClick={onClose} disabled={submitting}>
              Hủy
            </button>
            <button
              type="submit"
              className="btn-action-primary"
              disabled={submitting || !selectedSlot}
              style={{ opacity: (submitting || !selectedSlot) ? 0.6 : 1 }}
            >
              {submitting ? 'Đang chuyển lịch...' : '✅ Xác Nhận Chuyển Giờ & Gửi Thông Báo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default RescheduleBookingModal;
