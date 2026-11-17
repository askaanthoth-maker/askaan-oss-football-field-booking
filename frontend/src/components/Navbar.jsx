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
    <nav style={{
      backgroundColor: '#FFFFFF',
      borderTop: '3px solid #059669',
      borderBottom: '1px solid #E2E8F0',
      color: '#0F172A',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '13px 28px',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      boxShadow: '0 1px 3px rgba(5, 150, 105, 0.05)',
      fontFamily: 'var(--font-sans, sans-serif)'
    }}>
      {/* LOGO THỤY SĨ: HÌNH VUÔNG XANH EMERALD + CHỮ ĐEN SẮC NÉT */}
      <div
        className="navbar-brand brand"
        onClick={() => navigate('/')}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          cursor: 'pointer'
        }}
      >
        <div style={{
          width: '28px',
          height: '28px',
          backgroundColor: '#059669',
          borderRadius: '4px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#FFFFFF',
          fontWeight: '900',
          fontSize: '14px',
          fontFamily: 'var(--font-mono, monospace)',
          boxShadow: '0 2px 6px rgba(5, 150, 105, 0.35)',
          border: '1px solid #047857'
        }}>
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
            SÂN BÓNG XANH
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
            <span style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: '#059669',
              display: 'inline-block'
            }} />
            <span style={{
              fontSize: '10px',
              fontFamily: 'var(--font-mono, monospace)',
              color: '#059669',
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
              fontWeight: '700'
            }}>
              PITCHFLOW • LIVE 24/7
            </span>
          </div>
        </div>
      </div>

      {/* MENU ACTIONS */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <button
          onClick={() => navigate('/')}
          style={{
            background: 'transparent',
            color: '#0F172A',
            border: 'none',
            padding: '6px 12px',
            fontSize: '13px',
            fontWeight: '600',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Trang Chủ
        </button>

        <button
          onClick={() => navigate('/matchmaking')}
          style={{
            background: 'transparent',
            color: '#0F172A',
            border: 'none',
            padding: '6px 12px',
            fontSize: '13px',
            fontWeight: '600',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Ghép Trận
        </button>

        {/* Menu Dành Cho Quản Trị (Admin / Staff) */}
        {isStaffOrAdmin && (
          <>
            {user.role === 'admin' && (
              <button
                onClick={() => navigate('/admin')}
                style={{
                  background: 'transparent',
                  color: '#0F172A',
                  border: 'none',
                  padding: '6px 12px',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Quản Trị Admin
              </button>
            )}
            <button
              onClick={() => navigate('/staff')}
              style={{
                background: 'transparent',
                color: '#0F172A',
                border: 'none',
                padding: '6px 12px',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Lịch Trực Ban
            </button>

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
              style={{
                background: 'transparent',
                color: '#64748B',
                border: '1px solid #E2E8F0',
                padding: '4px 10px',
                fontSize: '12px',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Đổi Pass
            </button>

            <button
              onClick={handleLogout}
              style={{
                background: '#FEF2F2',
                color: '#DC2626',
                border: '1px solid #FEE2E2',
                padding: '5px 12px',
                fontSize: '12px',
                fontWeight: '600',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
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
              style={{
                background: '#059669',
                color: '#FFFFFF',
                border: 'none',
                padding: '6px 14px',
                fontSize: '13px',
                fontWeight: '600',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Đặt Sân
            </button>

            <button
              onClick={() => navigate('/my-bookings')}
              style={{
                background: 'transparent',
                color: '#0F172A',
                border: '1px solid #E2E8F0',
                padding: '6px 12px',
                fontSize: '13px',
                fontWeight: '600',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Đơn Của Tôi
            </button>

            <span style={{
              background: '#ECFDF5',
              color: '#059669',
              border: '1px solid rgba(5, 150, 105, 0.2)',
              padding: '2px 8px',
              borderRadius: '2px',
              fontSize: '11px',
              fontFamily: 'var(--font-mono, monospace)',
              fontWeight: '700'
            }}>
              HỘI VIÊN
            </span>

            <span style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A' }}>
              {currentCustomer.full_name}
            </span>

            <button
              onClick={() => setIsChangePasswordOpen(true)}
              title="Đổi mật khẩu tài khoản"
              style={{
                background: 'transparent',
                color: '#64748B',
                border: '1px solid #E2E8F0',
                padding: '4px 10px',
                fontSize: '12px',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Đổi Pass
            </button>

            <button
              onClick={handleLogout}
              style={{
                background: '#F8F9FA',
                color: '#64748B',
                border: '1px solid #E2E8F0',
                padding: '5px 12px',
                fontSize: '12px',
                fontWeight: '600',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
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
              style={{
                background: 'transparent',
                color: '#0F172A',
                border: '1px solid #E2E8F0',
                padding: '6px 14px',
                borderRadius: '4px',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Đăng Nhập
            </button>
            <button
              onClick={() => navigate('/login', { state: { tab: 'register' } })}
              style={{
                background: '#059669',
                color: '#FFFFFF',
                border: 'none',
                padding: '6px 14px',
                borderRadius: '4px',
                fontSize: '13px',
                fontWeight: '700',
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
