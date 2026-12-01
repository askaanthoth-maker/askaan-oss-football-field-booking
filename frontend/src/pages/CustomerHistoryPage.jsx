import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import Navbar from '../components/Navbar';
import VietQRModal from '../components/VietQRModal';
import axiosClient from '../api/axiosClient';
import { useConfirm } from '../context/ConfirmContext';
import { useSocket } from '../context/SocketContext';

function CustomerHistoryPage() {
  const navigate = useNavigate();
  const { confirm, showAlert } = useConfirm();
  const socket = useSocket();
  const customerInfo = JSON.parse(localStorage.getItem('customer_info') || 'null');
  const token = localStorage.getItem('customer_token');

  const [bookings, setBookings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [membershipStatus, setMembershipStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all'); // all, pending, confirmed, checked_in, completed, cancelled
  const [timeFilter, setTimeFilter] = useState('all'); // all, this_week, this_month, last_month, this_year, custom
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Modal xem mã chuyển khoản VietQR
  const [vietQrModal, setVietQrModal] = useState({
    isOpen: false,
    booking: null
  });

  // Modal xem chi tiết đơn đặt (GET /api/bookings/:id)
  const [detailModal, setDetailModal] = useState({
    isOpen: false,
    loading: false,
    data: null
  });

  useEffect(() => {
    if (!token) {
      showAlert({
        title: 'Yêu cầu đăng nhập',
        message: 'Vui lòng đăng nhập tài khoản Khách hàng để xem lịch sử đặt sân của bạn!',
        type: 'warning'
      }).then(() => navigate('/login', { state: { from: '/my-bookings' } }));
      return;
    }
    fetchMyBookings();
    fetchNotifications();
    axiosClient.get('/auth/me', {
      headers: { Authorization: `Bearer ${token}` }
    }).then((res) => {
      if (res.data?.success && res.data.data) {
        setMembershipStatus(res.data.data);
      }
    }).catch(() => {});
  }, [token]);

  // Lắng nghe thông báo đổi lịch & ưu đãi thời gian thực qua Socket.io (ST-34)
  useEffect(() => {
    if (!socket || !token) return;
    const handleRescheduled = (payload) => {
      const myPhone = customerInfo?.phone_number || customerInfo?.phone || '';
      const myId = customerInfo?.id;
      const isMine =
        (myId && payload?.customer_id && Number(payload.customer_id) === Number(myId)) ||
        (myPhone && payload?.customer_phone && String(payload.customer_phone) === String(myPhone));
      if (isMine) {
        fetchMyBookings();
        fetchNotifications();
      }
    };
    socket.on('booking:rescheduled', handleRescheduled);
    return () => {
      socket.off('booking:rescheduled', handleRescheduled);
    };
  }, [socket, token]);

  const fetchNotifications = async () => {
    try {
      const res = await axiosClient.get('/bookings/notifications/my');
      if (res.data?.success) {
        setNotifications(res.data.data || []);
      }
    } catch (_) {}
  };

  const handleMarkNotificationRead = async (notificationId = null) => {
    try {
      await axiosClient.patch('/bookings/notifications/read-all', notificationId ? { notification_id: notificationId } : {});
      if (notificationId) {
        setNotifications(prev => prev.filter(n => n.id !== notificationId));
      } else {
        setNotifications([]);
      }
    } catch (_) {}
  };

  // 1. Lấy danh sách toàn bộ đơn đặt sân của khách (GET /api/bookings/my)
  const fetchMyBookings = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get('/bookings/my');
      if (res.data.success) {
        setBookings(res.data.data || []);
      }
    } catch (err) {
      console.error('Lỗi khi tải lịch sử đặt sân:', err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        showAlert({
          title: 'Hết phiên đăng nhập',
          message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!',
          type: 'warning'
        }).then(() => navigate('/login', { state: { from: '/my-bookings' } }));
      }
    } finally {
      setLoading(false);
    }
  };

  // 2. Lấy chi tiết đơn đặt sân (GET /api/bookings/:id)
  const handleViewDetail = async (bookingId) => {
    try {
      setDetailModal({ isOpen: true, loading: true, data: null });
      const res = await axiosClient.get(`/bookings/${bookingId}`);
      if (res.data.success) {
        setDetailModal({
          isOpen: true,
          loading: false,
          data: res.data.data
        });
      }
    } catch (err) {
      await showAlert({
        title: 'Lỗi tải chi tiết',
        message: err.response?.data?.message || err.message,
        type: 'danger'
      });
      setDetailModal({ isOpen: false, loading: false, data: null });
    }
  };

  // 3. Khách hàng hủy đơn (PATCH /api/bookings/:id/cancel)
  const handleCancelBooking = async (bookingId) => {
    const isConfirm = await confirm({
      title: 'Hủy đơn đặt sân',
      message: `Bạn có chắc chắn muốn hủy đơn đặt sân #${bookingId} này không?\nLưu ý: Hành động này không thể hoàn tác!`,
      type: 'danger',
      confirmText: 'Xác nhận hủy đơn',
      cancelText: 'Giữ lại đơn',
    });
    if (!isConfirm) return;

    try {
      setActionLoading(true);
      const res = await axiosClient.patch(`/bookings/${bookingId}/cancel`);
      if (res.data.success) {
        await showAlert({
          title: 'Đã hủy thành công',
          message: `Đơn đặt sân #${bookingId} đã được hủy bỏ thành công.`,
          type: 'success'
        });
        setDetailModal({ isOpen: false, loading: false, data: null });
        fetchMyBookings();
      }
    } catch (err) {
      await showAlert({
        title: 'Hủy đơn thất bại',
        message: err.response?.data?.message || err.message,
        type: 'danger'
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Helper kiểm tra đơn có nằm trong bộ lọc thời gian đang chọn không (ST-30 / TASK-117)
  const isInTimeRange = (bookingDateStr) => {
    if (timeFilter === 'all') return true;
    const raw = String(bookingDateStr || '').trim();
    const m = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return false;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (timeFilter === 'this_week') {
      const dayOfWeek = today.getDay() === 0 ? 7 : today.getDay(); // T2 = 1 .. CN = 7
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - (dayOfWeek - 1));
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      return d >= startOfWeek && d <= endOfWeek;
    }
    if (timeFilter === 'this_month') {
      return d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth();
    }
    if (timeFilter === 'last_month') {
      const lastMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      return d.getFullYear() === lastMonthDate.getFullYear() && d.getMonth() === lastMonthDate.getMonth();
    }
    if (timeFilter === 'this_year') {
      return d.getFullYear() === today.getFullYear();
    }
    if (timeFilter === 'custom') {
      if (customFrom) {
        const [fy, fm, fd] = customFrom.split('-').map(Number);
        if (d < new Date(fy, fm - 1, fd)) return false;
      }
      if (customTo) {
        const [ty, tm, td] = customTo.split('-').map(Number);
        if (d > new Date(ty, tm - 1, td)) return false;
      }
      return true;
    }
    return true;
  };

  const calcDurationHours = (startStr, endStr) => {
    if (!startStr || !endStr) return 0;
    const [sh, sm] = String(startStr).split(':').map(Number);
    const [eh, em] = String(endStr).split(':').map(Number);
    if (!Number.isFinite(sh) || !Number.isFinite(eh)) return 0;
    const diffMin = (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0));
    return diffMin > 0 ? diffMin / 60 : 0;
  };

  // Danh sách đơn khớp bộ lọc thời gian
  const timeFilteredBookings = bookings.filter(b => isInTimeRange(b.booking_date));

  // Thống kê cá nhân trong khoảng thời gian đang chọn
  const playedBookings = timeFilteredBookings.filter(b => ['checked_in', 'completed'].includes(b.status));
  const spentBookings = timeFilteredBookings.filter(
    b => b.status !== 'cancelled' && (['checked_in', 'completed'].includes(b.status) || b.payment_status === 'paid')
  );
  const totalPitchSpent = spentBookings.reduce((sum, b) => sum + Number(b.pitch_price ?? b.total_price ?? 0), 0);
  const totalServiceSpent = spentBookings.reduce((sum, b) => sum + Number(b.total_service_price || 0), 0);
  const totalSpent = spentBookings.reduce((sum, b) => sum + Number(b.total_price || 0), 0);
  const totalPlayedHours = playedBookings.reduce((sum, b) => sum + calcDurationHours(b.start_time, b.end_time), 0);
  const upcomingCount = timeFilteredBookings.filter(b => ['pending', 'confirmed'].includes(b.status)).length;

  // Lọc tiếp theo trạng thái
  const filteredBookings = timeFilteredBookings.filter(b => {
    if (activeFilter === 'all') return true;
    return b.status === activeFilter;
  });

  // Helper render badge trạng thái Thụy Sĩ phẳng
  const renderStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return (
          <span style={{
            background: '#FFFBEB',
            color: '#B45309',
            padding: '3px 8px',
            borderRadius: '2px',
            fontSize: '11px',
            fontWeight: '700',
            fontFamily: 'var(--font-mono, monospace)',
            border: '1px solid #FDE68A'
          }}>
            ● CHỜ DUYỆT
          </span>
        );
      case 'confirmed':
        return (
          <span style={{
            background: '#ECFDF5',
            color: '#047857',
            padding: '3px 8px',
            borderRadius: '2px',
            fontSize: '11px',
            fontWeight: '700',
            fontFamily: 'var(--font-mono, monospace)',
            border: '1px solid #A7F3D0'
          }}>
            ✓ ĐÃ XÁC NHẬN
          </span>
        );
      case 'checked_in':
        return (
          <span style={{
            background: '#F0FDF4',
            color: '#059669',
            padding: '3px 8px',
            borderRadius: '2px',
            fontSize: '11px',
            fontWeight: '700',
            fontFamily: 'var(--font-mono, monospace)',
            border: '1px solid #86EFAC'
          }}>
            🏃 ĐANG ĐÁ (CHECKED-IN)
          </span>
        );
      case 'completed':
        return (
          <span style={{
            background: '#F8FAFC',
            color: '#334155',
            padding: '3px 8px',
            borderRadius: '2px',
            fontSize: '11px',
            fontWeight: '700',
            fontFamily: 'var(--font-mono, monospace)',
            border: '1px solid #CBD5E1'
          }}>
            🏆 HOÀN TẤT
          </span>
        );
      case 'cancelled':
        return (
          <span style={{
            background: '#FEF2F2',
            color: '#DC2626',
            padding: '3px 8px',
            borderRadius: '2px',
            fontSize: '11px',
            fontWeight: '700',
            fontFamily: 'var(--font-mono, monospace)',
            border: '1px solid #FECACA'
          }}>
            ✕ ĐÃ HỦY
          </span>
        );
      default:
        return (
          <span style={{
            background: '#F1F5F9',
            color: '#64748B',
            padding: '3px 8px',
            borderRadius: '2px',
            fontSize: '11px',
            fontFamily: 'var(--font-mono, monospace)'
          }}>
            {status?.toUpperCase()}
          </span>
        );
    }
  };

  // Helper render badge thanh toán Thụy Sĩ
  const renderPaymentBadge = (paymentStatus) => {
    switch (paymentStatus) {
      case 'paid':
        return (
          <span style={{
            background: '#ECFDF5',
            color: '#047857',
            padding: '2px 8px',
            borderRadius: '2px',
            fontSize: '11px',
            fontWeight: '700',
            fontFamily: 'var(--font-mono, monospace)',
            border: '1px solid #A7F3D0'
          }}>
            ● ĐÃ THANH TOÁN 100%
          </span>
        );
      case 'deposited':
        return (
          <span style={{
            background: '#EFF6FF',
            color: '#1D4ED8',
            padding: '2px 8px',
            borderRadius: '2px',
            fontSize: '11px',
            fontWeight: '700',
            fontFamily: 'var(--font-mono, monospace)',
            border: '1px solid #BFDBFE'
          }}>
            ● ĐÃ ĐẶT CỌC
          </span>
        );
      case 'unpaid':
      default:
        return (
          <span style={{
            background: '#FFFBEB',
            color: '#B45309',
            padding: '2px 8px',
            borderRadius: '2px',
            fontSize: '11px',
            fontWeight: '700',
            fontFamily: 'var(--font-mono, monospace)',
            border: '1px solid #FDE68A'
          }}>
            ○ CHƯA THANH TOÁN
          </span>
        );
    }
  };

  const formatDisplayDate = (dateStr) => {
    if (!dateStr) return '';
    const [yyyy, mm, dd] = dateStr.split('-');
    return `${dd}/${mm}/${yyyy}`;
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#FFFFFF',
      color: '#0F172A',
      fontFamily: 'var(--font-sans, sans-serif)'
    }}>
      <Navbar />

      <main style={{ maxWidth: '1240px', width: '100%', margin: '0 auto', padding: '36px 20px', flex: 1 }}>
        {/* TIÊU ĐỀ & NÚT ĐẶT SÂN NHANH */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '28px',
          flexWrap: 'wrap',
          gap: '16px',
          borderBottom: '1px solid #E2E8F0',
          paddingBottom: '20px'
        }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#ECFDF5',
              color: '#047857',
              border: '1px solid #A7F3D0',
              padding: '3px 8px',
              borderRadius: '2px',
              fontSize: '11px',
              fontWeight: '700',
              fontFamily: 'var(--font-mono, monospace)',
              marginBottom: '8px'
            }}>
              ● DIGITAL MATCH PASS SYSTEM
            </div>
            <h1 style={{ fontSize: '26px', color: '#0A3D24', fontWeight: '900', letterSpacing: '-0.5px', margin: 0 }}>
              Lịch Sử Đặt Sân & Vé Vào Sân
            </h1>
            <p style={{ color: '#64748B', fontSize: '13px', marginTop: '4px', margin: 0 }}>
              Hội viên: <b style={{ color: '#0F172A' }}>{customerInfo?.full_name || 'Quý khách'}</b> ({customerInfo?.phone}) • Xuất trình mã QR khi đến sân để check-in tức thì.
            </p>
          </div>

          <button
            onClick={() => navigate('/booking')}
            style={{
              backgroundColor: '#059669',
              color: '#FFFFFF',
              border: '1px solid #047857',
              padding: '10px 20px',
              borderRadius: '4px',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 2px 6px rgba(5, 150, 105, 0.25)'
            }}
          >
            + Đặt Thêm Ca Mới &rarr;
          </button>
        </div>

        {/* THẺ HẠNG HỘI VIÊN, NGÀY HẾT HẠN & TIẾN ĐỘ GIỮ HẠNG (ST-31) */}
        {membershipStatus && (
          <div style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderLeft: '4px solid #D97706',
            borderRadius: '4px',
            padding: '16px 18px',
            marginBottom: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{
                  fontSize: '12px',
                  fontWeight: '800',
                  padding: '3px 10px',
                  borderRadius: '3px',
                  background: '#FEF3C7',
                  color: '#B45309',
                  border: '1px solid #FDE68A'
                }}>
                  {membershipStatus.membership_tier === 'vip' ? '👑' : membershipStatus.membership_tier === 'gold' ? '🥇' : membershipStatus.membership_tier === 'silver' ? '🥈' : '🟢'}{' '}
                  {membershipStatus.tier_display_name || 'Thành viên Thường'}
                </span>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#059669' }}>
                  Ưu đãi: Giảm {Number(membershipStatus.discount_percent || 0)}% tiền sân
                </span>
              </div>
              {membershipStatus.tier_expires_at ? (
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>
                  ⏳ Hiệu lực đến:{' '}
                  <b style={{ color: '#0F172A' }}>
                    {new Date(membershipStatus.tier_expires_at).toLocaleDateString('vi-VN')}
                  </b>{' '}
                  (còn {membershipStatus.days_remaining ?? 0} ngày)
                </span>
              ) : (
                <span style={{ fontSize: '12px', color: '#64748B' }}>Hạng mặc định không giới hạn thời gian</span>
              )}
            </div>

            {membershipStatus.membership_tier !== 'standard' && Number(membershipStatus.retain_spend || 0) > 0 && (
              <div style={{ marginBottom: membershipStatus.next_tier ? '10px' : '0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px', flexWrap: 'wrap', gap: '6px' }}>
                  <span style={{ fontWeight: '700', color: membershipStatus.is_retained ? '#059669' : '#B45309' }}>
                    {membershipStatus.is_retained
                      ? '✓ ĐÃ ĐẠT CHỈ TIÊU GIỮ HẠNG — Tự động gia hạn chu kỳ mới khi hết hạn!'
                      : `Tiến độ giữ hạng: ${Number(membershipStatus.cycle_spent || 0).toLocaleString('vi-VN')}đ / ${Number(membershipStatus.retain_spend || 0).toLocaleString('vi-VN')}đ (còn thiếu ${Math.max(0, Number(membershipStatus.retain_spend || 0) - Number(membershipStatus.cycle_spent || 0)).toLocaleString('vi-VN')}đ)`}
                  </span>
                  <span style={{ fontWeight: '800', color: '#0F172A' }}>
                    {Math.min(100, Math.round(Number(membershipStatus.retain_progress || 0) * 100))}%
                  </span>
                </div>
                <div style={{ height: '7px', background: '#E2E8F0', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{
                    width: `${Math.min(100, Math.round(Number(membershipStatus.retain_progress || 0) * 100))}%`,
                    height: '100%',
                    background: membershipStatus.is_retained ? '#059669' : '#D97706',
                    transition: 'width 0.3s ease'
                  }} />
                </div>
              </div>
            )}

            {membershipStatus.next_tier && (
              <div style={{ fontSize: '12px', color: '#475569' }}>
                🎯 Mục tiêu lên <b>{membershipStatus.next_tier.display_name}</b> (Giảm {membershipStatus.next_tier.discount_percent}%):{' '}
                <b>{Number(membershipStatus.cycle_spent || 0).toLocaleString('vi-VN')}đ</b> /{' '}
                <b>{Number(membershipStatus.next_tier.min_spend || 0).toLocaleString('vi-VN')}đ</b> trong chu kỳ
              </div>
            )}
          </div>
        )}

        {/* BANNER THÔNG BÁO ĐỔI LỊCH & ƯU ĐÃI TỪ ADMIN (ST-34) */}
        {notifications.length > 0 && (
          <div style={{
            backgroundColor: '#FFFBEB',
            border: '1.5px solid #F59E0B',
            borderRadius: '6px',
            padding: '14px 16px',
            marginBottom: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ fontSize: '13px', fontWeight: 800, color: '#92400E' }}>
                🔔 THÔNG BÁO QUAN TRỌNG TỪ UNILAND SPORT PARK ({notifications.length})
              </div>
              {notifications.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleMarkNotificationRead(null)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '4px',
                    border: '1px solid #D97706',
                    backgroundColor: '#FFFFFF',
                    color: '#B45309',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  ✓ Đã hiểu tất cả
                </button>
              )}
            </div>
            {notifications.map((notif) => (
              <div
                key={notif.id}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #FDE68A',
                  borderRadius: '6px',
                  padding: '10px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '12px',
                  flexWrap: 'wrap'
                }}
              >
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A', marginBottom: '4px' }}>
                    {notif.title}
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#334155', whiteSpace: 'pre-line', lineHeight: '1.55' }}>
                    {notif.message}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleMarkNotificationRead(notif.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '4px',
                    border: 'none',
                    backgroundColor: '#059669',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  ✓ Đã hiểu
                </button>
              </div>
            ))}
          </div>
        )}

        {/* BỘ LỌC THỜI GIAN & THỐNG KÊ CÁ NHÂN KHÁCH HÀNG (ST-30 / TASK-117) */}
        <div style={{
          backgroundColor: '#F8FAFC',
          border: '1px solid #E2E8F0',
          borderRadius: '4px',
          padding: '14px 16px',
          marginBottom: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ fontSize: '12px', fontWeight: '800', color: '#0A3D24', fontFamily: 'var(--font-mono, monospace)', letterSpacing: '0.3px' }}>
              📊 THỐNG KÊ CÁ NHÂN THEO THỜI GIAN
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'this_week', label: 'Tuần này' },
                { id: 'this_month', label: 'Tháng này' },
                { id: 'last_month', label: 'Tháng trước' },
                { id: 'this_year', label: 'Năm nay' },
                { id: 'custom', label: '📅 Tùy chọn ngày' }
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTimeFilter(opt.id)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '4px',
                    border: '1px solid',
                    borderColor: timeFilter === opt.id ? '#047857' : '#CBD5E1',
                    backgroundColor: timeFilter === opt.id ? '#059669' : '#FFFFFF',
                    color: timeFilter === opt.id ? '#FFFFFF' : '#334155',
                    fontSize: '12px',
                    fontWeight: timeFilter === opt.id ? '700' : '600',
                    cursor: 'pointer'
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {timeFilter === 'custom' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', paddingTop: '4px', borderTop: '1px dashed #CBD5E1' }}>
              <label style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>
                Từ ngày:{' '}
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  style={{ padding: '5px 8px', borderRadius: '4px', border: '1px solid #CBD5E1', fontSize: '12px', marginLeft: '4px' }}
                />
              </label>
              <label style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>
                Đến ngày:{' '}
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  style={{ padding: '5px 8px', borderRadius: '4px', border: '1px solid #CBD5E1', fontSize: '12px', marginLeft: '4px' }}
                />
              </label>
              {(customFrom || customTo) && (
                <button
                  type="button"
                  onClick={() => { setCustomFrom(''); setCustomTo(''); }}
                  style={{ padding: '5px 10px', borderRadius: '4px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#64748B', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
                >
                  Xóa lọc ngày
                </button>
              )}
            </div>
          )}
        </div>

        {/* 4 THẺ KPI THỐNG KÊ CÁ NHÂN (1PX SWISS GRID MATRIX) */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1px',
          backgroundColor: '#E2E8F0',
          border: '1px solid #E2E8F0',
          borderRadius: '4px',
          overflow: 'hidden',
          marginBottom: '24px'
        }}>
          <div style={{ backgroundColor: '#FFFFFF', padding: '16px', borderTop: '3px solid #059669' }}>
            <div style={{ fontSize: '11px', color: '#047857', fontWeight: '700', fontFamily: 'var(--font-mono, monospace)' }}>
              ⚽ SỐ TRẬN ĐÃ ĐÁ
            </div>
            <div style={{ fontSize: '26px', fontWeight: '900', fontFamily: 'var(--font-mono, monospace)', color: '#0A3D24', marginTop: '4px' }}>
              {playedBookings.length} <span style={{ fontSize: '13px', fontWeight: '700', color: '#64748B' }}>trận</span>
            </div>
            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
              Tính các trận đã check-in / hoàn tất
            </div>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', padding: '16px', borderTop: '3px solid #D97706' }}>
            <div style={{ fontSize: '11px', color: '#B45309', fontWeight: '700', fontFamily: 'var(--font-mono, monospace)' }}>
              💰 TỔNG TIỀN ĐÃ TIÊU
            </div>
            <div style={{ fontSize: '24px', fontWeight: '900', fontFamily: 'var(--font-mono, monospace)', color: '#B45309', marginTop: '4px' }}>
              {totalSpent.toLocaleString('vi-VN')} đ
            </div>
            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
              Sân: <b>{totalPitchSpent.toLocaleString('vi-VN')}đ</b> • DV: <b>{totalServiceSpent.toLocaleString('vi-VN')}đ</b>
            </div>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', padding: '16px', borderTop: '3px solid #0284C7' }}>
            <div style={{ fontSize: '11px', color: '#0369A1', fontWeight: '700', fontFamily: 'var(--font-mono, monospace)' }}>
              ⏱️ TỔNG GIỜ RA SÂN
            </div>
            <div style={{ fontSize: '26px', fontWeight: '900', fontFamily: 'var(--font-mono, monospace)', color: '#0F172A', marginTop: '4px' }}>
              {Number(totalPlayedHours.toFixed(1))} <span style={{ fontSize: '13px', fontWeight: '700', color: '#64748B' }}>giờ</span>
            </div>
            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
              Thời lượng thi đấu thực tế trong kỳ
            </div>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', padding: '16px', borderTop: '3px solid #64748B' }}>
            <div style={{ fontSize: '11px', color: '#475569', fontWeight: '700', fontFamily: 'var(--font-mono, monospace)' }}>
              🎟️ TỔNG ĐƠN TRONG KỲ
            </div>
            <div style={{ fontSize: '26px', fontWeight: '900', fontFamily: 'var(--font-mono, monospace)', color: '#0F172A', marginTop: '4px' }}>
              {timeFilteredBookings.length}
            </div>
            <div style={{ fontSize: '11px', color: '#059669', fontWeight: '600', marginTop: '4px' }}>
              Sắp đá / Chờ duyệt: {upcomingCount} đơn
            </div>
          </div>
        </div>

        {/* BỘ LỌC THEO TRẠNG THÁI PRECISION TABS */}
        <div style={{
          display: 'flex',
          gap: '6px',
          overflowX: 'auto',
          paddingBottom: '4px',
          marginBottom: '24px'
        }}>
          {[
            { id: 'all', label: `Tất cả (${timeFilteredBookings.length})` },
            { id: 'pending', label: 'Chờ duyệt' },
            { id: 'confirmed', label: 'Đã xác nhận' },
            { id: 'checked_in', label: 'Đang đá' },
            { id: 'completed', label: 'Hoàn tất' },
            { id: 'cancelled', label: 'Đã hủy' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id)}
              style={{
                padding: '6px 14px',
                borderRadius: '4px',
                border: '1px solid',
                borderColor: activeFilter === tab.id ? '#047857' : '#E2E8F0',
                backgroundColor: activeFilter === tab.id ? '#059669' : '#FFFFFF',
                color: activeFilter === tab.id ? '#FFFFFF' : '#475569',
                fontWeight: activeFilter === tab.id ? '700' : '500',
                fontSize: '12px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                boxShadow: activeFilter === tab.id ? '0 1px 3px rgba(5, 150, 105, 0.2)' : 'none'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* DANH SÁCH ĐƠN ĐẶT — DIGITAL MATCH PASS CARDS */}
        {loading ? (
          <div style={{
            textAlign: 'center',
            padding: '48px',
            backgroundColor: '#F8F9FA',
            border: '1px solid #E2E8F0',
            borderRadius: '4px',
            color: '#64748B',
            fontFamily: 'var(--font-mono, monospace)'
          }}>
            Đang tải dữ liệu vé vào sân...
          </div>
        ) : filteredBookings.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '56px 20px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '4px'
          }}>
            <div style={{ fontSize: '32px', marginBottom: '12px' }}>⚽</div>
            <h3 style={{ color: '#0A3D24', fontSize: '18px', fontWeight: '800', marginBottom: '6px' }}>
              Chưa có đơn đặt sân nào
            </h3>
            <p style={{ color: '#64748B', fontSize: '13px', marginBottom: '20px' }}>
              {activeFilter === 'all'
                ? 'Bạn chưa từng đặt sân bóng tại hệ thống. Hãy chọn khung giờ và đặt ngay!'
                : `Không có đơn nào ở trạng thái "${activeFilter}".`}
            </p>
            <button
              onClick={() => navigate('/booking')}
              style={{
                backgroundColor: '#059669',
                color: '#FFFFFF',
                border: 'none',
                padding: '10px 20px',
                borderRadius: '4px',
                fontWeight: '700',
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              Xem Ma Trận Giờ & Đặt Sân Ngay
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {filteredBookings.map(b => {
              const canCancel = ['pending', 'confirmed'].includes(b.status);
              const isConfirmedOrPlaying = ['confirmed', 'checked_in'].includes(b.status);

              return (
                <div
                  key={b.id}
                  className="panel-card booking-card"
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '4px',
                    overflow: 'hidden',
                    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)'
                  }}
                >
                  {/* THANH HEADER VÉ MATCH DAY PASS XANH LỤC SÂN BÓNG BỀ THẾ */}
                  <div style={{
                    backgroundColor: '#0A3D24',
                    color: '#FFFFFF',
                    padding: '10px 20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{
                        fontSize: '11px',
                        fontFamily: 'var(--font-mono, monospace)',
                        fontWeight: '800',
                        letterSpacing: '1px',
                        color: '#A7F3D0'
                      }}>
                        MATCH DAY PASS // #{b.id}
                      </span>
                      {renderStatusBadge(b.status)}
                    </div>
                    <div style={{
                      fontSize: '12px',
                      fontFamily: 'var(--font-mono, monospace)',
                      color: '#E2E8F0'
                    }}>
                      Ngày đá: <b>{formatDisplayDate(b.booking_date)}</b> • Giờ: <b>{b.start_time?.slice(0, 5)} - {b.end_time?.slice(0, 5)}</b>
                    </div>
                  </div>

                  {/* THÂN VÉ THỤY SĨ: CHIA THÀNH 2 CỘT */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                    padding: '20px',
                    gap: '24px',
                    alignItems: 'center'
                  }}>
                    {/* CỘT TRÁI: THÔNG TIN SÂN & GIỜ THI ĐẤU */}
                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                      {b.pitch_avatar && (
                        <img
                          src={b.pitch_avatar}
                          alt={b.pitch_name}
                          style={{
                            width: '84px',
                            height: '84px',
                            borderRadius: '4px',
                            objectFit: 'cover',
                            border: '1px solid #E2E8F0',
                            flexShrink: 0
                          }}
                        />
                      )}
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                          <span style={{
                            backgroundColor: '#ECFDF5',
                            color: '#047857',
                            border: '1px solid #A7F3D0',
                            fontSize: '11px',
                            fontWeight: '700',
                            fontFamily: 'var(--font-mono, monospace)',
                            padding: '1px 6px',
                            borderRadius: '2px'
                          }}>
                            {b.pitch_type}
                          </span>
                          <span style={{ fontSize: '12px', color: '#64748B' }}>
                            {renderPaymentBadge(b.payment_status)}
                          </span>
                        </div>

                        <h3 style={{ margin: '0 0 6px 0', fontSize: '18px', fontWeight: '800', color: '#0F172A' }}>
                          {b.pitch_name}
                        </h3>

                        <div style={{ fontSize: '13px', color: '#475569', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                          <span>Khung giờ: <b style={{ fontFamily: 'var(--font-mono, monospace)', color: '#0F172A' }}>{b.start_time?.slice(0, 5)} - {b.end_time?.slice(0, 5)}</b></span>
                          <span>Tổng tiền: <b style={{ fontFamily: 'var(--font-mono, monospace)', color: '#059669', fontSize: '14px' }}>{Number(b.total_price).toLocaleString('vi-VN')} đ</b></span>
                        </div>
                      </div>
                    </div>

                    {/* CỘT PHẢI: MÃ QR CHECK-IN NHANH & CÁC NÚT THAO TÁC */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      gap: '16px',
                      flexWrap: 'wrap',
                      borderLeft: '1px solid #F1F5F9',
                      paddingLeft: '16px'
                    }}>
                      {/* KHỐI QR CHECK-IN SÂN */}
                      {isConfirmedOrPlaying && (
                        <div style={{
                          textAlign: 'center',
                          backgroundColor: '#FFFFFF',
                          padding: '6px 10px',
                          border: '1px solid #E2E8F0',
                          borderRadius: '4px',
                          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.05)'
                        }}>
                          <QRCodeSVG value={`BOOKING_${b.id}`} size={64} />
                          <div style={{
                            fontSize: '9px',
                            fontWeight: '800',
                            color: '#0A3D24',
                            marginTop: '2px',
                            fontFamily: 'var(--font-mono, monospace)'
                          }}>
                            QR CHECK-IN
                          </div>
                        </div>
                      )}

                      {/* CÁC NÚT THAO TÁC */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '140px' }}>
                        {b.status !== 'cancelled' && b.payment_status !== 'paid' && (
                          <button
                            onClick={() => setVietQrModal({ isOpen: true, booking: b })}
                            style={{
                              fontSize: '12px',
                              padding: '8px 14px',
                              borderRadius: '4px',
                              backgroundColor: '#059669',
                              border: '1px solid #047857',
                              color: '#FFFFFF',
                              fontWeight: '700',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '6px',
                              boxShadow: '0 1px 3px rgba(5, 150, 105, 0.2)'
                            }}
                          >
                            💳 Chuyển Khoản
                          </button>
                        )}

                        <button
                          onClick={() => handleViewDetail(b.id)}
                          style={{
                            fontSize: '12px',
                            padding: '7px 12px',
                            borderRadius: '4px',
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #CBD5E1',
                            color: '#0F172A',
                            fontWeight: '600',
                            cursor: 'pointer'
                          }}
                        >
                          Xem Chi Tiết
                        </button>

                        {canCancel && (
                          <button
                            onClick={() => handleCancelBooking(b.id)}
                            disabled={actionLoading}
                            style={{
                              fontSize: '11px',
                              padding: '5px 10px',
                              borderRadius: '4px',
                              backgroundColor: 'transparent',
                              border: '1px solid #FECACA',
                              color: '#DC2626',
                              fontWeight: '600',
                              cursor: 'pointer'
                            }}
                          >
                            Hủy Đơn
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* MODAL CHI TIẾT ĐƠN ĐẶT SÂN (GET /api/bookings/:id) */}
      {detailModal.isOpen && (
        <div
          className="modal-overlay booking-detail-modal"
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
          }}
        >
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '4px',
            border: '1px solid #CBD5E1',
            borderTop: '4px solid #059669',
            maxWidth: '640px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '24px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px solid #E2E8F0',
              paddingBottom: '14px',
              marginBottom: '18px'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#0A3D24' }}>
                  Chi Tiết Đơn Đặt Sân #{detailModal.data?.id}
                </h3>
                <span style={{ fontSize: '12px', color: '#64748B' }}>
                  Thời điểm tạo: {detailModal.data?.created_at ? new Date(detailModal.data.created_at).toLocaleString('vi-VN') : ''}
                </span>
              </div>
              <button
                onClick={() => setDetailModal({ isOpen: false, loading: false, data: null })}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '22px',
                  color: '#64748B',
                  cursor: 'pointer',
                  padding: '4px 8px'
                }}
              >
                &times;
              </button>
            </div>

            {detailModal.loading || !detailModal.data ? (
              <p style={{ textAlign: 'center', padding: '30px', color: '#64748B', fontFamily: 'var(--font-mono, monospace)' }}>
                Đang tải dữ liệu chi tiết vé...
              </p>
            ) : (
              <div>
                {/* KHỐI TRẠNG THÁI & MÃ QR CHECK-IN */}
                <div style={{
                  display: 'flex',
                  gap: '20px',
                  alignItems: 'center',
                  backgroundColor: '#F8F9FA',
                  padding: '16px',
                  borderRadius: '4px',
                  border: '1px solid #E2E8F0',
                  marginBottom: '18px'
                }}>
                  <div style={{ flex: 1, fontSize: '13px', lineHeight: '1.8' }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                      <span>Trạng thái:</span> {renderStatusBadge(detailModal.data.status)}
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                      <span>Thanh toán:</span> {renderPaymentBadge(detailModal.data.payment_status)}
                    </div>
                    <div>Người nhận sân: <b>{detailModal.data.customer_name}</b> ({detailModal.data.customer_phone})</div>
                  </div>

                  {/* MÃ QR CODE CHO KHÁCH HÀNG CHECK-IN */}
                  {['confirmed', 'checked_in'].includes(detailModal.data.status) && (
                    <div style={{
                      textAlign: 'center',
                      backgroundColor: '#FFFFFF',
                      padding: '10px',
                      borderRadius: '4px',
                      border: '1px solid #CBD5E1'
                    }}>
                      <QRCodeSVG value={`BOOKING_${detailModal.data.id}`} size={90} />
                      <div style={{ fontSize: '10px', fontWeight: '800', color: '#0A3D24', marginTop: '4px', fontFamily: 'var(--font-mono, monospace)' }}>
                        QR CHECK-IN
                      </div>
                    </div>
                  )}
                </div>

                {/* THÔNG TIN SÂN & THỜI GIAN */}
                <div style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '4px',
                  padding: '16px',
                  fontSize: '13px',
                  lineHeight: '1.9',
                  marginBottom: '18px'
                }}>
                  <div style={{ fontWeight: '800', fontSize: '16px', color: '#0A3D24', marginBottom: '4px' }}>
                    ⚽ {detailModal.data.pitch_name} ({detailModal.data.pitch_type})
                  </div>
                  <div>Ngày thi đấu: <b>{formatDisplayDate(detailModal.data.booking_date)}</b></div>
                  <div>Khung giờ bóng lăn: <b style={{ fontFamily: 'var(--font-mono, monospace)' }}>{detailModal.data.start_time?.slice(0, 5)} &rarr; {detailModal.data.end_time?.slice(0, 5)}</b></div>
                  {detailModal.data.note && (
                    <div>Ghi chú: <i>{detailModal.data.note}</i></div>
                  )}
                  <div>Tiền thuê sân: <b style={{ color: '#059669', fontFamily: 'var(--font-mono, monospace)' }}>{Number(detailModal.data.total_price).toLocaleString('vi-VN')} đ</b></div>
                </div>

                {/* DANH SÁCH TIỆN ÍCH / NƯỚC UỐNG ĐÃ SỬ DỤNG */}
                {detailModal.data.services && detailModal.data.services.length > 0 && (
                  <div style={{ marginBottom: '18px' }}>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A', marginBottom: '8px' }}>
                      Tiện ích & Nước uống đi kèm:
                    </div>
                    <div style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '4px',
                      border: '1px solid #E2E8F0',
                      overflow: 'hidden'
                    }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#F8F9FA', borderBottom: '1px solid #E2E8F0', color: '#64748B' }}>
                            <th style={{ textAlign: 'left', padding: '8px 12px' }}>Tên món</th>
                            <th style={{ textAlign: 'center', padding: '8px' }}>SL</th>
                            <th style={{ textAlign: 'right', padding: '8px' }}>Đơn giá</th>
                            <th style={{ textAlign: 'right', padding: '8px 12px' }}>Thành tiền</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detailModal.data.services.map(item => (
                            <tr key={item.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                              <td style={{ padding: '8px 12px', fontWeight: '600' }}>{item.service_name}</td>
                              <td style={{ textAlign: 'center', padding: '8px', fontFamily: 'var(--font-mono, monospace)' }}>x{item.quantity} {item.unit}</td>
                              <td style={{ textAlign: 'right', padding: '8px', fontFamily: 'var(--font-mono, monospace)' }}>{Number(item.unit_price).toLocaleString('vi-VN')} đ</td>
                              <td style={{ textAlign: 'right', padding: '8px 12px', fontWeight: '700', fontFamily: 'var(--font-mono, monospace)', color: '#059669' }}>
                                {Number(item.total_item_price).toLocaleString('vi-VN')} đ
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div style={{
                        textAlign: 'right',
                        padding: '10px 12px',
                        fontSize: '12px',
                        fontWeight: '700',
                        color: '#059669',
                        backgroundColor: '#F8F9FA',
                        borderTop: '1px solid #E2E8F0'
                      }}>
                        Cộng tiền dịch vụ: {Number(detailModal.data.total_service_amount).toLocaleString('vi-VN')} đ
                      </div>
                    </div>
                  </div>
                )}

                {/* TỔNG TIỀN THANH TOÁN TOÀN BỘ */}
                <div style={{
                  backgroundColor: '#ECFDF5',
                  padding: '14px 18px',
                  borderRadius: '4px',
                  border: '1px solid #A7F3D0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '20px'
                }}>
                  <span style={{ fontSize: '13px', fontWeight: '800', color: '#0A3D24' }}>
                    TỔNG THANH TOÁN (SÂN + DỊCH VỤ):
                  </span>
                  <span style={{ fontSize: '20px', fontWeight: '900', fontFamily: 'var(--font-mono, monospace)', color: '#059669' }}>
                    {Number(detailModal.data.final_total_amount || detailModal.data.total_price).toLocaleString('vi-VN')} đ
                  </span>
                </div>

                {/* NÚT THAO TÁC MODAL */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                  {detailModal.data.status !== 'cancelled' && detailModal.data.payment_status !== 'paid' && (
                    <button
                      type="button"
                      onClick={() => setVietQrModal({ isOpen: true, booking: detailModal.data })}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '4px',
                        backgroundColor: '#059669',
                        color: '#FFFFFF',
                        border: '1px solid #047857',
                        fontWeight: '700',
                        fontSize: '13px',
                        cursor: 'pointer'
                      }}
                    >
                      💳 Chuyển Khoản
                    </button>
                  )}
                  {['pending', 'confirmed'].includes(detailModal.data.status) && (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleCancelBooking(detailModal.data.id)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '4px',
                        backgroundColor: 'transparent',
                        border: '1px solid #FECACA',
                        color: '#DC2626',
                        fontWeight: '600',
                        fontSize: '13px',
                        cursor: 'pointer'
                      }}
                    >
                      ✕ Hủy Đơn Đặt Này
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDetailModal({ isOpen: false, loading: false, data: null })}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '4px',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #CBD5E1',
                      color: '#0F172A',
                      fontWeight: '600',
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    Đóng
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL MÃ VIETQR CHUYỂN KHOẢN */}
      <VietQRModal
        isOpen={vietQrModal.isOpen}
        onClose={() => setVietQrModal({ isOpen: false, booking: null })}
        booking={vietQrModal.booking}
      />
    </div>
  );
}

export default CustomerHistoryPage;
