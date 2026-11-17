import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import PitchDetailModal from '../components/PitchDetailModal';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import axiosClient from '../api/axiosClient';
import { useConfirm } from '../context/ConfirmContext';
import EditorialBadge from '../components/common/EditorialBadge';
import EditorialButton from '../components/common/EditorialButton';

function HomePage() {
  const navigate = useNavigate();
  const { showAlert } = useConfirm();

  // Dữ liệu sân và dịch vụ
  const [pitches, setPitches] = useState([]);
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

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resPitches, resServices] = await Promise.all([
        axiosClient.get('/pitches'),
        axiosClient.get('/services')
      ]);

      if (resPitches.data.success) setPitches(resPitches.data.data);
      if (resServices.data.success) setServices(resServices.data.data);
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
            message: `Đăng nhập thành công! Chào mừng ${(custData || resolvedUser).full_name || 'bạn'} quay trở lại câu lạc bộ.`,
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
            message: 'Đăng ký tài khoản thành công! Bạn có thể chọn sân và giữ chỗ ngay.',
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
        message: 'Vui lòng đăng nhập hoặc tạo tài khoản ở khung Sổ Đăng Ký bên cạnh trước khi đặt sân!',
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

  // Helper chuyển đổi số La Mã cho các sân (I, II, III, IV...)
  const toRoman = (num) => {
    const romanMap = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    return romanMap[num - 1] || num;
  };

  return (
    <div style={{ backgroundColor: 'var(--color-paper-base, #F6F4EE)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      {/* ════════════════════════════════════════════════════════════════════
          HERO SECTION: TRANG BÌA ẤN BẢN "THE GREEN TURF GAZETTE"
          ════════════════════════════════════════════════════════════════════ */}
      <section style={{
        borderBottom: '3px double var(--color-carbon-ink, #141716)',
        backgroundColor: '#F9F8F3',
        padding: '48px 24px'
      }}>
        <div style={{
          maxWidth: '1360px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.4fr) minmax(360px, 1fr)',
          gap: '48px',
          alignItems: 'start'
        }}>

          {/* CỘT TRÁI: BÀI BÁO TRANG BÌA & TIÊU ĐỀ ẤN PHẨM */}
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              borderBottom: '1px solid var(--color-carbon-ink, #141716)',
              paddingBottom: '4px',
              marginBottom: '16px'
            }}>
              <span style={{
                fontFamily: 'var(--font-mono, monospace)',
                fontSize: '11px',
                letterSpacing: '1.5px',
                color: 'var(--color-racing-green, #073822)',
                fontWeight: '700',
                textTransform: 'uppercase'
              }}>
                CHUYÊN MỤC ĐẶC BIỆT • TIÊU CHUẨN FIFA PRO 2026
              </span>
            </div>

            <h1 style={{
              fontFamily: 'var(--font-editorial, serif)',
              fontSize: '44px',
              lineHeight: '1.12',
              fontWeight: '700',
              color: 'var(--color-carbon-ink, #141716)',
              letterSpacing: '-0.5px',
              marginBottom: '18px'
            }}>
              Khung Giờ Vàng Chiều Tối: Nơi Những Trận Derby Sân 7 Được Khởi Xướng
            </h1>

            <div style={{
              borderLeft: '3px solid var(--color-trophy-gold, #C28E25)',
              paddingLeft: '16px',
              marginBottom: '26px'
            }}>
              <p style={{
                fontSize: '16px',
                lineHeight: '1.65',
                color: '#2A2E2C',
                fontStyle: 'italic'
              }}>
                Mặt cỏ Monofilament êm chân đạt chuẩn thi đấu, dàn đèn cao áp 500 Lux không gây lóa mắt, phục vụ đầy đủ nước khoáng bù điện giải và áo tập phân đội tại quầy. Giữ chỗ an toàn trong 5 phút để bảo toàn khung giờ vàng cho đội bóng của bạn.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
              <EditorialButton
                variant="primary"
                onClick={() => handleBookingRedirect()}
                style={{ fontSize: '17px', padding: '12px 28px' }}
              >
                ⚽ Mở Lịch Đấu & Đặt Sân Ngay →
              </EditorialButton>

              <EditorialButton
                variant="outline"
                onClick={() => {
                  const el = document.getElementById('pitch-catalog');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                📜 Xem Toàn Bộ Cụm Sân
              </EditorialButton>
            </div>
          </div>

          {/* CỘT PHẢI: KHUNG ĐĂNG KÝ / ĐĂNG NHẬP DẠNG SỔ ĐĂNG KÝ HỘI VIÊN */}
          <div style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid var(--color-carbon-ink, #141716)',
            borderRadius: 'var(--radius-xs, 2px)',
            padding: '28px',
            boxShadow: 'var(--shadow-ticket, 6px 6px 0px #141716)'
          }}>

            {adminOrStaff ? (
              // BẢNG THÔNG TIN QUẢN TRỊ VIÊN / NHÂN VIÊN
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  display: 'inline-block',
                  border: '1px solid var(--color-carbon-ink, #141716)',
                  backgroundColor: adminOrStaff.role === 'admin' ? '#FEF3C7' : '#E8F2EC',
                  padding: '6px 14px',
                  borderRadius: '2px',
                  fontFamily: 'var(--font-mono, monospace)',
                  fontSize: '12px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  marginBottom: '12px'
                }}>
                  {adminOrStaff.role === 'admin' ? '🛡️ BAN QUẢN TRỊ' : '📋 NHÂN VIÊN TRỰC BAN'}
                </div>

                <h3 style={{
                  fontFamily: 'var(--font-editorial, serif)',
                  fontSize: '24px',
                  fontWeight: '700',
                  color: 'var(--color-carbon-ink, #141716)',
                  marginBottom: '4px'
                }}>
                  Kính chào, {adminOrStaff.full_name || adminOrStaff.username}!
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--color-ink-muted, #636664)', marginBottom: '22px' }}>
                  Phiên trực ban: <b>{adminOrStaff.username}</b>
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {adminOrStaff.role === 'admin' && (
                    <EditorialButton
                      variant="gold"
                      fullWidth
                      onClick={() => navigate('/admin')}
                    >
                      ⚙️ Vào Phòng Điều Hành Quản Trị
                    </EditorialButton>
                  )}
                  <EditorialButton
                    variant="primary"
                    fullWidth
                    onClick={() => navigate('/staff')}
                  >
                    📋 Vào Bàn Lễ Tân & Quét Vé
                  </EditorialButton>
                  <EditorialButton
                    variant="outline"
                    fullWidth
                    onClick={handleLogout}
                    style={{ color: 'var(--color-crimson-red, #9E1B32)' }}
                  >
                    Đăng Xuất Phiên Trực Ban
                  </EditorialButton>
                </div>
              </div>
            ) : customer ? (
              // BẢNG THẺ HỘI VIÊN ĐÃ ĐĂNG NHẬP
              <div>
                <div style={{
                  borderBottom: '2px dashed var(--color-carbon-ink, #141716)',
                  paddingBottom: '14px',
                  marginBottom: '16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono, monospace)', color: 'var(--color-ink-muted, #636664)' }}>
                      CLUB MEMBER PASS
                    </div>
                    <div style={{ fontFamily: 'var(--font-editorial, serif)', fontSize: '20px', fontWeight: '700', color: 'var(--color-racing-green, #073822)' }}>
                      HỘI VIÊN CHÍNH THỨC
                    </div>
                  </div>
                  <span className="club-stamp">OFFICIAL</span>
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--color-ink-muted, #636664)' }}>Họ và tên cầu thủ:</div>
                  <div style={{ fontFamily: 'var(--font-editorial, serif)', fontSize: '22px', fontWeight: '700' }}>
                    {customer.full_name}
                  </div>
                  <div style={{ fontSize: '13px', fontFamily: 'var(--font-mono, monospace)', color: '#444', marginTop: '4px' }}>
                    SĐT: <strong>{customer.phone}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <EditorialButton
                    variant="primary"
                    fullWidth
                    onClick={() => handleBookingRedirect()}
                  >
                    ⚽ Chọn Ca & Đặt Sân Ngay
                  </EditorialButton>
                  <EditorialButton
                    variant="outline"
                    fullWidth
                    onClick={() => navigate('/my-bookings')}
                  >
                    🎫 Xem Bộ Sưu Tập Vé Của Tôi
                  </EditorialButton>
                  <button
                    onClick={handleLogout}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--color-crimson-red, #9E1B32)',
                      fontSize: '12px',
                      textDecoration: 'underline',
                      marginTop: '6px',
                      cursor: 'pointer'
                    }}
                  >
                    Đăng xuất khỏi tài khoản
                  </button>
                </div>
              </div>
            ) : (
              // FORM SỔ ĐĂNG KÝ HỘI VIÊN (CHƯA ĐĂNG NHẬP)
              <div>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  border: '1px solid var(--color-carbon-ink, #141716)',
                  borderRadius: '2px',
                  marginBottom: '18px',
                  overflow: 'hidden'
                }}>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('login'); setAuthError(''); }}
                    style={{
                      padding: '8px',
                      border: 'none',
                      backgroundColor: authMode === 'login' ? 'var(--color-racing-green, #073822)' : '#FFFFFF',
                      color: authMode === 'login' ? '#FFFFFF' : 'var(--color-carbon-ink, #141716)',
                      fontFamily: 'var(--font-editorial, serif)',
                      fontSize: '15px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    Đăng Nhập
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('register'); setAuthError(''); }}
                    style={{
                      padding: '8px',
                      border: 'none',
                      backgroundColor: authMode === 'register' ? 'var(--color-racing-green, #073822)' : '#FFFFFF',
                      color: authMode === 'register' ? '#FFFFFF' : 'var(--color-carbon-ink, #141716)',
                      fontFamily: 'var(--font-editorial, serif)',
                      fontSize: '15px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      borderLeft: '1px solid var(--color-carbon-ink, #141716)'
                    }}
                  >
                    Gia Nhập
                  </button>
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <h3 style={{
                    fontFamily: 'var(--font-editorial, serif)',
                    fontSize: '22px',
                    fontWeight: '700',
                    color: 'var(--color-racing-green, #073822)'
                  }}>
                    {authMode === 'login' ? 'Sổ Đăng Nhập Hội Viên' : 'Đăng Ký Thành Viên Mới'}
                  </h3>
                  <p style={{ fontSize: '12px', color: 'var(--color-ink-muted, #636664)', marginTop: '2px' }}>
                    {authMode === 'login'
                      ? 'Dành cho Cầu thủ, Huấn luyện viên & Ban quản trị'
                      : 'Đăng ký trong 10 giây để giữ khung giờ vàng'}
                  </p>
                </div>

                {authError && (
                  <div style={{
                    backgroundColor: '#FEE2E2',
                    border: '1px solid var(--color-crimson-red, #9E1B32)',
                    color: 'var(--color-crimson-red, #9E1B32)',
                    padding: '8px 12px',
                    fontSize: '12px',
                    borderRadius: '2px',
                    marginBottom: '14px'
                  }}>
                    {authError}
                  </div>
                )}

                <form onSubmit={handleAuthSubmit}>
                  {authMode === 'register' && (
                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px' }}>
                        Họ và tên cầu thủ:
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ví dụ: Nguyễn Văn Hải"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        style={{ width: '100%' }}
                      />
                    </div>
                  )}

                  <div style={{ marginBottom: '12px' }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px' }}>
                      {authMode === 'login' ? 'Số điện thoại hoặc Tài khoản:' : 'Số điện thoại:'}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={authMode === 'login' ? '0987654321 hoặc tên tài khoản...' : 'Ví dụ: 0987654321'}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      style={{ width: '100%' }}
                    />
                  </div>

                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <label style={{ fontSize: '12px', fontWeight: '700' }}>Mật khẩu:</label>
                      {authMode === 'login' && (
                        <button
                          type="button"
                          onClick={() => setShowForgotModal(true)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--color-racing-green, #073822)',
                            fontSize: '11px',
                            fontWeight: '700',
                            textDecoration: 'underline',
                            cursor: 'pointer',
                            padding: 0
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
                      style={{ width: '100%' }}
                    />
                  </div>

                  <EditorialButton
                    variant="primary"
                    type="submit"
                    fullWidth
                    disabled={authLoading}
                  >
                    {authLoading ? 'Đang xác thực...' : authMode === 'login' ? 'Đăng Nhập Ngay →' : 'Xác Nhận Đăng Ký →'}
                  </EditorialButton>
                </form>
              </div>
            )}
          </div>

        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          DANH MỤC CỤM SÂN: GAZETTE PITCH SHEET (ĐÁNH SỐ LA MÃ I, II, III)
          ════════════════════════════════════════════════════════════════════ */}
      <main id="pitch-catalog" style={{ maxWidth: '1360px', width: '100%', margin: '0 auto', padding: '50px 24px', flex: 1 }}>
        <div style={{
          borderBottom: '3px double var(--color-carbon-ink, #141716)',
          paddingBottom: '16px',
          marginBottom: '36px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div>
            <div style={{
              fontFamily: 'var(--font-mono, monospace)',
              fontSize: '11px',
              letterSpacing: '1px',
              textTransform: 'uppercase',
              color: 'var(--color-ink-muted, #636664)'
            }}>
              MỤC LỤC SÂN BÃI THI ĐẤU
            </div>
            <h2 style={{
              fontFamily: 'var(--font-editorial, serif)',
              fontSize: '36px',
              fontWeight: '700',
              color: 'var(--color-carbon-ink, #141716)',
              margin: '4px 0 0 0'
            }}>
              Danh Mục Cụm Sân Bóng Đá Tiêu Chuẩn
            </h2>
          </div>

          <div style={{ fontSize: '13px', color: 'var(--color-ink-muted, #636664)', fontStyle: 'italic' }}>
            Tổng số: <strong>{pitches.length} sân thi đấu</strong> sẵn sàng đón các đội bóng
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 0', fontFamily: 'var(--font-editorial, serif)', fontSize: '20px' }}>
            Đang tải dữ liệu cụm sân từ sổ lưu trữ...
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
            gap: '28px'
          }}>
            {pitches.map((p, idx) => (
              <div
                key={p.id}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--color-carbon-ink, #141716)',
                  borderRadius: 'var(--radius-xs, 2px)',
                  boxShadow: 'var(--shadow-card, 4px 4px 0px rgba(20, 23, 22, 0.12))',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden'
                }}
              >
                {/* ẢNH SÂN VỚI TỈ LỆ 16:9 */}
                <div style={{ position: 'relative', width: '100%', height: '210px', backgroundColor: '#073822' }}>
                  <img
                    src={p.avatar_url}
                    alt={p.name}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block'
                    }}
                  />
                  <div style={{
                    position: 'absolute',
                    top: '12px',
                    left: '12px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid var(--color-carbon-ink, #141716)',
                    padding: '3px 8px',
                    fontFamily: 'var(--font-mono, monospace)',
                    fontSize: '11px',
                    fontWeight: '700'
                  }}>
                    SÂN {toRoman(idx + 1)}
                  </div>
                  <div style={{
                    position: 'absolute',
                    bottom: '12px',
                    right: '12px'
                  }}>
                    <EditorialBadge type="available">
                      {p.type}
                    </EditorialBadge>
                  </div>
                </div>

                {/* THÂN THẺ SÂN */}
                <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{
                    fontFamily: 'var(--font-editorial, serif)',
                    fontSize: '24px',
                    fontWeight: '700',
                    color: 'var(--color-carbon-ink, #141716)',
                    margin: '0 0 8px 0'
                  }}>
                    {p.name}
                  </h3>

                  <div style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: '6px',
                    marginBottom: '12px'
                  }}>
                    <span style={{
                      fontFamily: 'var(--font-mono, monospace)',
                      fontSize: '20px',
                      fontWeight: '700',
                      color: 'var(--color-racing-green, #073822)'
                    }}>
                      {Number(p.price_default).toLocaleString('vi-VN')} VNĐ
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--color-ink-muted, #636664)' }}>
                      / ca đá tiêu chuẩn
                    </span>
                  </div>

                  <div
                    onClick={() => setSelectedPitchDetailId(p.id)}
                    style={{
                      fontSize: '13px',
                      color: 'var(--color-ink-muted, #636664)',
                      marginBottom: '20px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <span>⭐ {p.average_rating} ({p.total_reviews} lượt đánh giá)</span>
                    <span>•</span>
                    <span style={{ color: 'var(--color-racing-green, #073822)', textDecoration: 'underline', fontWeight: '600' }}>
                      Xem chi tiết sân
                    </span>
                  </div>

                  {/* NÚT THAO TÁC CỦA THẺ SÂN */}
                  <div style={{ marginTop: 'auto', display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '10px' }}>
                    <EditorialButton
                      variant="outline"
                      onClick={() => setSelectedPitchDetailId(p.id)}
                      style={{ fontSize: '13px', padding: '8px' }}
                    >
                      🔍 Xem Ảnh Sân
                    </EditorialButton>
                    <EditorialButton
                      variant="primary"
                      onClick={() => handleBookingRedirect(p.id)}
                      style={{ fontSize: '13px', padding: '8px' }}
                    >
                      ⚽ Đặt Sân Này →
                    </EditorialButton>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════
            BẢNG KÊ TIẾP TẾ PHÒNG THAY ĐỒ: LOCKER ROOM SUPPLIES LEDGER
            ════════════════════════════════════════════════════════════════════ */}
        <section style={{ marginTop: '60px' }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid var(--color-carbon-ink, #141716)',
            borderRadius: 'var(--radius-xs, 2px)',
            padding: '28px',
            boxShadow: 'var(--shadow-card, 4px 4px 0px rgba(20, 23, 22, 0.12))'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '16px',
              borderBottom: '2px dashed var(--color-carbon-ink, #141716)',
              paddingBottom: '16px',
              marginBottom: '20px'
            }}>
              <div>
                <h3 style={{
                  fontFamily: 'var(--font-editorial, serif)',
                  fontSize: '26px',
                  fontWeight: '700',
                  color: 'var(--color-racing-green, #073822)',
                  margin: '0 0 4px 0'
                }}>
                  🥤 Bảng Kê Tiếp Tế Phòng Thay Đồ & Tiện Ích Sân Cỏ
                </h3>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-ink-muted, #636664)', fontStyle: 'italic' }}>
                  Phục vụ đầy đủ nước khoáng, trang thiết bị thi đấu, áo bib chia đội và dịch vụ trọng tài chuyên nghiệp.
                </p>
              </div>

              {/* CÁC TAB LỌC PHONG CÁCH TEM BÁO */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: `Tất Cả (${services.length})` },
                  { id: 'rental', label: '🎽 Dụng Cụ Thuê' },
                  { id: 'fnb', label: '🥤 Nước Giải Khát' },
                  { id: 'medical', label: '🩹 Y Tế Sân Cỏ' },
                  { id: 'event', label: '🏆 Trọng Tài & Sự Kiện' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setServiceTab(tab.id)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '2px',
                      border: '1px solid var(--color-carbon-ink, #141716)',
                      backgroundColor: serviceTab === tab.id ? 'var(--color-racing-green, #073822)' : '#FFFFFF',
                      color: serviceTab === tab.id ? '#FFFFFF' : 'var(--color-carbon-ink, #141716)',
                      fontFamily: 'var(--font-editorial, serif)',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      boxShadow: serviceTab === tab.id ? '2px 2px 0px var(--color-carbon-ink, #141716)' : 'none'
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* BẢNG DỮ LIỆU KẺ MỰC CHUẨN ẤN PHẨM */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                textAlign: 'left',
                fontSize: '14px'
              }}>
                <thead>
                  <tr style={{
                    borderBottom: '2px solid var(--color-carbon-ink, #141716)',
                    backgroundColor: '#FAF9F5',
                    fontFamily: 'var(--font-mono, monospace)',
                    fontSize: '12px',
                    textTransform: 'uppercase'
                  }}>
                    <th style={{ padding: '12px 14px' }}>Tên Dịch Vụ / Tiện Ích</th>
                    <th style={{ padding: '12px 14px' }}>Phân Loại</th>
                    <th style={{ padding: '12px 14px' }}>Đơn Vị Tính</th>
                    <th style={{ padding: '12px 14px' }}>Đơn Giá Niêm Yết</th>
                  </tr>
                </thead>
                <tbody>
                  {services
                    .filter(s => {
                      if (serviceTab === 'all') return true;
                      if (serviceTab === 'fnb') return s.category === 'fnb' || s.category === 'drink' || s.category === 'snack';
                      return s.category === serviceTab;
                    })
                    .map(s => (
                      <tr key={s.id} style={{ borderBottom: '1px solid rgba(20, 23, 22, 0.1)' }}>
                        <td style={{ padding: '12px 14px', fontWeight: '700' }}>{s.name}</td>
                        <td style={{ padding: '12px 14px' }}>
                          {s.category === 'rental' && <EditorialBadge type="available">🎽 Dụng Cụ Thuê</EditorialBadge>}
                          {(s.category === 'fnb' || s.category === 'drink' || s.category === 'snack') && (
                            <EditorialBadge type="available">🥤 Ăn Uống & Giải Khát</EditorialBadge>
                          )}
                          {s.category === 'medical' && <EditorialBadge type="danger">🩹 Y Tế Sân Cỏ</EditorialBadge>}
                          {s.category === 'event' && <EditorialBadge type="gold">🏆 Trọng Tài & Sự Kiện</EditorialBadge>}
                          {!['rental', 'fnb', 'drink', 'snack', 'medical', 'event'].includes(s.category) && (
                            <span style={{ fontSize: '12px', color: '#666' }}>{s.category}</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono, monospace)' }}>
                          <code>{s.unit}</code>
                        </td>
                        <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono, monospace)', fontWeight: '700', color: 'var(--color-racing-green, #073822)' }}>
                          {Number(s.price).toLocaleString('vi-VN')} VNĐ
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      {/* ════════════════════════════════════════════════════════════════════
          FOOTER: DẤU ẤN CÂU LẠC BỘ BÓNG ĐÁ TRUYỀN THỐNG
          ════════════════════════════════════════════════════════════════════ */}
      <footer style={{
        backgroundColor: '#052A19',
        color: '#E8F2EC',
        borderTop: '3px double var(--color-carbon-ink, #141716)',
        padding: '36px 24px',
        textAlign: 'center'
      }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{
            fontFamily: 'var(--font-editorial, serif)',
            fontSize: '24px',
            fontWeight: '700',
            letterSpacing: '1px',
            color: '#FFFFFF',
            marginBottom: '8px'
          }}>
            SÂN BÓNG XANH FOOTBALL CLUB • TIÊU CHUẨN 2026
          </div>
          <p style={{ fontSize: '13px', color: '#9FB5A9', maxWidth: '600px', margin: '0 auto 16px auto', lineHeight: '1.6' }}>
            Hệ thống sân cỏ nhân tạo cao cấp phục vụ cộng đồng bóng đá phong trào. Hoạt động 06:00 đến 23:00 tất cả các ngày trong tuần.
          </p>
          <div style={{
            fontFamily: 'var(--font-mono, monospace)',
            fontSize: '11px',
            letterSpacing: '1px',
            color: 'var(--color-trophy-gold, #C28E25)'
          }}>
            © 2026 SÂN BÓNG XANH. ALL RIGHTS RESERVED. POWERED BY EDITORIAL FOOTBALL CLUB ENGINE.
          </div>
        </div>
      </footer>

      {/* POPUP XEM CHI TIẾT SÂN, ẢNH GÓC SÂN & ĐÁNH GIÁ */}
      <PitchDetailModal
        pitchId={selectedPitchDetailId}
        isOpen={Boolean(selectedPitchDetailId)}
        onClose={() => setSelectedPitchDetailId(null)}
        onBookPitch={(id) => handleBookingRedirect(id)}
      />

      {/* MODAL QUÊN MẬT KHẨU BẰNG MÃ OTP (PHASE 13) */}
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
