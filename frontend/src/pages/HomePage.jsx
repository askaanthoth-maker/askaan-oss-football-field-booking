import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import PitchDetailModal from '../components/PitchDetailModal';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import axiosClient from '../api/axiosClient';
import { useConfirm } from '../context/ConfirmContext';
import { useSocket } from '../context/SocketContext';

const EVENT_TYPE_BADGES = {
  event: { label: '🎉 SỰ KIỆN', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  tournament: { label: '🏆 GIẢI ĐẤU', bg: '#fef3c7', color: '#b45309', border: '#fde68a' },
  promotion: { label: '🎁 KHUYẾN MÃI', bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
  maintenance: { label: '🔧 BẢO TRÌ', bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
  notice: { label: '📢 THÔNG BÁO', bg: '#f1f5f9', color: '#334155', border: '#cbd5e1' }
};

function resolveEventImage(url) {
  if (!url) return null;
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) return url;
  const apiBase = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '' : 'http://localhost:5000/api');
  const origin = apiBase.replace(/\/api\/?$/, '');
  return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
}

function HomePage() {
  const navigate = useNavigate();
  const { showAlert } = useConfirm();
  const { on, off } = useSocket();

  // Dữ liệu sân, địa chỉ cụm sân, sự kiện và dịch vụ
  const [pitches, setPitches] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedEventModal, setSelectedEventModal] = useState(null);
  const [venueInfo, setVenueInfo] = useState({ address: '', google_maps_url: '' });
  const [selectedPitchDetailId, setSelectedPitchDetailId] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Trạng thái đăng nhập của khách hàng và quản lý/nhân viên
  const [customer, setCustomer] = useState(null);
  const [adminOrStaff, setAdminOrStaff] = useState(null);

  // Trạng thái form xác thực tại trang chủ
  const [authMode, setAuthMode] = useState('login'); // 'login' hoặc 'register'
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [serviceTab, setServiceTab] = useState('all');

  useEffect(() => {
    // Kiểm tra session hiện tại
    const savedUser = localStorage.getItem('user');
    const savedCustomer = localStorage.getItem('customer_info');

    let u = null;
    let c = null;
    try { if (savedUser) u = JSON.parse(savedUser); } catch (e) {}
    try { if (savedCustomer) c = JSON.parse(savedCustomer); } catch (e) {}

    if (u && (u.role === 'admin' || u.role === 'staff')) {
      setAdminOrStaff(u);
      setCustomer(null);
    } else {
      setAdminOrStaff(null);
      setCustomer(c || (u && u.role === 'customer' ? u : null));
    }

    fetchData();
  }, []);

  // Đồng bộ sự kiện Real-time khi Admin đăng / sửa / ẩn sự kiện (ST-38)
  useEffect(() => {
    const handleEventsUpdated = () => {
      axiosClient.get('/events').then((res) => {
        if (res.data?.success) setEvents(res.data.data || []);
      }).catch(() => {});
    };
    on('events:updated', handleEventsUpdated);
    return () => off('events:updated', handleEventsUpdated);
  }, [on, off]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resPitches, resServices, resEvents] = await Promise.all([
        axiosClient.get('/pitches'),
        axiosClient.get('/services'),
        axiosClient.get('/events').catch(() => ({ data: { success: false, data: [] } }))
      ]);

      if (resPitches.data.success) {
        setPitches(resPitches.data.data);
        if (resPitches.data.venue) {
          setVenueInfo(resPitches.data.venue);
        }
      }
      if (resServices.data.success) setServices(resServices.data.data);
      if (resEvents.data?.success) setEvents(resEvents.data.data || []);
    } catch (err) {
      console.error('Lỗi tải dữ liệu trang chủ:', err);
    } finally {
      setLoading(false);
    }
  };

  // Xử lý gửi form Đăng nhập Nhanh Thông Minh / Đăng ký trực tiếp trên Trang Chủ
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      if (authMode === 'login') {
        const accountInput = phone.trim();
        const res = await axiosClient.post('/auth/customer/login', {
          phone: accountInput,
          username: accountInput,
          password: password.trim()
        });

        if (res.data.success) {
          const { token, role, user, customer: custData } = res.data.data;
          const resolvedUser = user || custData || {};
          const resolvedRole = role || resolvedUser.role || 'customer';

          // Đồng bộ phiên làm việc đầy đủ vào LocalStorage
          localStorage.setItem('token', token);
          localStorage.setItem('customer_token', token);
          localStorage.setItem('user', JSON.stringify(resolvedUser));
          localStorage.setItem('customer_info', JSON.stringify(custData || resolvedUser));

          // Phân luồng điều hướng theo vai trò (Role-based Routing)
          if (resolvedRole === 'admin') {
            await showAlert({
              title: 'Đăng nhập thành công',
              message: `Chào mừng Quản trị viên ${resolvedUser.full_name || resolvedUser.username || ''}! Đang chuyển hướng sang trang Quản trị...`,
              type: 'success'
            });
            navigate('/admin');
            return;
          } else if (resolvedRole === 'staff') {
            await showAlert({
              title: 'Đăng nhập thành công',
              message: `Chào mừng Nhân viên ${resolvedUser.full_name || resolvedUser.username || ''}! Đang chuyển hướng sang Bàn Lễ Tân...`,
              type: 'success'
            });
            navigate('/staff');
            return;
          }

          // Đối với khách hàng: hiển thị thông báo và cập nhật thẻ thông tin trên trang chủ
          setCustomer(custData || resolvedUser);
          setAdminOrStaff(null);
          setPhone('');
          setPassword('');
          await showAlert({
            title: 'Thành công',
            message: `Đăng nhập thành công! Chào mừng ${(custData || resolvedUser).full_name || 'bạn'} quay trở lại.`,
            type: 'success'
          });
        }
      } else {
        const res = await axiosClient.post('/auth/customer/register', {
          phone: phone.trim(),
          password: password.trim(),
          full_name: fullName.trim()
        });

        if (res.data.success) {
          const { token, customer: newCust } = res.data.data;
          localStorage.setItem('token', token);
          localStorage.setItem('customer_token', token);
          localStorage.setItem('user', JSON.stringify(newCust));
          localStorage.setItem('customer_info', JSON.stringify(newCust));
          setCustomer(newCust);
          setAdminOrStaff(null);
          setPhone('');
          setPassword('');
          setFullName('');
          await showAlert({
            title: 'Thành công',
            message: 'Đăng ký tài khoản thành công! Bạn có thể đặt sân ngay.',
            type: 'success'
          });
        }
      }
    } catch (err) {
      setAuthError(err.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('customer_token');
    localStorage.removeItem('user');
    localStorage.removeItem('customer_info');
    setCustomer(null);
    setAdminOrStaff(null);
  };

  const handleBookingRedirect = async (pitchId = null) => {
    const token = localStorage.getItem('token') || localStorage.getItem('customer_token');
    if (!token) {
      await showAlert({
        title: 'Yêu cầu đăng nhập',
        message: 'Vui lòng đăng nhập hoặc tạo tài khoản ở khung bên cạnh trước khi đặt sân!',
        type: 'warning'
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (pitchId) {
      navigate(`/booking?pitchId=${pitchId}`);
    } else {
      navigate('/booking');
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#FFFFFF', color: '#0F172A', fontFamily: 'var(--font-sans, sans-serif)' }}>
      <Navbar />

      {/* HERO SECTION: CỔNG THÔNG TIN SÂN BÓNG THỤY SĨ (SPEED & PRECISION) */}
      <section style={{
        backgroundColor: '#F8F9FA',
        borderBottom: '1px solid #E2E8F0',
        padding: '50px 24px'
      }}>
        <div style={{
          maxWidth: '1240px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '40px',
          alignItems: 'center'
        }}>
          
          {/* CỘT TRÁI: GIỚI THIỆU HỆ THỐNG */}
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#ECFDF5',
              color: '#059669',
              border: '1px solid rgba(5, 150, 105, 0.2)',
              padding: '4px 10px',
              borderRadius: '2px',
              fontSize: '11px',
              fontWeight: '700',
              fontFamily: 'var(--font-mono, monospace)',
              letterSpacing: '0.5px',
              marginBottom: '16px'
            }}>
              ● TIÊU CHUẨN FIFA PRO • LIVE 24/7
            </div>

            <h1 style={{
              fontSize: '38px',
              fontWeight: '800',
              letterSpacing: '-1px',
              lineHeight: '1.15',
              color: '#0F172A',
              marginBottom: '14px'
            }}>
              Đặt Sân Bóng <span style={{ color: '#059669' }}>Nhanh Chóng</span> & Chuẩn Xác
            </h1>

            <p style={{
              fontSize: '15px',
              color: '#475569',
              lineHeight: '1.6',
              marginBottom: '28px',
              maxWidth: '540px'
            }}>
              Mặt cỏ Monofilament chống trượt êm chân, hệ thống đèn LED cao cấp 500 Lux không lóa mắt. Kiểm tra khung giờ trống và đặt lịch giữ chỗ trong 10 giây.
            </p>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '28px' }}>
              <button
                onClick={() => handleBookingRedirect()}
                style={{
                  backgroundColor: '#059669',
                  color: '#FFFFFF',
                  padding: '12px 26px',
                  fontSize: '14px',
                  fontWeight: '700',
                  borderRadius: '4px',
                  border: '1px solid #047857',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(5, 150, 105, 0.3)'
                }}
              >
                Xem Lịch & Đặt Sân Ngay &rarr;
              </button>

              <button
                onClick={() => navigate('/matchmaking')}
                style={{
                  backgroundColor: '#FFFFFF',
                  color: '#0F172A',
                  padding: '12px 20px',
                  fontSize: '14px',
                  fontWeight: '600',
                  borderRadius: '4px',
                  border: '1px solid #CBD5E1',
                  cursor: 'pointer'
                }}
              >
                Tìm Đối Thủ Ghép Kèo
              </button>
            </div>

            {/* ĐỊA CHỈ CỤM SÂN & CHỈ ĐƯỜNG GOOGLE MAPS (ST-25) */}
            {venueInfo?.address && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderLeft: '3px solid #059669',
                borderRadius: '4px',
                padding: '10px 14px',
                marginBottom: '18px'
              }}>
                <div style={{ fontSize: '13px', color: '#0F172A', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>📍</span>
                  <span>{venueInfo.address}</span>
                </div>
                {venueInfo.google_maps_url && (
                  <a
                    href={venueInfo.google_maps_url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      fontSize: '12px',
                      fontWeight: '700',
                      color: '#059669',
                      textDecoration: 'none',
                      padding: '4px 10px',
                      backgroundColor: '#ECFDF5',
                      border: '1px solid #A7F3D0',
                      borderRadius: '4px',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    🗺️ Chỉ đường Google Maps →
                  </a>
                )}
              </div>
            )}

            {/* THANH CHỈ SỐ THỂ THAO XANH LỤC SÂN CỎ */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '12px',
              borderTop: '1px solid #E2E8F0',
              paddingTop: '20px'
            }}>
              <div>
                <div style={{ fontSize: '18px', fontWeight: '900', fontFamily: 'var(--font-mono, monospace)', color: '#059669' }}>
                  100%
                </div>
                <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>
                  Cỏ FIFA Pro
                </div>
              </div>
              <div>
                <div style={{ fontSize: '18px', fontWeight: '900', fontFamily: 'var(--font-mono, monospace)', color: '#059669' }}>
                  500 Lux
                </div>
                <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>
                  Đèn LED Chống Lóa
                </div>
              </div>
              <div>
                <div style={{ fontSize: '18px', fontWeight: '900', fontFamily: 'var(--font-mono, monospace)', color: '#059669' }}>
                  10s
                </div>
                <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>
                  Giữ Chỗ Realtime
                </div>
              </div>
            </div>
          </div>

          {/* CỘT PHẢI: KHUNG ĐĂNG NHẬP / TÀI KHOẢN PHẲNG THỤY SĨ */}
          <div style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '4px',
            padding: '24px',
            maxWidth: '440px',
            width: '100%',
            margin: '0 auto',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)'
          }}>
            {adminOrStaff ? (
              // BẢNG ĐIỀU HÀNH CHO ADMIN / STAFF
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  borderBottom: '1px solid #E2E8F0',
                  paddingBottom: '14px',
                  marginBottom: '16px'
                }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '4px',
                    backgroundColor: adminOrStaff.role === 'admin' ? '#FEF3C7' : '#F1F5F9',
                    color: adminOrStaff.role === 'admin' ? '#B45309' : '#0F172A',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '800',
                    fontSize: '16px'
                  }}>
                    {adminOrStaff.role === 'admin' ? 'ADM' : 'STF'}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A' }}>
                      {adminOrStaff.full_name || adminOrStaff.username}
                    </h3>
                    <span style={{ fontSize: '12px', color: '#64748B', fontFamily: 'var(--font-mono, monospace)' }}>
                      Quyền: {adminOrStaff.role.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {adminOrStaff.role === 'admin' && (
                    <button
                      onClick={() => navigate('/admin')}
                      style={{
                        width: '100%',
                        backgroundColor: '#0F172A',
                        color: '#FFFFFF',
                        padding: '10px',
                        borderRadius: '4px',
                        border: 'none',
                        fontWeight: '600',
                        fontSize: '13px'
                      }}
                    >
                      Bảng Quản Trị Hệ Thống &rarr;
                    </button>
                  )}
                  <button
                    onClick={() => navigate('/staff')}
                    style={{
                      width: '100%',
                      backgroundColor: '#F8F9FA',
                      color: '#0F172A',
                      padding: '10px',
                      borderRadius: '4px',
                      border: '1px solid #CBD5E1',
                      fontWeight: '600',
                      fontSize: '13px'
                    }}
                  >
                    Bàn Lễ Tân & Điều Sân &rarr;
                  </button>
                  <button
                    onClick={handleLogout}
                    style={{
                      width: '100%',
                      backgroundColor: 'transparent',
                      color: '#DC2626',
                      padding: '8px',
                      borderRadius: '4px',
                      border: 'none',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}
                  >
                    Đăng Xuất Tài Khoản
                  </button>
                </div>
              </div>
            ) : customer ? (
              // THẺ HỘI VIÊN KHÁCH HÀNG
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  borderBottom: '1px solid #E2E8F0',
                  paddingBottom: '14px',
                  marginBottom: '16px'
                }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '4px',
                    backgroundColor: '#ECFDF5',
                    color: '#059669',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '800'
                  }}>
                    FC
                  </div>
                  <div>
                    <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A' }}>
                      {customer.full_name}
                    </h3>
                    <span style={{ fontSize: '12px', color: '#64748B', fontFamily: 'var(--font-mono, monospace)' }}>
                      SĐT: {customer.phone}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <button
                    onClick={() => handleBookingRedirect()}
                    style={{
                      width: '100%',
                      backgroundColor: '#059669',
                      color: '#FFFFFF',
                      padding: '11px',
                      borderRadius: '4px',
                      border: 'none',
                      fontWeight: '700',
                      fontSize: '13px'
                    }}
                  >
                    Vào Bảng Đặt Sân Ngay &rarr;
                  </button>
                  <button
                    onClick={() => navigate('/my-bookings')}
                    style={{
                      width: '100%',
                      backgroundColor: '#F8F9FA',
                      color: '#0F172A',
                      padding: '10px',
                      borderRadius: '4px',
                      border: '1px solid #CBD5E1',
                      fontWeight: '600',
                      fontSize: '13px'
                    }}
                  >
                    Xem Thẻ Vé Đã Đặt
                  </button>
                  <button
                    onClick={handleLogout}
                    style={{
                      width: '100%',
                      backgroundColor: 'transparent',
                      color: '#DC2626',
                      padding: '8px',
                      borderRadius: '4px',
                      border: 'none',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}
                  >
                    Đăng Xuất
                  </button>
                </div>
              </div>
            ) : (
              // FORM ĐĂNG NHẬP / ĐĂNG KÝ PHẲNG THỤY SĨ
              <div>
                {/* 2 TAB LỰA CHỌN PHẲNG */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '1px',
                  backgroundColor: '#E2E8F0',
                  border: '1px solid #E2E8F0',
                  borderRadius: '4px',
                  overflow: 'hidden',
                  marginBottom: '18px'
                }}>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('login'); setAuthError(''); }}
                    style={{
                      backgroundColor: authMode === 'login' ? '#FFFFFF' : '#F8F9FA',
                      color: authMode === 'login' ? '#0F172A' : '#64748B',
                      fontWeight: authMode === 'login' ? '700' : '500',
                      padding: '8px',
                      border: 'none',
                      borderRadius: 0,
                      fontSize: '13px'
                    }}
                  >
                    Đăng Nhập
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('register'); setAuthError(''); }}
                    style={{
                      backgroundColor: authMode === 'register' ? '#FFFFFF' : '#F8F9FA',
                      color: authMode === 'register' ? '#0F172A' : '#64748B',
                      fontWeight: authMode === 'register' ? '700' : '500',
                      padding: '8px',
                      border: 'none',
                      borderRadius: 0,
                      fontSize: '13px'
                    }}
                  >
                    Đăng Ký
                  </button>
                </div>

                {authError && (
                  <div style={{
                    backgroundColor: '#FEF2F2',
                    border: '1px solid #FEE2E2',
                    color: '#DC2626',
                    padding: '8px 12px',
                    borderRadius: '4px',
                    fontSize: '12px',
                    marginBottom: '12px'
                  }}>
                    {authError}
                  </div>
                )}

                <form onSubmit={handleAuthSubmit}>
                  {authMode === 'register' && (
                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#475569', marginBottom: '4px' }}>
                        Họ và tên:
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ví dụ: Nguyễn Văn An"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        style={{ width: '100%', boxSizing: 'border-box' }}
                      />
                    </div>
                  )}

                  <div style={{ marginBottom: '12px' }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#475569', marginBottom: '4px' }}>
                      {authMode === 'login' ? 'Số điện thoại hoặc Username:' : 'Số điện thoại:'}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="0987654321..."
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      style={{ width: '100%', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>
                        Mật khẩu:
                      </label>
                      {authMode === 'login' && (
                        <button
                          type="button"
                          onClick={() => setShowForgotModal(true)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#059669',
                            fontSize: '11px',
                            fontWeight: '600',
                            padding: 0,
                            cursor: 'pointer'
                          }}
                        >
                          Quên mật khẩu?
                        </button>
                      )}
                    </div>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={{ width: '100%', boxSizing: 'border-box' }}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    style={{
                      width: '100%',
                      backgroundColor: '#059669',
                      color: '#FFFFFF',
                      padding: '11px',
                      borderRadius: '4px',
                      border: 'none',
                      fontWeight: '700',
                      fontSize: '13px',
                      cursor: authLoading ? 'not-allowed' : 'pointer',
                      opacity: authLoading ? 0.7 : 1
                    }}
                  >
                    {authLoading ? 'Đang xác thực...' : authMode === 'login' ? 'Đăng Nhập Ngay' : 'Xác Nhận Đăng Ký'}
                  </button>
                </form>
              </div>
            )}
          </div>

        </div>
      </section>

      {/* DANH SÁCH CỤM SÂN (SWISS PITCH GRID) */}
      <main style={{ maxWidth: '1240px', width: '100%', margin: '0 auto', padding: '44px 24px', flex: 1 }}>
        {/* SỰ KIỆN & THÔNG BÁO MỚI NHẤT TỪ ADMIN (ST-38) */}
        {events.length > 0 && (
          <section style={{ marginBottom: '42px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px', marginBottom: '18px' }}>
              <div>
                <h2 style={{ fontSize: '22px', fontWeight: '800', letterSpacing: '-0.4px', color: '#0F172A', margin: 0 }}>
                  📢 Sự Kiện &amp; Thông Báo Mới Nhất
                </h2>
                <p style={{ color: '#64748B', fontSize: '13px', margin: '4px 0 0 0' }}>
                  Cập nhật giải đấu, chương trình ưu đãi và thông báo vận hành từ Uniland Sport Park.
                </p>
              </div>
              <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono, monospace)', color: '#D97706', fontWeight: '700' }}>
                ● {events.length} THÔNG BÁO ĐANG MỞ
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
              {events.map((ev) => {
                const badge = EVENT_TYPE_BADGES[ev.event_type] || EVENT_TYPE_BADGES.event;
                const imgSrc = resolveEventImage(ev.image_url);
                return (
                  <div
                    key={ev.id}
                    onClick={() => setSelectedEventModal(ev)}
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: Number(ev.is_pinned) === 1 ? '1.5px solid #F59E0B' : '1px solid #E2E8F0',
                      borderRadius: '6px',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      transition: 'transform 0.15s ease, box-shadow 0.15s ease'
                    }}
                  >
                    {imgSrc && (
                      <div style={{ height: '148px', width: '100%', overflow: 'hidden', background: '#f1f5f9' }}>
                        <img src={imgSrc} alt={ev.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                    )}
                    <div style={{ padding: '14px 16px', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '10.5px',
                          fontWeight: 800,
                          background: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.border}`
                        }}>
                          {Number(ev.is_pinned) === 1 ? '📌 ' : ''}{badge.label}
                        </span>
                        {(ev.start_date || ev.end_date) && (
                          <span style={{ fontSize: '11px', color: '#64748B', fontFamily: 'var(--font-mono, monospace)' }}>
                            📅 {ev.start_date || '...'} → {ev.end_date || '...'}
                          </span>
                        )}
                      </div>
                      <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#0F172A', lineHeight: '1.35' }}>
                        {ev.title}
                      </h3>
                      <p style={{
                        margin: 0,
                        fontSize: '12.5px',
                        color: '#475569',
                        lineHeight: '1.5',
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}>
                        {ev.content}
                      </p>
                      <div style={{ marginTop: 'auto', paddingTop: '6px', fontSize: '12px', fontWeight: 700, color: '#059669' }}>
                        Xem chi tiết &rarr;
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: '1px solid #E2E8F0', paddingBottom: '14px', marginBottom: '24px' }}>
          <div>
            <h2 style={{ fontSize: '24px', fontWeight: '800', letterSpacing: '-0.5px', color: '#0F172A', margin: 0 }}>
              Danh Mục Sân Bóng
            </h2>
            <p style={{ color: '#64748B', fontSize: '13px', margin: '4px 0 0 0' }}>
              Toàn bộ cụm sân được bảo dưỡng cỏ nhân tạo và dàn đèn định kỳ hàng tuần.
            </p>
          </div>
          <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono, monospace)', color: '#059669', fontWeight: '700' }}>
            ● {pitches.length} CỤM SÂN KHẢ DỤNG
          </span>
        </div>

        {loading ? (
          <p style={{ textAlign: 'center', padding: '40px', color: '#64748B', fontFamily: 'var(--font-mono, monospace)' }}>
            Đang tải dữ liệu cụm sân...
          </p>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '20px'
          }}>
            {pitches.map(p => (
              <div
                key={p.id}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderTop: '3px solid #059669',
                  borderRadius: '4px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)'
                }}
              >
                <div style={{ position: 'relative', width: '100%', height: '170px', backgroundColor: '#F1F5F9' }}>
                  <img
                    src={p.avatar_url}
                    alt={p.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <span style={{
                    position: 'absolute',
                    top: '10px',
                    left: '10px',
                    backgroundColor: '#ECFDF5',
                    color: '#047857',
                    border: '1px solid #A7F3D0',
                    fontSize: '11px',
                    fontWeight: '800',
                    fontFamily: 'var(--font-mono, monospace)',
                    padding: '2px 8px',
                    borderRadius: '2px'
                  }}>
                    ● {p.type}
                  </span>
                </div>

                <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <h3 style={{ fontSize: '17px', fontWeight: '800', color: '#0F172A', marginBottom: '6px' }}>
                      {p.name}
                    </h3>
                    <div style={{
                      fontFamily: 'var(--font-mono, monospace)',
                      fontSize: '16px',
                      fontWeight: '700',
                      color: '#059669',
                      marginBottom: '8px'
                    }}>
                      {Number(p.price_default).toLocaleString('vi-VN')} đ
                      <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 'normal' }}> / ca</span>
                    </div>

                    <div
                      onClick={() => setSelectedPitchDetailId(p.id)}
                      style={{ fontSize: '12px', color: '#64748B', marginBottom: '14px', cursor: 'pointer' }}
                    >
                      ⭐ {p.average_rating} ({p.total_reviews} đánh giá) • <span style={{ color: '#0F172A', textDecoration: 'underline' }}>Xem thông số</span>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedPitchDetailId(p.id)}
                      style={{
                        backgroundColor: '#F8F9FA',
                        color: '#0F172A',
                        border: '1px solid #E2E8F0',
                        padding: '9px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: '600'
                      }}
                    >
                      Chi Tiết
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBookingRedirect(p.id)}
                      style={{
                        backgroundColor: '#059669',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: '9px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: '700'
                      }}
                    >
                      Đặt Sân
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* QUẦY DỊCH VỤ & TIỆN ÍCH THỂ THAO ĐA DẠNG */}
        <section style={{ marginTop: '56px' }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '4px',
            padding: '24px'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '14px',
              borderBottom: '1px solid #E2E8F0',
              paddingBottom: '16px',
              marginBottom: '18px'
            }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0F172A', margin: 0 }}>
                  Bảng Giá Dịch Vụ & Tiện Ích Tại Sân
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748B' }}>
                  Nước uống bù khoáng, áo bib thi đấu và dịch vụ tổ chức giải đấu.
                </p>
              </div>

              {/* TABS LỌC THỤY SĨ */}
              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: `Tất Cả (${services.length})` },
                  { id: 'rental', label: 'Dụng Cụ Thuê' },
                  { id: 'fnb', label: 'Ăn Uống' },
                  { id: 'medical', label: 'Y Tế' },
                  { id: 'event', label: 'Trọng Tài' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setServiceTab(tab.id)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '4px',
                      border: '1px solid',
                      borderColor: serviceTab === tab.id ? '#047857' : '#E2E8F0',
                      backgroundColor: serviceTab === tab.id ? '#059669' : '#FFFFFF',
                      color: serviceTab === tab.id ? '#FFFFFF' : '#475569',
                      fontWeight: serviceTab === tab.id ? '700' : '500',
                      fontSize: '12px',
                      boxShadow: serviceTab === tab.id ? '0 2px 4px rgba(5, 150, 105, 0.2)' : 'none'
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F8F9FA', borderBottom: '1px solid #E2E8F0', textAlign: 'left' }}>
                    <th style={{ padding: '10px 14px', fontWeight: '700', color: '#0F172A' }}>Dịch Vụ</th>
                    <th style={{ padding: '10px 14px', fontWeight: '700', color: '#0F172A' }}>Phân Loại</th>
                    <th style={{ padding: '10px 14px', fontWeight: '700', color: '#0F172A' }}>Đơn Vị</th>
                    <th style={{ padding: '10px 14px', fontWeight: '700', color: '#0F172A' }}>Đơn Giá Niêm Yết</th>
                  </tr>
                </thead>
                <tbody>
                  {services
                    .filter(s => {
                      const cat = String(s.category || '').trim().toLowerCase();
                      if (serviceTab === 'all') return true;
                      if (serviceTab === 'fnb') return ['fnb', 'drink', 'beverage', 'food', 'snack'].includes(cat);
                      if (serviceTab === 'rental') return ['rental', 'equipment', 'gear', 'accessory'].includes(cat);
                      if (serviceTab === 'medical') return ['medical', 'health'].includes(cat);
                      if (serviceTab === 'event') return ['event', 'referee', 'media', 'tournament'].includes(cat);
                      return cat === serviceTab;
                    })
                    .map(s => {
                      const cat = String(s.category || '').trim().toLowerCase();
                      let catBadge = { bg: '#f1f5f9', color: '#475569', label: '📦 Dịch Vụ Khác' };
                      if (['rental', 'equipment', 'gear', 'accessory'].includes(cat)) {
                        catBadge = { bg: '#e0e7ff', color: '#3730a3', label: '🎽 Dụng Cụ Cho Thuê' };
                      } else if (['fnb', 'drink', 'beverage', 'food', 'snack'].includes(cat)) {
                        catBadge = { bg: '#ecfdf5', color: '#065f46', label: '🥤 Ăn Uống & Giải Khát' };
                      } else if (['medical', 'health'].includes(cat)) {
                        catBadge = { bg: '#fef2f2', color: '#991b1b', label: '🩹 Y Tế & Chăm Sóc' };
                      } else if (['event', 'referee', 'media', 'tournament'].includes(cat)) {
                        catBadge = { bg: '#fef3c7', color: '#92400e', label: '🏆 Trọng Tài & Sự Kiện' };
                      }
                      return (
                        <tr key={s.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px 14px', fontWeight: '600' }}>{s.name}</td>
                          <td style={{ padding: '12px 14px' }}>
                            <span style={{ background: catBadge.bg, color: catBadge.color, padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '700', whiteSpace: 'nowrap' }}>
                              {catBadge.label}
                            </span>
                          </td>
                          <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono, monospace)' }}>{s.unit}</td>
                          <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono, monospace)', fontWeight: '700', color: '#059669' }}>
                            {Number(s.price).toLocaleString('vi-VN')} đ
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER TỐI GIẢN */}
      <footer style={{
        backgroundColor: '#F8F9FA',
        borderTop: '1px solid #E2E8F0',
        padding: '24px',
        textAlign: 'center',
        fontSize: '12px',
        color: '#64748B'
      }}>
        <div style={{ fontWeight: '700', color: '#0F172A', marginBottom: '4px' }}>
          UNILAND SPORT PARK — HỆ THỐNG ĐẶT SÂN TIÊU CHUẨN FIFA
        </div>
        <div>Nền tảng công nghệ quản lý sân bóng đá thông minh thế hệ mới</div>
      </footer>

      {/* MODAL XEM CHI TIẾT SỰ KIỆN (ST-38) */}
      {selectedEventModal && (() => {
        const badge = EVENT_TYPE_BADGES[selectedEventModal.event_type] || EVENT_TYPE_BADGES.event;
        const imgSrc = resolveEventImage(selectedEventModal.image_url);
        return (
          <div className="modal-overlay" onClick={() => setSelectedEventModal(null)} style={{ zIndex: 1100 }}>
            <div
              className="modal-box"
              style={{ maxWidth: '620px', maxHeight: '90vh', overflowY: 'auto' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <span style={{
                  padding: '3px 10px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: 800,
                  background: badge.bg,
                  color: badge.color,
                  border: `1px solid ${badge.border}`
                }}>
                  {Number(selectedEventModal.is_pinned) === 1 ? '📌 ' : ''}{badge.label}
                </span>
                <button className="btn-close" onClick={() => setSelectedEventModal(null)}>&times;</button>
              </div>
              {imgSrc && (
                <img
                  src={imgSrc}
                  alt={selectedEventModal.title}
                  style={{ width: '100%', maxHeight: '260px', objectFit: 'cover', borderRadius: '6px', marginBottom: '14px' }}
                />
              )}
              <h3 style={{ margin: '0 0 8px 0', fontSize: '19px', fontWeight: 800, color: '#0F172A' }}>
                {selectedEventModal.title}
              </h3>
              {(selectedEventModal.start_date || selectedEventModal.end_date) && (
                <div style={{ fontSize: '12px', color: '#64748B', marginBottom: '12px', fontFamily: 'var(--font-mono, monospace)' }}>
                  📅 Thời gian áp dụng: <b>{selectedEventModal.start_date || '...'}</b> → <b>{selectedEventModal.end_date || 'Không giới hạn'}</b>
                </div>
              )}
              <div style={{ fontSize: '13.5px', color: '#334155', lineHeight: '1.7', whiteSpace: 'pre-line', background: '#F8FAFC', padding: '14px', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
                {selectedEventModal.content}
              </div>
              <div className="modal-actions" style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button className="btn-action-primary" onClick={() => { setSelectedEventModal(null); handleBookingRedirect(); }}>
                  ⚽ Đặt Sân Ngay
                </button>
                <button className="btn-secondary" onClick={() => setSelectedEventModal(null)}>
                  Đóng
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* POPUP XEM CHI TIẾT SÂN */}
      <PitchDetailModal
        pitchId={selectedPitchDetailId}
        isOpen={Boolean(selectedPitchDetailId)}
        onClose={() => setSelectedPitchDetailId(null)}
        onBookPitch={(id) => handleBookingRedirect(id)}
      />

      {/* MODAL QUÊN MẬT KHẨU OTP */}
      <ForgotPasswordModal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        onSuccess={() => {
          showAlert({
            title: 'Mật Khẩu Đã Cập Nhật',
            message: 'Mật khẩu mới đã được lưu thành công! Bạn có thể đăng nhập ngay.',
            type: 'success'
          });
        }}
      />
    </div>
  );
}

export default HomePage;
