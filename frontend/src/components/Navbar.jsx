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
      backgroundColor: '#FAF9F5',
      borderBottom: '3px double var(--color-carbon-ink, #141716)',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      boxShadow: '0 2px 8px rgba(20, 23, 22, 0.06)'
    }}>
      {/* THANH TOP BANNER PHỤ: SỐ HIỆU ẤN BẢN CÂU LẠC BỘ */}
      <div style={{
        borderBottom: '1px solid rgba(20, 23, 22, 0.1)',
        padding: '4px 24px',
        fontSize: '11px',
        fontFamily: 'var(--font-mono, monospace)',
        letterSpacing: '1px',
        textTransform: 'uppercase',
        color: 'var(--color-ink-muted, #636664)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <span>SÂN BÓNG XANH • OFFICIAL FOOTBALL CLUB • EST. 2026</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            backgroundColor: 'var(--color-racing-green, #073822)',
            display: 'inline-block'
          }}></span>
          MỞ CỬA 06:00 — 23:00 HÀNG NGÀY
        </span>
      </div>

      {/* THANH ĐIỀU HƯỚNG CHÍNH */}
      <div style={{
        maxWidth: '1360px',
        margin: '0 auto',
        padding: '12px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        {/* LOGO THƯƠNG HIỆU THEO PHONG CÁCH TẠP CHÍ */}
        <div
          onClick={() => navigate('/')}
          style={{
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}
        >
          <div style={{
            width: '38px',
            height: '38px',
            backgroundColor: 'var(--color-racing-green, #073822)',
            color: '#FFFFFF',
            border: '1px solid var(--color-carbon-ink, #141716)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-editorial, serif)',
            fontSize: '20px',
            fontWeight: '700',
            boxShadow: '2px 2px 0px var(--color-carbon-ink, #141716)',
            borderRadius: '2px'
          }}>
            SB
          </div>
          <div>
            <div style={{
              fontFamily: 'var(--font-editorial, serif)',
              fontSize: '22px',
              fontWeight: '700',
              letterSpacing: '-0.3px',
              lineHeight: '1.1',
              color: 'var(--color-racing-green, #073822)'
            }}>
              SÂN BÓNG XANH
            </div>
            <div style={{
              fontSize: '10px',
              fontFamily: 'var(--font-mono, monospace)',
              letterSpacing: '1.5px',
              color: 'var(--color-trophy-gold, #C28E25)',
              fontWeight: '700',
              textTransform: 'uppercase'
            }}>
              THE GREEN TURF CLUB
            </div>
          </div>
        </div>

        {/* CÁC NÚT ĐIỀU HƯỚNG VÀ THÔNG TIN TÀI KHOẢN */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          flexWrap: 'wrap'
        }}>
          <button
            onClick={() => navigate('/')}
            style={{
              background: 'transparent',
              border: 'none',
              padding: '6px 12px',
              fontSize: '13px',
              fontWeight: '700',
              color: 'var(--color-carbon-ink, #141716)',
              cursor: 'pointer',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}
          >
            Trang Đầu
          </button>

          <button
            onClick={() => navigate('/matchmaking')}
            style={{
              background: 'transparent',
              border: 'none',
              padding: '6px 12px',
              fontSize: '13px',
              fontWeight: '700',
              color: 'var(--color-carbon-ink, #141716)',
              cursor: 'pointer',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}
          >
            🤝 Bảng Thách Đấu
          </button>

          {/* MENU DÀNH CHO QUẢN TRỊ (ADMIN / STAFF) */}
          {isStaffOrAdmin && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {user.role === 'admin' && (
                <button
                  onClick={() => navigate('/admin')}
                  style={{
                    backgroundColor: 'var(--color-trophy-gold, #C28E25)',
                    color: '#FFFFFF',
                    border: '1px solid var(--color-carbon-ink, #141716)',
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: '700',
                    borderRadius: '2px',
                    boxShadow: '2px 2px 0px var(--color-carbon-ink, #141716)'
                  }}
                >
                  ⚙️ Quản Trị
                </button>
              )}

              <button
                onClick={() => navigate('/staff')}
                style={{
                  backgroundColor: '#FFFFFF',
                  color: 'var(--color-racing-green, #073822)',
                  border: '1px solid var(--color-carbon-ink, #141716)',
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: '700',
                  borderRadius: '2px',
                  boxShadow: '2px 2px 0px rgba(20, 23, 22, 0.1)'
                }}
              >
                📋 Sổ Trực Ban
              </button>

              <span style={{
                border: '1px solid var(--color-carbon-ink, #141716)',
                backgroundColor: '#FAF0D7',
                color: '#8A5800',
                padding: '3px 8px',
                borderRadius: '2px',
                fontSize: '11px',
                fontFamily: 'var(--font-mono, monospace)',
                fontWeight: '700',
                textTransform: 'uppercase'
              }}>
                {user.role}
              </span>

              <span style={{
                fontFamily: 'var(--font-editorial, serif)',
                fontSize: '14px',
                fontWeight: '700',
                color: 'var(--color-carbon-ink, #141716)'
              }}>
                {user.full_name}
              </span>

              <button
                onClick={() => setIsChangePasswordOpen(true)}
                title="Đổi mật khẩu tài khoản"
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--color-carbon-ink, #141716)',
                  padding: '5px 8px',
                  fontSize: '11px',
                  borderRadius: '2px'
                }}
              >
                🔒 Đổi Pass
              </button>

              <button
                onClick={handleLogout}
                style={{
                  backgroundColor: '#FEE2E2',
                  color: 'var(--color-crimson-red, #9E1B32)',
                  border: '1px solid var(--color-crimson-red, #9E1B32)',
                  padding: '5px 10px',
                  fontSize: '11px',
                  fontWeight: '700',
                  borderRadius: '2px'
                }}
              >
                Thoát
              </button>
            </div>
          )}

          {/* MENU DÀNH CHO KHÁCH HÀNG */}
          {isCustomer && currentCustomer && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={() => navigate('/booking')}
                style={{
                  backgroundColor: 'var(--color-racing-green, #073822)',
                  color: '#FFFFFF',
                  border: '1px solid var(--color-carbon-ink, #141716)',
                  padding: '6px 14px',
                  fontSize: '12px',
                  fontWeight: '700',
                  borderRadius: '2px',
                  boxShadow: '2px 2px 0px var(--color-carbon-ink, #141716)'
                }}
              >
                ⚽ Đặt Sân Ngay
              </button>

              <button
                onClick={() => navigate('/my-bookings')}
                style={{
                  backgroundColor: '#FFFFFF',
                  color: 'var(--color-carbon-ink, #141716)',
                  border: '1px solid var(--color-carbon-ink, #141716)',
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: '700',
                  borderRadius: '2px',
                  boxShadow: '2px 2px 0px rgba(20, 23, 22, 0.1)'
                }}
              >
                🎫 Vé Của Tôi
              </button>

              <span style={{
                border: '1px solid var(--color-racing-green, #073822)',
                backgroundColor: 'var(--color-green-light, #E8F2EC)',
                color: 'var(--color-racing-green, #073822)',
                padding: '3px 8px',
                borderRadius: '2px',
                fontSize: '11px',
                fontFamily: 'var(--font-mono, monospace)',
                fontWeight: '700',
                textTransform: 'uppercase'
              }}>
                HỘI VIÊN
              </span>

              <span style={{
                fontFamily: 'var(--font-editorial, serif)',
                fontSize: '15px',
                fontWeight: '700',
                color: 'var(--color-carbon-ink, #141716)'
              }}>
                {currentCustomer.full_name}
              </span>

              <button
                onClick={() => setIsChangePasswordOpen(true)}
                title="Đổi mật khẩu tài khoản"
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--color-carbon-ink, #141716)',
                  padding: '5px 8px',
                  fontSize: '11px',
                  borderRadius: '2px'
                }}
              >
                🔒 Đổi Pass
              </button>

              <button
                onClick={handleLogout}
                style={{
                  backgroundColor: '#FEE2E2',
                  color: 'var(--color-crimson-red, #9E1B32)',
                  border: '1px solid var(--color-crimson-red, #9E1B32)',
                  padding: '5px 10px',
                  fontSize: '11px',
                  fontWeight: '700',
                  borderRadius: '2px'
                }}
              >
                Thoát
              </button>
            </div>
          )}

          {/* CHƯA ĐĂNG NHẬP GÌ CẢ */}
          {!isStaffOrAdmin && !isCustomer && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                onClick={() => navigate('/login')}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--color-carbon-ink, #141716)',
                  color: 'var(--color-carbon-ink, #141716)',
                  padding: '6px 14px',
                  borderRadius: '2px',
                  fontSize: '13px',
                  fontWeight: '700',
                  boxShadow: '2px 2px 0px rgba(20, 23, 22, 0.1)'
                }}
              >
                Đăng Nhập
              </button>
              <button
                onClick={() => navigate('/login', { state: { tab: 'register' } })}
                style={{
                  backgroundColor: 'var(--color-racing-green, #073822)',
                  color: '#FFFFFF',
                  border: '1px solid var(--color-carbon-ink, #141716)',
                  padding: '6px 16px',
                  borderRadius: '2px',
                  fontSize: '13px',
                  fontWeight: '700',
                  boxShadow: '2px 2px 0px var(--color-carbon-ink, #141716)'
                }}
              >
                Gia Nhập Câu Lạc Bộ
              </button>
            </div>
          )}
        </div>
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
