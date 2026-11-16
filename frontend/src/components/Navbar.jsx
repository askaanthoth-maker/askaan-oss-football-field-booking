import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ChangePasswordModal from './ChangePasswordModal';

function Navbar() {
  const navigate = useNavigate();
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const customer = JSON.parse(localStorage.getItem('customer_info') || 'null');

  const isStaffOrAdmin = user && (user.role === 'admin' || user.role === 'staff');
  const isCustomer = !isStaffOrAdmin && (customer || (user && user.role === 'customer'));
  const currentCustomer = isCustomer ? (customer || user) : null;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('customer_token');
    localStorage.removeItem('customer_info');
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand" onClick={() => navigate('/')}>
        ⚽ Sân Bóng Mini 2026
      </div>

      <div className="navbar-actions">
        <button className="nav-link-btn" onClick={() => navigate('/')}>
          Trang Chủ
        </button>
        <button className="nav-link-btn" onClick={() => navigate('/matchmaking')}>
          🤝 Ghép Trận
        </button>

        {/* Menu Dành Cho Quản Trị (Admin / Staff) */}
        {isStaffOrAdmin && (
          <>
            {user.role === 'admin' && (
              <button className="nav-link-btn" onClick={() => navigate('/admin')}>
                ⚙️ Admin
              </button>
            )}
            <button className="nav-link-btn" onClick={() => navigate('/staff')}>
              📋 Lịch Trực Ban
            </button>

            <span className="user-tag">{user.role}</span>
            <span style={{ fontSize: '13px', fontWeight: 'bold' }}>{user.full_name}</span>

            <button
              className="nav-link-btn"
              onClick={() => setIsChangePasswordOpen(true)}
              title="Đổi mật khẩu tài khoản"
              style={{ fontSize: '12px' }}
            >
              🔒 Đổi Pass
            </button>

            <button className="btn-logout-custom" onClick={handleLogout}>
              Đăng Xuất
            </button>
          </>
        )}

        {/* Menu Dành Cho Khách Hàng */}
        {isCustomer && currentCustomer && (
          <>
            <button className="nav-link-btn" onClick={() => navigate('/booking')}>
              ⚽ Đặt Sân
            </button>
            <button className="nav-link-btn" onClick={() => navigate('/my-bookings')}>
              📋 Đơn Của Tôi
            </button>
            <span className="user-tag" style={{ background: '#dbeafe', color: '#1d4ed8' }}>Khách Hàng</span>
            <span style={{ fontSize: '13px', fontWeight: 'bold' }}>{currentCustomer.full_name}</span>

            <button
              className="nav-link-btn"
              onClick={() => setIsChangePasswordOpen(true)}
              title="Đổi mật khẩu tài khoản"
              style={{ fontSize: '12px' }}
            >
              🔒 Đổi Pass
            </button>

            <button className="btn-logout-custom" onClick={handleLogout}>
              Thoát
            </button>
          </>
        )}

        {/* Chưa Đăng Nhập Gì Cả - Gộp thành 1 cổng duy nhất */}
        {!isStaffOrAdmin && !isCustomer && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              className="nav-link-btn"
              onClick={() => navigate('/login')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontWeight: '600'
              }}
            >
              🔐 Đăng Nhập
            </button>
            <button
              onClick={() => navigate('/login', { state: { tab: 'register' } })}
              style={{
                background: '#10b981',
                color: '#ffffff',
                border: 'none',
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Đăng Ký
            </button>
          </div>
        )}
      </div>

      {/* MODAL ĐỔI MẬT KHẨU TÀI KHOẢN */}
      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </nav>
  );
}

export default Navbar;