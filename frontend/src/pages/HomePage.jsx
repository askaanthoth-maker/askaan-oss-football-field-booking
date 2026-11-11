import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import PitchDetailModal from '../components/PitchDetailModal';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import axiosClient from '../api/axiosClient';
import { useConfirm } from '../context/ConfirmContext';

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
      // Cuộn lên đầu trang tới khung đăng nhập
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
    <div className="app-container">
      <Navbar />

      {/* HERO BANNER KÈM KHUNG ĐĂNG KÝ / ĐĂNG NHẬP TRỰC TIẾP */}
      <section style={{
        background: 'linear-gradient(rgba(6, 78, 59, 0.92), rgba(6, 78, 59, 0.96)), url("https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=1600") center/cover no-repeat',
        color: '#ffffff',
        padding: '50px 20px',
        borderBottom: '1px solid #047857'
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '40px',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          
          {/* CỘT TRÁI: GIỚI THIỆU SÂN BÓNG */}
          <div style={{ flex: '1 1 500px' }}>
            <span style={{
              background: 'rgba(52, 211, 153, 0.2)',
              color: '#34d399',
              padding: '6px 14px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 'bold',
              textTransform: 'uppercase'
            }}>
              Hệ Thống Sân Bóng Tiêu Chuẩn 2026
            </span>
            <h1 style={{ fontSize: '38px', fontWeight: '900', margin: '18px 0 14px 0', lineHeight: '1.2' }}>
              Đặt Sân Bóng Nhanh Chóng & Chuyên Nghiệp
            </h1>
            <p style={{ fontSize: '15px', color: '#cbd5e1', marginBottom: '24px', lineHeight: '1.6' }}>
              Mặt cỏ nhân tạo êm chân, dàn đèn LED không lóa, có phục vụ đầy đủ nước uống và áo tập tại quầy. Đăng nhập ngay để giữ khung giờ vàng cho đội bóng của bạn!
            </p>

            <button
              onClick={() => handleBookingRedirect()}
              style={{
                backgroundColor: '#10b981',
                color: 'white',
                padding: '12px 28px',
                fontSize: '15px',
                borderRadius: '8px',
                fontWeight: 'bold',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
              }}
            >
              ⚽ Xem Lịch & Đặt Sân Ngay &rarr;
            </button>
          </div>

          {/* CỘT PHẢI: KHUNG ĐĂNG KÝ / ĐĂNG NHẬP HOẶC THẺ THÀNH VIÊN */}
          <div style={{
            flex: '0 1 420px',
            width: '100%',
            background: '#ffffff',
            borderRadius: '16px',
            padding: '28px',
            color: '#1e293b',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)'
          }}>
            {adminOrStaff ? (
              // NẾU LÀ QUẢN TRỊ VIÊN HOẶC NHÂN VIÊN
              <div style={{ textAlign: 'center', padding: '10px 0' }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  background: adminOrStaff.role === 'admin' ? '#fef3c7' : '#e0e7ff',
                  color: adminOrStaff.role === 'admin' ? '#b45309' : '#4338ca',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '28px',
                  margin: '0 auto 14px auto'
                }}>
                  {adminOrStaff.role === 'admin' ? '🛡️' : '🖥️'}
                </div>
                <h3 style={{ color: '#064e3b', fontSize: '20px', marginBottom: '4px' }}>
                  Xin chào, {adminOrStaff.full_name || adminOrStaff.username}!
                </h3>
                <p style={{ color: '#64748b', fontSize: '13px', marginBottom: '20px' }}>
                  Tài khoản: <b>{adminOrStaff.username}</b> ({adminOrStaff.role === 'admin' ? 'Quản Trị Viên' : 'Nhân Viên Trực Ban'})
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {adminOrStaff.role === 'admin' && (
                    <button
                      onClick={() => navigate('/admin')}
                      className="btn-action-primary"
                      style={{ width: '100%', padding: '12px' }}
                    >
                      ⚙️ Vào Trang Quản Trị Hệ Thống
                    </button>
                  )}
                  <button
                    onClick={() => navigate('/staff')}
                    className={adminOrStaff.role === 'staff' ? "btn-action-primary" : "btn-info"}
                    style={{ width: '100%', padding: '12px', borderRadius: '8px', fontSize: '14px', fontWeight: 'bold' }}
                  >
                    📋 Vào Bàn Lễ Tân Trực Ca
                  </button>
                  <button
                    onClick={handleLogout}
                    style={{
                      background: '#f1f5f9',
                      color: '#ef4444',
                      padding: '10px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 'bold'
                    }}
                  >
                    Đăng Xuất Khỏi Tài Khoản
                  </button>
                </div>
              </div>
            ) : customer ? (
              // NẾU ĐÃ ĐĂNG NHẬP: HIỂN THỊ THÔNG TIN KHÁCH
              <div style={{ textAlign: 'center', padding: '10px 0' }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  background: '#ecfdf5',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '28px',
                  margin: '0 auto 14px auto'
                }}>
                  ⚽
                </div>
                <h3 style={{ color: '#064e3b', fontSize: '20px', marginBottom: '4px' }}>
                  Xin chào, {customer.full_name}!
                </h3>
                <p style={{ color: '#64748b', fontSize: '13px', marginBottom: '20px' }}>
                  Số điện thoại: <b>{customer.phone}</b>
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <button
                    onClick={() => handleBookingRedirect()}
                    className="btn-action-primary"
                    style={{ width: '100%', padding: '12px' }}
                  >
                    ⚽ Vào Trang Chọn Ca Đặt Sân
                  </button>
                  <button
                    onClick={() => navigate('/my-bookings')}
                    className="btn-info"
                    style={{ width: '100%', padding: '11px', borderRadius: '8px', fontSize: '14px', fontWeight: 'bold' }}
                  >
                    📋 Xem Lịch Sử Đơn Đặt Của Tôi
                  </button>
                  <button
                    onClick={handleLogout}
                    style={{
                      background: '#f1f5f9',
                      color: '#ef4444',
                      padding: '10px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 'bold'
                    }}
                  >
                    Đăng Xuất Khỏi Tài Khoản
                  </button>
                </div>
              </div>
            ) : (
              // NẾU CHƯA ĐĂNG NHẬP: FORM ĐĂNG NHẬP / ĐĂNG KÝ
              <div>
                {/* TAB CHUYỂN ĐỔI GIỮA ĐĂNG NHẬP VÀ ĐĂNG KÝ */}
                <div style={{
                  display: 'flex',
                  background: '#f1f5f9',
                  padding: '4px',
                  borderRadius: '10px',
                  marginBottom: '20px'
                }}>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('login'); setAuthError(''); }}
                    style={{
                      flex: 1,
                      padding: '8px',
                      borderRadius: '8px',
                      background: authMode === 'login' ? '#ffffff' : 'transparent',
                      color: authMode === 'login' ? '#064e3b' : '#64748b',
                      fontWeight: authMode === 'login' ? 'bold' : 'normal',
                      boxShadow: authMode === 'login' ? '0 2px 4px rgba(0,0,0,0.06)' : 'none'
                    }}
                  >
                    Đăng Nhập
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('register'); setAuthError(''); }}
                    style={{
                      flex: 1,
                      padding: '8px',
                      borderRadius: '8px',
                      background: authMode === 'register' ? '#ffffff' : 'transparent',
                      color: authMode === 'register' ? '#064e3b' : '#64748b',
                      fontWeight: authMode === 'register' ? 'bold' : 'normal',
                      boxShadow: authMode === 'register' ? '0 2px 4px rgba(0,0,0,0.06)' : 'none'
                    }}
                  >
                    Tạo Tài Khoản
                  </button>
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <h3 style={{ fontSize: '18px', color: '#064e3b', fontWeight: 'bold' }}>
                    {authMode === 'login' ? 'Đăng Nhập Nhanh Thông Minh' : 'Đăng Ký Thành Viên Mới'}
                  </h3>
                  <p style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                    {authMode === 'login'
                      ? 'Hỗ trợ cả Khách hàng (SĐT) & Quản lý/Nhân viên'
                      : 'Đăng ký trong 10 giây để nhận ưu đãi và giữ sân'}
                  </p>
                </div>

                {authError && <div className="error-alert">{authError}</div>}

                <form onSubmit={handleAuthSubmit}>
                  {authMode === 'register' && (
                    <div className="form-group" style={{ marginBottom: '12px' }}>
                      <label style={{ fontSize: '12px' }}>Họ và tên của bạn:</label>
                      <input
                        type="text"
                        required
                        placeholder="Ví dụ: Lê Văn Nam"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        style={{ padding: '8px 12px' }}
                      />
                    </div>
                  )}

                  <div className="form-group" style={{ marginBottom: '12px' }}>
                    <label style={{ fontSize: '12px' }}>
                      {authMode === 'login' ? 'Số điện thoại hoặc Tên tài khoản:' : 'Số điện thoại:'}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={authMode === 'login' ? 'Ví dụ: 0987654321 hoặc admin...' : 'Ví dụ: 0987654321'}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      style={{ padding: '8px 12px' }}
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <label style={{ fontSize: '12px' }}>Mật khẩu:</label>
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
                      placeholder="Nhập mật khẩu..."
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={{ padding: '8px 12px' }}
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-action-primary"
                    style={{ width: '100%', padding: '10px' }}
                    disabled={authLoading}
                  >
                    {authLoading ? 'Đang xác thực...' : authMode === 'login' ? '⚡ Đăng Nhập Ngay' : 'Xác Nhận Đăng Ký'}
                  </button>
                </form>
              </div>
            )}
          </div>

        </div>
      </section>

      {/* DANH SÁCH SÂN */}
      <main className="main-content">
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h2 style={{ fontSize: '26px', color: '#064e3b', fontWeight: '800' }}>Danh Sách Sân Bóng</h2>
          <p style={{ color: '#64748b', fontSize: '14px' }}>Chọn sân phù hợp với số lượng cầu thủ của đội bạn</p>
        </div>

        {loading ? (
          <p style={{ textAlign: 'center', padding: '30px' }}>Đang tải danh sách sân...</p>
        ) : (
          <div className="pitches-cards-grid">
            {pitches.map(p => (
              <div key={p.id} className="pitch-item-card">
                <img src={p.avatar_url} alt={p.name} className="pitch-item-img" />
                <div className="pitch-item-body">
                  <span className="pitch-badge-tag">{p.type}</span>
                  <h3 style={{ fontSize: '18px', margin: '4px 0 8px 0' }}>{p.name}</h3>
                  <div style={{ fontSize: '16px', fontWeight: '800', color: '#059669' }}>
                    {Number(p.price_default).toLocaleString('vi-VN')} đ <span style={{ fontSize: '12px', fontWeight: 'normal', color: '#64748b' }}>/ ca đá</span>
                  </div>
                  <div style={{ fontSize: '13px', color: '#f59e0b', margin: '8px 0 14px 0', cursor: 'pointer' }} onClick={() => setSelectedPitchDetailId(p.id)}>
                    ⭐ {p.average_rating} ({p.total_reviews} đánh giá) • <span style={{ color: '#059669', textDecoration: 'underline' }}>Xem chi tiết</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedPitchDetailId(p.id)}
                      style={{
                        flex: 1,
                        background: '#f1f5f9',
                        color: '#334155',
                        border: '1px solid #cbd5e1',
                        padding: '10px 8px',
                        borderRadius: '8px',
                        fontWeight: '600',
                        fontSize: '13px',
                        cursor: 'pointer'
                      }}
                    >
                      🔍 Xem Ảnh Sân
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBookingRedirect(p.id)}
                      style={{
                        flex: 1,
                        background: '#10b981',
                        color: 'white',
                        border: 'none',
                        padding: '10px 8px',
                        borderRadius: '8px',
                        fontWeight: 'bold',
                        fontSize: '13px',
                        cursor: 'pointer'
                      }}
                    >
                      ⚽ Đặt Sân
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* QUẦY DỊCH VỤ & TIỆN ÍCH THỂ THAO ĐA DẠNG (PHASE 15) */}
        <section style={{ marginTop: '50px' }}>
          <div className="panel-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '16px' }}>
              <div>
                <h3 className="panel-title" style={{ marginBottom: '4px', fontSize: '20px', color: '#064e3b' }}>
                  🥤 Bảng Giá Tiện Ích & Dịch Vụ Tại Sân
                </h3>
                <p className="panel-subtitle" style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
                  Phục vụ đầy đủ dụng cụ thi đấu, giải khát, chăm sóc y tế và nhân sự giải đấu chuyên nghiệp.
                </p>
              </div>

              {/* 4 TAB LỌC TIỆN ÍCH */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: `Tất Cả (${services.length})` },
                  { id: 'rental', label: '🎽 Dụng Cụ Thuê' },
                  { id: 'fnb', label: '🥤 Ăn Uống & Giải Khát' },
                  { id: 'medical', label: '🩹 Y Tế Phục Hồi' },
                  { id: 'event', label: '🏆 Trọng Tài & Sự Kiện' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setServiceTab(tab.id)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '20px',
                      border: serviceTab === tab.id ? '2px solid #059669' : '1px solid #cbd5e1',
                      background: serviceTab === tab.id ? '#ecfdf5' : '#ffffff',
                      color: serviceTab === tab.id ? '#064e3b' : '#475569',
                      fontWeight: serviceTab === tab.id ? 'bold' : 'normal',
                      fontSize: '12px',
                      cursor: 'pointer',
                      boxShadow: serviceTab === tab.id ? '0 2px 4px rgba(5, 150, 105, 0.15)' : 'none'
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <table className="custom-table">
              <thead>
                <tr>
                  <th>Tên Dịch Vụ / Tiện Ích</th>
                  <th>Phân Loại</th>
                  <th>Đơn Vị Tính</th>
                  <th>Đơn Giá Niêm Yết</th>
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
                    <tr key={s.id}>
                      <td><b>{s.name}</b></td>
                      <td>
                        {s.category === 'rental' && (
                          <span style={{ background: '#e0e7ff', color: '#3730a3', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold' }}>
                            🎽 Dụng Cụ Thuê
                          </span>
                        )}
                        {(s.category === 'fnb' || s.category === 'drink' || s.category === 'snack') && (
                          <span style={{ background: '#ecfdf5', color: '#065f46', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold' }}>
                            🥤 Ăn Uống & Giải Khát
                          </span>
                        )}
                        {s.category === 'medical' && (
                          <span style={{ background: '#fef2f2', color: '#991b1b', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold' }}>
                            🩹 Y Tế Phục Hồi
                          </span>
                        )}
                        {s.category === 'event' && (
                          <span style={{ background: '#fef3c7', color: '#92400e', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold' }}>
                            🏆 Trọng Tài & Sự Kiện
                          </span>
                        )}
                        {!['rental', 'fnb', 'drink', 'snack', 'medical', 'event'].includes(s.category) && (
                          <span style={{ background: '#f1f5f9', color: '#475569', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold' }}>
                            {s.category}
                          </span>
                        )}
                      </td>
                      <td><code>{s.unit}</code></td>
                      <td><b style={{ color: '#059669', fontSize: '14px' }}>{Number(s.price).toLocaleString('vi-VN')} đ</b></td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer style={{ background: '#064e3b', color: '#cbd5e1', padding: '24px 20px', textAlign: 'center', fontSize: '13px' }}>
        <p style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '6px' }}>⚽ CỤM SÂN BÓNG ĐÁ MINI TIÊU CHUẨN</p>
        <p>Đồ Án Tốt Nghiệp Chuyên Ngành Công Nghệ Thông Tin</p>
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