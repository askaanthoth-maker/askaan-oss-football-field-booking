import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import { useConfirm } from '../context/ConfirmContext';

function ExtendBookingModal({ isOpen, booking, onClose, onSuccess }) {
  const { showAlert } = useConfirm();

  const [additionalMinutes, setAdditionalMinutes] = useState(30);
  const [showCustom, setShowCustom] = useState(false);
  const [customInputValue, setCustomInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [conflictError, setConflictError] = useState(null);
  const [suggestedPitches, setSuggestedPitches] = useState([]);

  useEffect(() => {
    if (isOpen) {
      setAdditionalMinutes(30);
      setShowCustom(false);
      setCustomInputValue('');
      setLoading(false);
      setConflictError(null);
      setSuggestedPitches([]);
    }
  }, [isOpen, booking]);

  if (!isOpen || !booking) return null;

  const calculateEndTime = (startStr, durationMin) => {
    if (!startStr) return '';
    const [h, m] = startStr.split(':').map(Number);
    const totalMinutes = h * 60 + m + Number(durationMin);
    const endH = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const endM = String(totalMinutes % 60).padStart(2, '0');
    return `${endH}:${endM}`;
  };

  const currentEndTime = String(booking.end_time || '').slice(0, 5);
  const newEndTime = calculateEndTime(currentEndTime, additionalMinutes);

  const handleSelectMinutes = (mins) => {
    setAdditionalMinutes(mins);
    setConflictError(null);
  };

  const handleCustomInputChange = (e) => {
    const val = e.target.value.replace(/\D/g, '');
    setCustomInputValue(val);
    const num = Number(val);
    if (num > 0) {
      setAdditionalMinutes(num);
      setConflictError(null);
    }
  };

  const handleCustomStep = (delta) => {
    const cur = Number(additionalMinutes) || 30;
    const next = Math.max(15, cur + delta);
    setAdditionalMinutes(next);
    setCustomInputValue(String(next));
    setConflictError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!booking) return;

    if (!additionalMinutes || additionalMinutes <= 0) {
      setConflictError('Vui lòng chọn hoặc nhập số phút muốn đá thêm.');
      return;
    }

    setLoading(true);
    setConflictError(null);
    setSuggestedPitches([]);

    try {
      const res = await axiosClient.post(`/bookings/${booking.id}/extend`, {
        additional_minutes: additionalMinutes
      });

      if (res.data.success) {
        await showAlert({
          title: '🎉 Gia Hạn Thành Công!',
          message: res.data.message || `Đã gia hạn thêm ${additionalMinutes} phút cho đơn #${booking.id}!`,
          type: 'success'
        });
        onClose();
        if (onSuccess) onSuccess(res.data.data);
      }
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.conflict) {
        setConflictError(err.response.data.message);
        setSuggestedPitches(err.response.data.suggested_pitches || []);
      } else {
        setConflictError(err.response?.data?.message || 'Không thể gia hạn đơn đặt này.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" style={{ zIndex: 9999 }}>
      <div className="modal-box" style={{ maxWidth: '460px', width: '100%' }}>
        {/* TIÊU ĐỀ MODAL */}
        <div className="modal-header">
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px', color: '#064e3b' }}>
            ⏱️ Gia Hạn Trận Đấu: Đơn #{booking.id}
          </h3>
          <button className="btn-close" onClick={onClose}>&times;</button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* THÔNG TIN CA ĐÁ HIỆN TẠI */}
          <div style={{
            background: '#f8fafc',
            padding: '12px 14px',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            marginBottom: '14px',
            fontSize: '13px'
          }}>
            <div>⚽ <b>Sân:</b> {booking.pitch_name || `Sân #${booking.pitch_id}`}</div>
            <div style={{ marginTop: '4px' }}>
              👤 <b>Khách:</b> {booking.customer_name} ({booking.customer_phone})
            </div>
            <div style={{ marginTop: '4px' }}>
              ⏰ <b>Giờ đang đá:</b> {String(booking.start_time || '').slice(0, 5)} &rarr;{' '}
              <b style={{ color: '#059669' }}>{currentEndTime}</b>
            </div>
          </div>

          {/* CHỌN THỜI GIAN GIA HẠN */}
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label style={{ fontWeight: '700', fontSize: '13px', display: 'block', marginBottom: '8px' }}>
              Chọn thời gian muốn đá thêm:
            </label>

            {/* 2 NÚT GỢI Ý MẶC ĐỊNH */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button
                type="button"
                onClick={() => { setShowCustom(false); handleSelectMinutes(30); }}
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  border: additionalMinutes === 30 && !showCustom ? '2px solid #059669' : '1px solid #cbd5e1',
                  background: additionalMinutes === 30 && !showCustom ? '#ecfdf5' : '#ffffff',
                  color: additionalMinutes === 30 && !showCustom ? '#064e3b' : '#334155',
                  fontWeight: '700',
                  cursor: 'pointer',
                  textAlign: 'center'
                }}
              >
                +30 Phút
                <div style={{ fontSize: '11px', fontWeight: 'normal', color: '#64748b', marginTop: '2px' }}>
                  Đá đến {calculateEndTime(currentEndTime, 30)}
                </div>
              </button>

              <button
                type="button"
                onClick={() => { setShowCustom(false); handleSelectMinutes(60); }}
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  border: additionalMinutes === 60 && !showCustom ? '2px solid #059669' : '1px solid #cbd5e1',
                  background: additionalMinutes === 60 && !showCustom ? '#ecfdf5' : '#ffffff',
                  color: additionalMinutes === 60 && !showCustom ? '#064e3b' : '#334155',
                  fontWeight: '700',
                  cursor: 'pointer',
                  textAlign: 'center'
                }}
              >
                +60 Phút (1 tiếng)
                <div style={{ fontSize: '11px', fontWeight: 'normal', color: '#64748b', marginTop: '2px' }}>
                  Đá đến {calculateEndTime(currentEndTime, 60)}
                </div>
              </button>
            </div>

            {/* NÚT MỞ RỘNG THỜI GIAN ĐÁ NGOÀI GỢI Ý (PHASE 14) */}
            <div style={{ marginTop: '10px' }}>
              <button
                type="button"
                onClick={() => {
                  setShowCustom(!showCustom);
                  if (!showCustom && additionalMinutes <= 60) {
                    handleSelectMinutes(90);
                    setCustomInputValue('90');
                  }
                }}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: showCustom || additionalMinutes > 60 ? '2px solid #3b82f6' : '1px dashed #94a3b8',
                  background: showCustom || additionalMinutes > 60 ? '#eff6ff' : '#f8fafc',
                  color: showCustom || additionalMinutes > 60 ? '#1d4ed8' : '#475569',
                  fontWeight: '700',
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer'
                }}
              >
                <span>⏱️ Mở Rộng / Tùy Chọn Thời Gian Khác</span>
                <span>{showCustom ? '▲ Thu gọn' : '▼ Mở rộng'}</span>
              </button>

              {/* BẢNG MỞ RỘNG KHI BẤM NÚT */}
              {showCustom && (
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid #bfdbfe',
                  borderRadius: '8px',
                  padding: '12px',
                  marginTop: '8px'
                }}>
                  <div style={{ fontSize: '12px', color: '#475569', marginBottom: '8px', fontWeight: '600' }}>
                    Chọn nhanh mốc kéo dài:
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                    <button
                      type="button"
                      onClick={() => { handleSelectMinutes(90); setCustomInputValue('90'); }}
                      style={{
                        padding: '8px',
                        borderRadius: '6px',
                        border: additionalMinutes === 90 ? '2px solid #2563eb' : '1px solid #cbd5e1',
                        background: additionalMinutes === 90 ? '#dbeafe' : '#ffffff',
                        color: additionalMinutes === 90 ? '#1e40af' : '#334155',
                        fontWeight: '600',
                        fontSize: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      +90 Phút (1.5 tiếng)
                    </button>
                    <button
                      type="button"
                      onClick={() => { handleSelectMinutes(120); setCustomInputValue('120'); }}
                      style={{
                        padding: '8px',
                        borderRadius: '6px',
                        border: additionalMinutes === 120 ? '2px solid #2563eb' : '1px solid #cbd5e1',
                        background: additionalMinutes === 120 ? '#dbeafe' : '#ffffff',
                        color: additionalMinutes === 120 ? '#1e40af' : '#334155',
                        fontWeight: '600',
                        fontSize: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      +120 Phút (2 tiếng)
                    </button>
                  </div>

                  <div style={{ fontSize: '12px', color: '#475569', marginBottom: '6px', fontWeight: '600' }}>
                    Hoặc nhập số phút tùy chỉnh theo ý khách:
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="number"
                      min={15}
                      step={15}
                      placeholder="VD: 45, 90, 150..."
                      value={customInputValue || additionalMinutes}
                      onChange={handleCustomInputChange}
                      style={{
                        flex: 1,
                        padding: '8px 12px',
                        borderRadius: '6px',
                        border: '1.5px solid #94a3b8',
                        fontSize: '14px',
                        fontWeight: 'bold',
                        textAlign: 'center'
                      }}
                    />
                    <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>phút</span>
                    <button
                      type="button"
                      onClick={() => handleCustomStep(15)}
                      style={{
                        background: '#e2e8f0',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '8px 12px',
                        fontWeight: 'bold',
                        fontSize: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      +15p
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCustomStep(30)}
                      style={{
                        background: '#e2e8f0',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '8px 12px',
                        fontWeight: 'bold',
                        fontSize: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      +30p
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* XEM TRƯỚC GIỜ KẾT THÚC VÀ TỔNG THỜI GIAN GIA HẠN */}
            <div style={{
              marginTop: '12px',
              padding: '10px 14px',
              background: '#ecfdf5',
              borderRadius: '8px',
              border: '1px solid #a7f3d0',
              fontSize: '13px',
              color: '#065f46',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                Đá thêm: <b>{additionalMinutes} phút</b> (~{(additionalMinutes / 60).toFixed(1)}h)
              </div>
              <div style={{ fontSize: '14px' }}>
                Giờ kết thúc mới: <b style={{ color: '#047857', fontSize: '16px' }}>{newEndTime}</b>
              </div>
            </div>
          </div>

          {/* CẢNH BÁO NẾU BỊ XUNG ĐỘT KHUNG GIỜ KẾ TIẾP */}
          {conflictError && (
            <div style={{
              background: '#fef2f2',
              border: '1.5px solid #ef4444',
              borderRadius: '8px',
              padding: '12px',
              marginBottom: '16px',
              color: '#991b1b',
              fontSize: '13px'
            }}>
              <div style={{ fontWeight: 'bold', marginBottom: '6px' }}>⚠️ {conflictError}</div>

              {suggestedPitches.length > 0 ? (
                <div>
                  <div style={{ fontSize: '12px', color: '#7f1d1d', marginBottom: '4px' }}>
                    💡 <b>Gợi ý sân khác đang trống cùng giờ này:</b>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {suggestedPitches.map(p => (
                      <div
                        key={p.id}
                        style={{
                          background: '#ffffff',
                          padding: '6px 10px',
                          borderRadius: '6px',
                          border: '1px solid #fecaca',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <span style={{ fontWeight: '600' }}>{p.pitch_name} ({p.pitch_type})</span>
                        <span style={{ color: '#059669', fontSize: '12px', fontWeight: 'bold' }}>
                          {Number(p.price_default).toLocaleString('vi-VN')} đ/h
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: '12px' }}>Tất cả các sân khác trong khung giờ này cũng đều đã kín lịch.</div>
              )}
            </div>
          )}

          {/* NÚT THAO TÁC */}
          <div className="modal-actions" style={{ marginTop: '16px' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="btn-action-primary"
              disabled={loading}
              style={{
                backgroundColor: '#f59e0b',
                border: 'none',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              {loading ? 'Đang kiểm tra...' : '⚡ Xác Nhận Gia Hạn'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ExtendBookingModal;
