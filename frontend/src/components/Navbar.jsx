import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useSocket } from '../context/SocketContext';
import ChangePasswordModal from './ChangePasswordModal';
import NotificationBell from './NotificationBell';

const MEMBERSHIP_BADGE_MAP = {
  vip: {
    label: '👑 HỘI VIÊN VIP',
    bg: '#FEF3C7',
    color: '#B45309',
    border: '1px solid rgba(217, 119, 6, 0.35)'
  },
  gold: {
    label: '🥇 HỘI VIÊN VÀNG',
    bg: '#FEF9C3',
    color: '#A16207',
    border: '1px solid rgba(202, 138, 4, 0.35)'
  },
  silver: {
    label: '🥈 HỘI VIÊN BẠC',
    bg: '#F1F5F9',
    color: '#475569',
    border: '1px solid rgba(100, 116, 139, 0.3)'
  },
  standard: {
    label: 'THÀNH VIÊN THƯỜNG',
    bg: '#ECFDF5',
    color: '#059669',
    border: '1px solid rgba(5, 150, 105, 0.2)'
  }
};

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { on, off } = useSocket();
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const customer = JSON.parse(localStorage.getItem('customer_info') || 'null');

  const isStaffOrAdmin = user && (user.role === 'admin' || user.role === 'staff');
  const isCustomer = !isStaffOrAdmin && (customer || (user && user.role === 'customer'));
  const currentCustomer = isCustomer ? (customer || user) : null;

  const [membershipTier, setMembershipTier] = useState(
    (currentCustomer?.membership_tier || 'standard').toLowerCase()
  );

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!isCustomer) return;
    const token = localStorage.getItem('customer_token') || localStorage.getItem('token');
    if (!token) return;
    axiosClient.get('/auth/me', {
      headers: { Authorization: `Bearer ${token}` }
    }).then((res) => {
      const tier = (res.data?.data?.membership_tier || 'standard').toLowerCase();
      setMembershipTier(tier);
      if (customer) {
        localStorage.setItem('customer_info', JSON.stringify({ ...customer, membership_tier: tier }));
      }
      if (user && user.role === 'customer') {
        localStorage.setItem('user', JSON.stringify({ ...user, membership_tier: tier }));
      }
    }).catch(() => {});
  }, [isCustomer, location.pathname]);

  useEffect(() => {
    if (!isCustomer || !currentCustomer?.id) return;
    const handleMembershipUpdated = (payload) => {
      if (Number(payload?.customer_id) !== Number(currentCustomer.id)) return;
      const tier = (payload?.membership_tier || 'standard').toLowerCase();
      setMembershipTier(tier);
      const savedCustomer = JSON.parse(localStorage.getItem('customer_info') || 'null');
      if (savedCustomer) {
        localStorage.setItem('customer_info', JSON.stringify({ ...savedCustomer, membership_tier: tier }));
      }
      const savedUser = JSON.parse(localStorage.getItem('user') || 'null');
      if (savedUser && savedUser.role === 'customer') {
        localStorage.setItem('user', JSON.stringify({ ...savedUser, membership_tier: tier }));
      }
    };
    on('customer:membership_updated', handleMembershipUpdated);
    return () => off('customer:membership_updated', handleMembershipUpdated);
  }, [isCustomer, currentCustomer?.id, on, off]);

  const memberBadge = MEMBERSHIP_BADGE_MAP[membershipTier] || MEMBERSHIP_BADGE_MAP.standard;

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('customer_token');
    localStorage.removeItem('customer_info');
    navigate('/');
  };

  return (
    <nav className={`swiss-navbar${isScrolled ? ' scrolled' : ''}`}>
      {/* LOGO THỤY SĨ: HÌNH VUÔNG XANH EMERALD + CHỮ ĐEN SẮC NÉT */}
      <div
        className="navbar-brand brand swiss-nav-brand"
        onClick={() => navigate('/')}
      >
        <div className="swiss-nav-logo">
          ⚽
        </div>
        <div>
          <div style={{
            fontSize: '17px',
            fontWeight: '900',
            letterSpacing: '-0.5px',
            color: '#0A3D24',
            lineHeight: '1.1'
          }}>
            UNILAND SPORT PARK
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
            <span className="swiss-nav-dot" />
            <span style={{
              fontSize: '10px',
              fontFamily: 'var(--font-mono, monospace)',
              color: '#059669',
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
              fontWeight: '700'
            }}>
              SPORT PARK • LIVE 24/7
            </span>
          </div>
        </div>
      </div>

      {/* MENU ACTIONS */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <button
          onClick={() => navigate('/')}
          className={`swiss-nav-item${isActive('/') ? ' active' : ''}`}
        >
          Trang Chủ
        </button>

        <button
          onClick={() => navigate('/matchmaking')}
          className={`swiss-nav-item${isActive('/matchmaking') ? ' active' : ''}`}
        >
          Ghép Trận
        </button>

        {/* Menu Dành Cho Quản Trị (Admin / Staff) */}
        {isStaffOrAdmin && (
          <>
            {user.role === 'admin' && (
              <button
                onClick={() => navigate('/admin')}
                className={`swiss-nav-item${isActive('/admin') ? ' active' : ''}`}
              >
                Quản Trị Admin
              </button>
            )}
            <button
              onClick={() => navigate('/staff')}
              className={`swiss-nav-item${isActive('/staff') ? ' active' : ''}`}
            >
              Lịch Trực Ban
            </button>

            <NotificationBell role={user.role} />

            <span style={{
              background: '#F1F5F9',
              color: '#0F172A',
              border: '1px solid #E2E8F0',
              padding: '2px 8px',
              borderRadius: '2px',
              fontSize: '11px',
              fontFamily: 'var(--font-mono, monospace)',
              fontWeight: '700',
              textTransform: 'uppercase'
            }}>
              {user.role}
            </span>

            <span style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A' }}>
              {user.full_name}
            </span>

            <button
              onClick={() => setIsChangePasswordOpen(true)}
              title="Đổi mật khẩu tài khoản"
              className="swiss-nav-subtle"
            >
              Đổi Pass
            </button>

            <button
              onClick={handleLogout}
              className="swiss-nav-danger"
            >
              Đăng Xuất
            </button>
          </>
        )}

        {/* Menu Dành Cho Khách Hàng */}
        {isCustomer && currentCustomer && (
          <>
            <button
              onClick={() => navigate('/booking')}
              className="swiss-nav-primary"
            >
              Đặt Sân
            </button>

            <button
              onClick={() => navigate('/my-bookings')}
              className={`swiss-nav-outline${isActive('/my-bookings') || isActive('/customer/history') ? ' active' : ''}`}
            >
              Đơn Của Tôi
            </button>

            <NotificationBell role="customer" phone={currentCustomer.phone} />

            <span style={{
              background: memberBadge.bg,
              color: memberBadge.color,
              border: memberBadge.border,
              padding: '2px 8px',
              borderRadius: '2px',
              fontSize: '11px',
              fontFamily: 'var(--font-mono, monospace)',
              fontWeight: '700'
            }}>
              {memberBadge.label}
            </span>

            <span style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A' }}>
              {currentCustomer.full_name}
            </span>

            <button
              onClick={() => setIsChangePasswordOpen(true)}
              title="Đổi mật khẩu tài khoản"
              className="swiss-nav-subtle"
            >
              Đổi Pass
            </button>

            <button
              onClick={handleLogout}
              className="swiss-nav-subtle"
            >
              Thoát
            </button>
          </>
        )}

        {/* Chưa Đăng Nhập Gì Cả */}
        {!isStaffOrAdmin && !isCustomer && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              onClick={() => navigate('/login')}
              className={`swiss-nav-outline${isActive('/login') ? ' active' : ''}`}
            >
              Đăng Nhập
            </button>
            <button
              onClick={() => navigate('/login', { state: { tab: 'register' } })}
              className="swiss-nav-primary"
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
