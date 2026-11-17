import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import WeekStrip from '../components/WeekStrip';
import PitchDetailModal from '../components/PitchDetailModal';
import axiosClient from '../api/axiosClient';
import { useConfirm } from '../context/ConfirmContext';
import { useSocket } from '../context/SocketContext';
import EditorialBadge from '../components/common/EditorialBadge';
import EditorialButton from '../components/common/EditorialButton';

function CustomerBookingPage() {
  const navigate = useNavigate();
  const { confirm, showAlert } = useConfirm();
  const customerInfo = JSON.parse(localStorage.getItem('customer_info') || '{}');
  const todayStr = new Date().toISOString().split('T')[0];

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [matrixData, setMatrixData] = useState([]);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDetailPitchId, setSelectedDetailPitchId] = useState(null);

  // Lấy tên Thứ trong tuần theo ngày YYYY-MM-DD
  const getDayOfWeekName = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    const daysMap = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    return daysMap[d.getDay()];
  };

  // Định dạng ngày hiển thị DD/MM/YYYY
  const formatDisplayDate = (dateStr) => {
    if (!dateStr) return '';
    const [yyyy, mm, dd] = dateStr.split('-');
    return `${dd}/${mm}/${yyyy}`;
  };

  // Modal chọn đặt sân linh hoạt
  const [bookingModal, setBookingModal] = useState({
    isOpen: false,
    pitchId: null,
    pitchName: '',
    pitchPrice: 0,
    startTime: '18:00',
    duration: 60
  });

  // Quản lý Tiện Ích & Dịch Vụ đính kèm đơn đặt sân (Phase 16)
  const [availableServices, setAvailableServices] = useState([]);
  const [selectedServices, setSelectedServices] = useState({}); // { [serviceId]: quantity }
  const [serviceCategory, setServiceCategory] = useState('all');
  const [isServicesOpen, setIsServicesOpen] = useState(true);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await axiosClient.get('/services');
        if (res.data.success) {
          setAvailableServices(res.data.data.filter(s => s.is_active === 1));
        }
      } catch (err) {
        console.error('Lỗi khi tải danh sách tiện ích dịch vụ:', err);
      }
    };
    fetchServices();
  }, []);

  const handleUpdateServiceQty = (serviceId, delta) => {
    setSelectedServices(prev => {
      const current = prev[serviceId] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[serviceId];
        return copy;
      }
      return { ...prev, [serviceId]: next };
    });
  };

  const totalServiceCost = useMemo(() => {
    let sum = 0;
    for (const s of availableServices) {
      const qty = selectedServices[s.id] || 0;
      if (qty > 0) {
        sum += Number(s.price) * qty;
      }
    }
    return sum;
  }, [availableServices, selectedServices]);

  const totalSelectedServiceItems = useMemo(() => {
    return Object.values(selectedServices).reduce((sum, q) => sum + q, 0);
  }, [selectedServices]);

  const filteredServices = useMemo(() => {
    return availableServices.filter(s => {
      if (serviceCategory === 'all') return true;
      if (serviceCategory === 'fnb') return ['fnb', 'drink', 'snack'].includes(s.category);
      return s.category === serviceCategory;
    });
  }, [availableServices, serviceCategory]);

  const [form, setForm] = useState({
    customer_name: customerInfo.full_name || '',
    customer_phone: customerInfo.phone || '',
    note: ''
  });

  const { socket, isConnected, subscribeDate, leaveDate, holdSlot, releaseSlot, on, off } = useSocket();

  useEffect(() => {
    fetchAvailability();
    subscribeDate(selectedDate);

    // Lắng nghe biến động Real-time qua WebSocket từ Server
    const handleBookingCreated = (data) => {
      console.log('📡 [REAL-TIME] Đơn đặt mới:', data);
      fetchAvailability();
    };

    const handleBookingCancelled = (data) => {
      console.log('📡 [REAL-TIME] Đơn đã bị hủy:', data);
      fetchAvailability();
    };

    const handlePitchStatusChanged = (data) => {
      console.log('📡 [REAL-TIME] Thay đổi trạng thái sân:', data);
      fetchAvailability();
    };

    const handleSlotLocked = (data) => {
      console.log('📡 [REAL-TIME] Slot đang có người giữ chỗ:', data);
      setMatrixData(prev => prev.map(pitch => {
        if (pitch.pitch_id !== Number(data.pitch_id)) return pitch;
        return {
          ...pitch,
          slots: pitch.slots.map(s => {
            if (s.start_time < data.end_time && s.end_time > data.start_time) {
              return { ...s, is_locked: true, hold_until: data.hold_until };
            }
            return s;
          })
        };
      }));
    };

    const handleSlotUnlocked = (data) => {
      console.log('📡 [REAL-TIME] Slot đã được nhả giữ chỗ:', data);
      setMatrixData(prev => prev.map(pitch => {
        if (pitch.pitch_id !== Number(data.pitch_id)) return pitch;
        return {
          ...pitch,
          slots: pitch.slots.map(s => {
            if (s.start_time < data.end_time && s.end_time > data.start_time) {
              return { ...s, is_locked: false, hold_until: null };
            }
            return s;
          })
        };
      }));
    };

    on('booking_created', handleBookingCreated);
    on('booking_cancelled', handleBookingCancelled);
    on('pitch_status_changed', handlePitchStatusChanged);
    on('slot_locked', handleSlotLocked);
    on('slot_unlocked', handleSlotUnlocked);

    return () => {
      leaveDate(selectedDate);
      off('booking_created', handleBookingCreated);
      off('booking_cancelled', handleBookingCancelled);
      off('pitch_status_changed', handlePitchStatusChanged);
      off('slot_locked', handleSlotLocked);
      off('slot_unlocked', handleSlotUnlocked);
    };
  }, [selectedDate]);

  const fetchAvailability = async () => {
    try {
      setLoading(true);
      const [resMatrix, resRules] = await Promise.all([
        axiosClient.get(`/bookings/availability?date=${selectedDate}`),
        axiosClient.get('/bookings/rules')
      ]);

      if (resMatrix.data.success) {
        setMatrixData(resMatrix.data.data);
      }
      if (resRules.data.success) {
        setRules(resRules.data.data);
      }
    } catch (err) {
      console.error('Lỗi khi tải ma trận sân:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateEndTime = (startStr, durationMinutes) => {
    const [h, m] = startStr.split(':').map(Number);
    const totalMinutes = h * 60 + m + Number(durationMinutes);
    const endH = Math.floor(totalMinutes / 60);
    const endM = totalMinutes % 60;
    return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
  };

  const openBookingModal = (pitch, initialSlot) => {
    const defaultDuration = 60;
    const computedEnd = calculateEndTime(initialSlot.start_time.slice(0, 5), defaultDuration);

    holdSlot({
      pitch_id: pitch.pitch_id,
      booking_date: selectedDate,
      start_time: `${initialSlot.start_time.slice(0, 5)}:00`,
      end_time: `${computedEnd}:00`
    });

    setBookingModal({
      isOpen: true,
      pitchId: pitch.pitch_id,
      pitchName: pitch.pitch_name,
      pitchPrice: pitch.price_default,
      startTime: initialSlot.start_time.slice(0, 5),
      duration: defaultDuration
    });
  };

  const closeBookingModal = () => {
    if (bookingModal.pitchId) {
      const computedEnd = calculateEndTime(bookingModal.startTime, bookingModal.duration);
      releaseSlot({
        pitch_id: bookingModal.pitchId,
        booking_date: selectedDate,
        start_time: `${bookingModal.startTime}:00`,
        end_time: `${computedEnd}:00`
      });
    }
    setBookingModal({ ...bookingModal, isOpen: false });
  };

  const handleChangeDuration = (newDuration) => {
    if (bookingModal.pitchId) {
      const oldEnd = calculateEndTime(bookingModal.startTime, bookingModal.duration);
      releaseSlot({
        pitch_id: bookingModal.pitchId,
        booking_date: selectedDate,
        start_time: `${bookingModal.startTime}:00`,
        end_time: `${oldEnd}:00`
      });

      const newEnd = calculateEndTime(bookingModal.startTime, newDuration);
      holdSlot({
        pitch_id: bookingModal.pitchId,
        booking_date: selectedDate,
        start_time: `${bookingModal.startTime}:00`,
        end_time: `${newEnd}:00`
      });
    }

    setBookingModal({
      ...bookingModal,
      duration: newDuration
    });
  };

  const getEstimatedPrice = () => {
    if (!bookingModal.pitchPrice) return { total: 0, steps: [] };

    const startH = parseInt(bookingModal.startTime.split(':')[0], 10);
    const startM = parseInt(bookingModal.startTime.split(':')[1], 10);
    const totalMinutes = Number(bookingModal.duration);
    const stepCount = Math.floor(totalMinutes / 30);
    const baseStepPrice = (bookingModal.pitchPrice / 2);

    const checkDate = new Date(selectedDate + 'T00:00:00');
    const dayOfWeek = checkDate.getDay();
    const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);

    let totalPrice = 0;
    const steps = [];

    for (let i = 0; i < stepCount; i++) {
      const currentStepStart = startH * 60 + startM + i * 30;
      const stepH = Math.floor(currentStepStart / 60);
      const stepM = currentStepStart % 60;
      const stepTimeStr = `${String(stepH).padStart(2, '0')}:${String(stepM).padStart(2, '0')}:00`;

      let matchedRule = rules.find(r => r.start_time <= stepTimeStr && r.end_time > stepTimeStr);
      let multiplier = 1.0;
      let ruleName = 'Giá gốc tiêu chuẩn';

      if (matchedRule) {
        multiplier = isWeekend && matchedRule.weekend_multiplier !== undefined && matchedRule.weekend_multiplier !== null
          ? Number(matchedRule.weekend_multiplier)
          : Number(matchedRule.price_multiplier);
        ruleName = matchedRule.shift_name;
      }

      const stepPrice = baseStepPrice * multiplier;
      totalPrice += stepPrice;
      steps.push({
        time: `${String(stepH).padStart(2, '0')}:${String(stepM).padStart(2, '0')}`,
        multiplier,
        ruleName,
        price: stepPrice
      });
    }

    return { total: totalPrice, steps };
  };

  const validateBooking = () => {
    if (!bookingModal.isOpen) return { isValid: true };

    const selectedDateTimeStr = `${selectedDate}T${bookingModal.startTime}:00`;
    const selectedDateTime = new Date(selectedDateTimeStr);
    const now = new Date();

    if (selectedDateTime < now) {
      return {
        isValid: false,
        code: 'BR-BOOKING-01',
        message: '[BR-BOOKING-01] Không thể đặt sân trong quá khứ. Vui lòng chọn khung giờ tương lai.'
      };
    }

    const [sH, sM] = bookingModal.startTime.split(':').map(Number);
    const startMin = sH * 60 + sM;
    const endMin = startMin + Number(bookingModal.duration);

    if (startMin % 30 !== 0 || Number(bookingModal.duration) % 30 !== 0) {
      return {
        isValid: false,
        code: 'BR-BOOKING-STEP',
        message: '[BR-BOOKING-STEP] Khung giờ đặt sân phải có bước nhảy chia hết cho 30 phút.'
      };
    }

    if (Number(bookingModal.duration) < 60 || (endMin - startMin) < 60) {
      return {
        isValid: false,
        code: 'BR-BOOKING-05',
        message: '[BR-BOOKING-05] Thời lượng đặt sân tối thiểu là 60 phút (1 tiếng).'
      };
    }

    const openTime = 5 * 60;
    const closeTime = 23 * 60;
    const lunchStart = 11 * 60;
    const lunchEnd = 14 * 60;

    if (startMin < openTime || endMin > closeTime || (startMin < lunchEnd && endMin > lunchStart)) {
      return {
        isValid: false,
        code: 'BR-BOOKING-03',
        message: '[BR-BOOKING-03] Booking phải nằm trong giờ hoạt động của sân (Ca sáng: 05:00 - 11:00, Ca chiều & tối: 14:00 - 23:00; không được kéo dài qua giờ nghỉ trưa 11:00 - 14:00 hoặc sau 23:00).'
      };
    }

    const targetPitch = matrixData.find(p => p.pitch_id === bookingModal.pitchId);
    if (targetPitch && targetPitch.slots) {
      for (const slot of targetPitch.slots) {
        const [sSH, sSM] = slot.start_time.split(':').map(Number);
        const [sEH, sEM] = slot.end_time.split(':').map(Number);
        const slotStartMin = sSH * 60 + sSM;
        const slotEndMin = sEH * 60 + sEM;

        if (startMin < slotEndMin && endMin > slotStartMin && slot.is_booked) {
          return {
            isValid: false,
            code: 'BR-BOOKING-04',
            message: `[BR-BOOKING-04] Trùng thời gian với booking đã có trên sân (${slot.start_time.slice(0, 5)} - ${slot.end_time.slice(0, 5)}). Vui lòng chọn khung giờ khác.`
          };
        }
      }
    }

    return { isValid: true };
  };

  const bookingValidation = validateBooking();

  const handleSubmitBooking = async (e) => {
    e.preventDefault();

    const check = validateBooking();
    if (!check.isValid) {
      await showAlert({
        title: 'Quy định đặt sân',
        message: check.message,
        type: 'warning'
      });
      return;
    }

    try {
      const endTime = calculateEndTime(bookingModal.startTime, bookingModal.duration);

      const servicesPayload = Object.entries(selectedServices)
        .filter(([_, qty]) => qty > 0)
        .map(([id, qty]) => ({ service_id: Number(id), quantity: qty }));

      const payload = {
        pitch_id: bookingModal.pitchId,
        booking_date: selectedDate,
        start_time: `${bookingModal.startTime}:00`,
        end_time: `${endTime}:00`,
        customer_name: form.customer_name,
        customer_phone: form.customer_phone,
        note: form.note,
        services: servicesPayload
      };

      const res = await axiosClient.post('/bookings/online', payload);
      if (res.data.success) {
        setSelectedServices({});
        setBookingModal({ ...bookingModal, isOpen: false });
        fetchAvailability();
        const confirmedTotal = res.data.data?.total_price || (estimated.total + totalServiceCost);
        const bookingId = res.data.data?.booking_id;
        const pitchName = bookingModal.pitchName || 'Sân bóng';

        const createMatch = await confirm({
          title: '🎉 Đặt sân thành công! Bạn có muốn tìm đối thủ?',
          message: `Ca đá của bạn: ${bookingModal.startTime} - ${endTime} tại ${pitchName}.\nTổng thanh toán: ${confirmedTotal.toLocaleString('vi-VN')} đ.\n\nBạn chưa có đội đá cùng? Bấm "Tạo Kèo Tìm Đối" để đưa ca này lên Bảng Tin Ghép Trận ngay!`,
          type: 'success',
          confirmText: '🤝 Tạo Kèo Tìm Đối',
          cancelText: '📋 Xem Vé Của Tôi',
        });

        if (createMatch) {
          navigate(`/matchmaking?booking_id=${bookingId || ''}&pitch_id=${bookingModal.pitchId || ''}&pitch_name=${encodeURIComponent(pitchName)}&date=${selectedDate}&start_time=${bookingModal.startTime}&end_time=${endTime}`);
        } else {
          navigate('/my-bookings');
        }
      }
    } catch (err) {
      await showAlert({
        title: 'Đặt sân không thành công',
        message: err.response?.data?.message || 'Có lỗi xảy ra khi đặt sân.',
        type: 'danger',
      });
    }
  };

  const estimated = getEstimatedPrice();
  const grandTotal = (estimated.total || 0) + totalServiceCost;

  return (
    <div style={{ backgroundColor: 'var(--color-paper-base, #F6F4EE)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      <main style={{ maxWidth: '1360px', width: '100%', margin: '0 auto', padding: '36px 24px', flex: 1 }}>

        {/* ════════════════════════════════════════════════════════════════════
            BẢNG QUY ĐỊNH HỆ SỐ GIÁ KHUNG GIỜ (EDITORIAL SHIFT MATRIX)
            ════════════════════════════════════════════════════════════════════ */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '16px',
          marginBottom: '28px'
        }}>
          {rules.map((r, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid var(--color-carbon-ink, #141716)',
                borderRadius: 'var(--radius-xs, 2px)',
                padding: '16px',
                boxShadow: 'var(--shadow-card, 4px 4px 0px rgba(20, 23, 22, 0.08))'
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                borderBottom: '1px solid rgba(20, 23, 22, 0.1)',
                paddingBottom: '8px',
                marginBottom: '8px'
              }}>
                <span style={{
                  fontFamily: 'var(--font-editorial, serif)',
                  fontSize: '17px',
                  fontWeight: '700',
                  color: 'var(--color-racing-green, #073822)'
                }}>
                  {r.shift_name}
                </span>
                <span style={{
                  fontFamily: 'var(--font-mono, monospace)',
                  fontSize: '12px',
                  fontWeight: '700',
                  color: 'var(--color-carbon-ink, #141716)'
                }}>
                  {r.start_time.slice(0, 5)} - {r.end_time.slice(0, 5)}
                </span>
              </div>

              <div style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--color-ink-muted, #636664)' }}>Ngày thường (T2 - T6):</span>
                  <strong style={{ color: 'var(--color-racing-green, #073822)', fontFamily: 'var(--font-mono, monospace)' }}>
                    x{r.price_multiplier}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--color-ink-muted, #636664)' }}>Cuối tuần (T7 & CN):</span>
                  <strong style={{ color: 'var(--color-trophy-gold, #C28E25)', fontFamily: 'var(--font-mono, monospace)' }}>
                    x{r.weekend_multiplier !== undefined && r.weekend_multiplier !== null ? r.weekend_multiplier : r.price_multiplier}
                  </strong>
                </div>
                <div style={{ fontSize: '11px', color: '#777', fontStyle: 'italic', marginTop: '4px' }}>
                  {r.note}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* THANH CHỌN THỨ TRONG TUẦN (WEEK STRIP) */}
        <WeekStrip
          selectedDate={selectedDate}
          onSelectDate={(newDate) => setSelectedDate(newDate)}
          allowPast={false}
          title="Lịch Thi Đấu Trong Tuần"
          subtitle="Bấm chọn nhanh các thứ trong tuần (Thứ Hai → Chủ Nhật) để xem khung giờ trống"
        />

        {/* ════════════════════════════════════════════════════════════════════
            BẢNG LỊCH TRỰC QUAN THEO MỐC 30 PHÚT (MATCHDAY FIXTURE LEDGER)
            ════════════════════════════════════════════════════════════════════ */}
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid var(--color-carbon-ink, #141716)',
          borderRadius: 'var(--radius-xs, 2px)',
          padding: '24px',
          boxShadow: 'var(--shadow-card, 4px 4px 0px rgba(20, 23, 22, 0.12))'
        }}>
          {/* HEADER CỦA BẢNG LỊCH */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '2px dashed var(--color-carbon-ink, #141716)',
            paddingBottom: '16px',
            marginBottom: '16px',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <div>
              <div style={{
                fontFamily: 'var(--font-mono, monospace)',
                fontSize: '11px',
                letterSpacing: '1px',
                color: 'var(--color-ink-muted, #636664)',
                textTransform: 'uppercase'
              }}>
                MASTER PITCH LEDGER
              </div>
              <h2 style={{
                fontFamily: 'var(--font-editorial, serif)',
                fontSize: '28px',
                fontWeight: '700',
                color: 'var(--color-carbon-ink, #141716)',
                margin: '2px 0 0 0'
              }}>
                Sơ Đồ Ca Đá: {getDayOfWeekName(selectedDate)}, {formatDisplayDate(selectedDate)}
              </h2>
              <p style={{ margin: '3px 0 0 0', fontSize: '13px', color: 'var(--color-ink-muted, #636664)', fontStyle: 'italic' }}>
                Mốc 30 phút • Thời lượng đặt tối thiểu 60 phút • Nhấn vào ô slot màu xanh để chọn giờ.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: isConnected ? 'var(--color-green-light, #E8F2EC)' : '#FEE2E2',
                color: isConnected ? 'var(--color-racing-green, #073822)' : 'var(--color-crimson-red, #9E1B32)',
                padding: '4px 10px',
                borderRadius: '2px',
                fontSize: '11px',
                fontFamily: 'var(--font-mono, monospace)',
                fontWeight: '700',
                border: '1px solid var(--color-carbon-ink, #141716)'
              }}>
                <span style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  backgroundColor: isConnected ? 'var(--color-racing-green, #073822)' : 'var(--color-crimson-red, #9E1B32)'
                }}></span>
                {isConnected ? 'LIVE TRANSMISSION' : 'CONNECTING...'}
              </span>

              <EditorialButton
                variant="outline"
                onClick={() => navigate('/my-bookings')}
                style={{ fontSize: '12px', padding: '6px 12px' }}
              >
                🎫 Vé Của Tôi
              </EditorialButton>

              <EditorialButton
                variant="primary"
                onClick={fetchAvailability}
                style={{ fontSize: '12px', padding: '6px 14px' }}
              >
                ↻ Cập Nhật Lịch
              </EditorialButton>
            </div>
          </div>

          {/* CHÚ GIẢI TRẠNG THÁI Ô SLOT */}
          <div style={{
            display: 'flex',
            gap: '16px',
            flexWrap: 'wrap',
            padding: '10px 14px',
            backgroundColor: '#FAF9F5',
            border: '1px solid rgba(20, 23, 22, 0.1)',
            borderRadius: '2px',
            marginBottom: '20px',
            fontSize: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '12px', height: '12px', backgroundColor: 'var(--color-green-light, #E8F2EC)', border: '1px solid var(--color-racing-green, #073822)' }}></span>
              <span>Khả dụng (Nhấn để đặt)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '12px', height: '12px', backgroundColor: 'var(--color-gold-light, #FEF3C7)', border: '1px solid var(--color-trophy-gold, #C28E25)' }}></span>
              <span>Đang giữ chỗ 5 phút</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '12px', height: '12px', backgroundColor: '#FEE2E2', border: '1px solid var(--color-crimson-red, #9E1B32)' }}></span>
              <span>Đã cọc (Kín sân)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '12px', height: '12px', backgroundColor: '#EFEFEA', border: '1px dashed #999' }}></span>
              <span>Đã qua giờ</span>
            </div>
          </div>

          {/* BẢNG LỊCH CHI TIẾT */}
          <div style={{ overflowX: 'auto' }}>
            {loading ? (
              <p style={{ textAlign: 'center', padding: '40px', fontFamily: 'var(--font-editorial, serif)', fontSize: '18px' }}>
                Đang tải dữ liệu lịch sân từ sổ lưu trữ...
              </p>
            ) : (
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                textAlign: 'center',
                border: '1px solid var(--color-carbon-ink, #141716)'
              }}>
                <thead>
                  <tr style={{
                    backgroundColor: '#FAF9F5',
                    borderBottom: '2px solid var(--color-carbon-ink, #141716)'
                  }}>
                    <th style={{
                      padding: '12px 14px',
                      borderRight: '1px solid var(--color-carbon-ink, #141716)',
                      fontFamily: 'var(--font-mono, monospace)',
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      width: '160px'
                    }}>
                      Khung Giờ (30p)
                    </th>
                    {matrixData.map((p, idx) => {
                      const isMaintenance = p.pitch_status === 'maintenance';
                      return (
                        <th
                          key={p.pitch_id}
                          style={{
                            padding: '12px 14px',
                            borderRight: idx < matrixData.length - 1 ? '1px solid var(--color-carbon-ink, #141716)' : 'none',
                            backgroundColor: isMaintenance ? '#FEF3C7' : '#FFFFFF'
                          }}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <span style={{
                              fontFamily: 'var(--font-editorial, serif)',
                              fontSize: '18px',
                              fontWeight: '700',
                              color: 'var(--color-carbon-ink, #141716)'
                            }}>
                              {p.pitch_name}
                            </span>
                            <span style={{ fontSize: '11px', color: 'var(--color-ink-muted, #636664)' }}>
                              ({p.pitch_type})
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedDetailPitchId(p.pitch_id)}
                              style={{
                                marginTop: '4px',
                                background: '#FFFFFF',
                                border: '1px solid var(--color-carbon-ink, #141716)',
                                borderRadius: '2px',
                                padding: '2px 8px',
                                fontSize: '11px',
                                color: 'var(--color-racing-green, #073822)',
                                cursor: 'pointer',
                                fontWeight: '700'
                              }}
                            >
                              🔍 Ảnh Sân
                            </button>
                            {isMaintenance && (
                              <span style={{
                                marginTop: '4px',
                                backgroundColor: '#FEF3C7',
                                color: '#92400E',
                                padding: '1px 6px',
                                fontSize: '10px',
                                fontWeight: '700',
                                border: '1px solid #D97706'
                              }}>
                                BẢO TRÌ
                              </span>
                            )}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {(matrixData[0]?.slots || []).map((slotItem, slotIdx) => {
                    const prevSlot = slotIdx > 0 ? (matrixData[0]?.slots?.[slotIdx - 1] || null) : null;
                    const isNewShift = prevSlot && prevSlot.shift !== slotItem.shift;

                    return (
                      <React.Fragment key={slotIdx}>
                        {isNewShift && (
                          <tr>
                            <td
                              colSpan={matrixData.length + 1}
                              style={{
                                backgroundColor: '#F0ECE1',
                                borderTop: '2px solid var(--color-carbon-ink, #141716)',
                                borderBottom: '1px solid var(--color-carbon-ink, #141716)',
                                padding: '6px 16px',
                                textAlign: 'left',
                                fontFamily: 'var(--font-mono, monospace)',
                                fontWeight: '700',
                                fontSize: '11px',
                                color: 'var(--color-racing-green, #073822)',
                                letterSpacing: '1px',
                                textTransform: 'uppercase'
                              }}
                            >
                              ● {slotItem.shift === 'morning' ? 'CA SÁNG (05:00 - 11:30)' : slotItem.shift === 'afternoon' ? 'CA CHIỀU (13:30 - 17:30)' : 'CA TỐI GIỜ VÀNG (17:30 - 23:00)'}
                            </td>
                          </tr>
                        )}

                        <tr style={{ borderBottom: '1px solid rgba(20, 23, 22, 0.12)' }}>
                          <td style={{
                            padding: '8px 12px',
                            borderRight: '1px solid var(--color-carbon-ink, #141716)',
                            fontFamily: 'var(--font-mono, monospace)',
                            fontSize: '13px',
                            fontWeight: '700',
                            backgroundColor: '#FAF9F5'
                          }}>
                            {slotItem.start_time.slice(0, 5)} - {slotItem.end_time.slice(0, 5)}
                          </td>

                          {matrixData.map((pitch, pIdx) => {
                            const slot = pitch.slots?.[slotIdx];
                            if (!slot) return <td key={pitch.pitch_id}>-</td>;

                            const isAvailable = slot.is_available && !slot.is_locked && !slot.is_booked;
                            const isLocked = slot.is_locked;
                            const isBooked = slot.is_booked;

                            return (
                              <td
                                key={pitch.pitch_id}
                                style={{
                                  padding: '6px 8px',
                                  borderRight: pIdx < matrixData.length - 1 ? '1px solid rgba(20, 23, 22, 0.12)' : 'none'
                                }}
                              >
                                {isAvailable ? (
                                  <button
                                    type="button"
                                    onClick={() => openBookingModal(pitch, slot)}
                                    style={{
                                      width: '100%',
                                      padding: '8px 4px',
                                      backgroundColor: 'var(--color-green-light, #E8F2EC)',
                                      color: 'var(--color-racing-green, #073822)',
                                      border: '1px solid var(--color-racing-green, #073822)',
                                      borderRadius: '2px',
                                      fontSize: '12px',
                                      fontFamily: 'var(--font-mono, monospace)',
                                      fontWeight: '700',
                                      cursor: 'pointer',
                                      transition: 'all 0.15s ease'
                                    }}
                                  >
                                    ĐẶT SLOT
                                  </button>
                                ) : isLocked ? (
                                  <div style={{
                                    padding: '8px 4px',
                                    backgroundColor: 'var(--color-gold-light, #FEF3C7)',
                                    color: '#92400E',
                                    border: '1px solid var(--color-trophy-gold, #C28E25)',
                                    borderRadius: '2px',
                                    fontSize: '11px',
                                    fontFamily: 'var(--font-mono, monospace)',
                                    fontWeight: '700'
                                  }}>
                                    ĐANG GIỮ (5P)
                                  </div>
                                ) : isBooked ? (
                                  <div style={{
                                    padding: '8px 4px',
                                    backgroundColor: '#FEE2E2',
                                    color: 'var(--color-crimson-red, #9E1B32)',
                                    border: '1px solid var(--color-crimson-red, #9E1B32)',
                                    borderRadius: '2px',
                                    fontSize: '11px',
                                    fontFamily: 'var(--font-mono, monospace)',
                                    fontWeight: '700'
                                  }}>
                                    ĐÃ CỌC
                                  </div>
                                ) : (
                                  <div style={{
                                    padding: '8px 4px',
                                    backgroundColor: '#F3F2EC',
                                    color: '#999',
                                    border: '1px dashed #CCC',
                                    borderRadius: '2px',
                                    fontSize: '11px',
                                    fontFamily: 'var(--font-mono, monospace)'
                                  }}>
                                    QUÁ GIỜ
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════════════
            MODAL ĐẶT SÂN: PHIẾU ĐĂNG KÝ TRẬN ĐẤU (OFFICIAL MATCH ORDER FORM)
            ════════════════════════════════════════════════════════════════════ */}
        {bookingModal.isOpen && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(20, 23, 22, 0.7)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
          }}>
            <div style={{
              backgroundColor: '#FFFFFF',
              border: '2px solid var(--color-carbon-ink, #141716)',
              borderRadius: 'var(--radius-xs, 2px)',
              boxShadow: 'var(--shadow-ticket, 8px 8px 0px #141716)',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '28px'
            }}>
              {/* HEADER FORM */}
              <div style={{
                borderBottom: '3px double var(--color-carbon-ink, #141716)',
                paddingBottom: '14px',
                marginBottom: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono, monospace)', color: 'var(--color-ink-muted, #636664)', textTransform: 'uppercase' }}>
                    OFFICIAL MATCH ORDER
                  </div>
                  <h3 style={{
                    fontFamily: 'var(--font-editorial, serif)',
                    fontSize: '26px',
                    fontWeight: '700',
                    color: 'var(--color-racing-green, #073822)',
                    margin: '2px 0 0 0'
                  }}>
                    Phiếu Xác Nhận Giữ Khung Giờ Thi Đấu
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={closeBookingModal}
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid var(--color-carbon-ink, #141716)',
                    width: '32px',
                    height: '32px',
                    borderRadius: '2px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  ✕
                </button>
              </div>

              {/* CẢNH BÁO VALIDATION NẾU CÓ */}
              {!bookingValidation.isValid && (
                <div style={{
                  backgroundColor: '#FEE2E2',
                  border: '1px solid var(--color-crimson-red, #9E1B32)',
                  color: 'var(--color-crimson-red, #9E1B32)',
                  padding: '10px 14px',
                  borderRadius: '2px',
                  fontSize: '13px',
                  marginBottom: '16px'
                }}>
                  {bookingValidation.message}
                </div>
              )}

              {/* THÔNG TIN KHUNG GIỜ VÀ SÂN */}
              <div style={{
                backgroundColor: '#FAF9F5',
                border: '1px solid var(--color-carbon-ink, #141716)',
                padding: '16px',
                marginBottom: '20px',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px'
              }}>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--color-ink-muted, #636664)', textTransform: 'uppercase' }}>Sân bóng:</div>
                  <div style={{ fontFamily: 'var(--font-editorial, serif)', fontSize: '20px', fontWeight: '700' }}>
                    {bookingModal.pitchName}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--color-ink-muted, #636664)', textTransform: 'uppercase' }}>Ngày thi đấu:</div>
                  <div style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: '15px', fontWeight: '700' }}>
                    {formatDisplayDate(selectedDate)}
                  </div>
                </div>
              </div>

              {/* CHỌN THỜI LƯỢNG TRẬN ĐẤU */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '8px' }}>
                  Thời lượng trận đấu (Tối thiểu 60 phút):
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                  {[60, 90, 120, 150].map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => handleChangeDuration(dur)}
                      style={{
                        padding: '10px',
                        border: '1px solid var(--color-carbon-ink, #141716)',
                        backgroundColor: bookingModal.duration === dur ? 'var(--color-racing-green, #073822)' : '#FFFFFF',
                        color: bookingModal.duration === dur ? '#FFFFFF' : 'var(--color-carbon-ink, #141716)',
                        fontFamily: 'var(--font-mono, monospace)',
                        fontSize: '13px',
                        fontWeight: '700',
                        borderRadius: '2px',
                        cursor: 'pointer',
                        boxShadow: bookingModal.duration === dur ? '2px 2px 0px var(--color-carbon-ink, #141716)' : 'none'
                      }}
                    >
                      {dur} phút ({dur / 60}h)
                    </button>
                  ))}
                </div>
                <div style={{ marginTop: '8px', fontSize: '13px', color: 'var(--color-racing-green, #073822)', fontWeight: '700' }}>
                  Giờ bóng lăn dự kiến: {bookingModal.startTime} → {calculateEndTime(bookingModal.startTime, bookingModal.duration)}
                </div>
              </div>

              {/* CHỌN THÊM DỊCH VỤ TIẾP TẾ */}
              <div style={{
                border: '1px solid var(--color-carbon-ink, #141716)',
                borderRadius: '2px',
                padding: '14px',
                marginBottom: '20px'
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '10px'
                }}>
                  <strong style={{ fontSize: '13px', textTransform: 'uppercase' }}>
                    🥤 Dịch vụ tiếp tế gọi thêm ({totalSelectedServiceItems} món)
                  </strong>
                  <span style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: '13px', fontWeight: '700' }}>
                    +{totalServiceCost.toLocaleString('vi-VN')} đ
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '8px' }}>
                  {availableServices.slice(0, 6).map((svc) => {
                    const qty = selectedServices[svc.id] || 0;
                    return (
                      <div
                        key={svc.id}
                        style={{
                          border: '1px solid rgba(20, 23, 22, 0.15)',
                          padding: '8px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          backgroundColor: '#FAF9F5'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: '700' }}>{svc.name}</div>
                          <div style={{ fontSize: '11px', color: 'var(--color-racing-green, #073822)', fontFamily: 'var(--font-mono, monospace)' }}>
                            {Number(svc.price).toLocaleString('vi-VN')} đ
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => handleUpdateServiceQty(svc.id, -1)}
                            style={{ width: '22px', height: '22px', padding: 0 }}
                          >
                            -
                          </button>
                          <span style={{ fontSize: '12px', fontWeight: '700', width: '16px', textAlign: 'center' }}>
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateServiceQty(svc.id, 1)}
                            style={{ width: '22px', height: '22px', padding: 0 }}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* TỔNG KẾT TIỀN VÀ THÔNG TIN KHÁCH */}
              <form onSubmit={handleSubmitBooking}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px' }}>
                      Tên người đặt:
                    </label>
                    <input
                      type="text"
                      required
                      value={form.customer_name}
                      onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px' }}>
                      Số điện thoại:
                    </label>
                    <input
                      type="text"
                      required
                      value={form.customer_phone}
                      onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>

                <div style={{
                  backgroundColor: '#FAF9F5',
                  border: '1px solid var(--color-carbon-ink, #141716)',
                  padding: '14px',
                  marginBottom: '20px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '13px' }}>
                    <span>Tiền thuê sân:</span>
                    <strong style={{ fontFamily: 'var(--font-mono, monospace)' }}>{(estimated.total || 0).toLocaleString('vi-VN')} đ</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '13px' }}>
                    <span>Tiền dịch vụ thêm:</span>
                    <strong style={{ fontFamily: 'var(--font-mono, monospace)' }}>{totalServiceCost.toLocaleString('vi-VN')} đ</strong>
                  </div>
                  <div style={{
                    borderTop: '1px solid rgba(20, 23, 22, 0.2)',
                    paddingTop: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline'
                  }}>
                    <strong style={{ fontSize: '15px' }}>TỔNG CỘNG:</strong>
                    <span style={{
                      fontFamily: 'var(--font-mono, monospace)',
                      fontSize: '22px',
                      fontWeight: '700',
                      color: 'var(--color-racing-green, #073822)'
                    }}>
                      {grandTotal.toLocaleString('vi-VN')} VNĐ
                    </span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px' }}>
                  <EditorialButton
                    variant="outline"
                    onClick={closeBookingModal}
                  >
                    Hủy Bỏ
                  </EditorialButton>
                  <EditorialButton
                    variant="primary"
                    type="submit"
                    disabled={!bookingValidation.isValid}
                  >
                    Xác Nhận Giữ Chỗ & Đặt Sân →
                  </EditorialButton>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* POPUP CHI TIẾT SÂN */}
        <PitchDetailModal
          pitchId={selectedDetailPitchId}
          isOpen={Boolean(selectedDetailPitchId)}
          onClose={() => setSelectedDetailPitchId(null)}
          onBookPitch={() => {
            const p = matrixData.find(item => item.pitch_id === selectedDetailPitchId);
            setSelectedDetailPitchId(null);
            if (p) {
              const firstAvail = p.slots.find(s => s.is_available && !s.is_booked && !s.is_locked);
              if (firstAvail) openBookingModal(p, firstAvail);
            }
          }}
        />

      </main>
    </div>
  );
}

export default CustomerBookingPage;
