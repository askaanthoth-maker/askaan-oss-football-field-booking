import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useConfirm } from '../context/ConfirmContext';
import ForgotPasswordModal from '../components/ForgotPasswordModal';

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showAlert } = useConfirm();

  // Tab: 'login' (Đăng nhập chung) | 'register' (Đăng ký tài khoản khách)
  const [activeTab, setActiveTab] = useState(
    location.state?.tab === 'register' ? 'register' : 'login'
  );

  // Form Đăng nhập
  const [loginAccount, setLoginAccount] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Form Đăng ký
  const [registerName, setRegisterName] = useState('');
  const [registerPhone, setRegisterPhone] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  // XỬ LÝ ĐĂNG NHẬP THÔNG MINH (UNIVERSAL LOGIN)
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // API /auth/customer/login hỗ trợ đăng nhập cho cả Khách hàng, Nhân viên lẫn Admin
      const res = await axiosClient.post('/auth/customer/login', {
        phone: loginAccount.trim(),
        username: loginAccount.trim(),
        password: loginPassword.trim()
      });

      if (res.data.success) {
        const { token, role, user, customer } = res.data.data;
        const resolvedUser = user || customer || {};
        const resolvedRole = role || resolvedUser.role || 'customer';

        // Đồng bộ token và thông tin đăng nhập vào LocalStorage
        localStorage.setItem('token', token);
        localStorage.setItem('customer_token', token);
        localStorage.setItem('user', JSON.stringify(resolvedUser));
        localStorage.setItem('customer_info', JSON.stringify(customer || resolvedUser));

        // Tự động phân luồng điều hướng theo vai trò (Role-based Routing)
        if (resolvedRole === 'admin') {
          navigate('/admin');
        } else if (resolvedRole === 'staff') {
          navigate('/staff');
        } else {
          // Khách hàng: ưu tiên quay lại trang khách muốn vào trước đó hoặc trang đặt sân
          const redirectPath = location.state?.from || '/booking';
          navigate(redirectPath);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Đăng nhập không thành công. Vui lòng kiểm tra lại tài khoản hoặc mật khẩu.');
    } finally {
      setLoading(false);
    }
  };

  // XỬ LÝ ĐĂNG KÝ KHÁCH HÀNG MỚI
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await axiosClient.post('/auth/customer/register', {
        phone: registerPhone.trim(),
        password: registerPassword.trim(),
        full_name: registerName.trim()
      });

      if (res.data.success) {
        const { token, customer } = res.data.data;

        // Lưu thông tin khách hàng mới đăng ký
        localStorage.setItem('token', token);
        localStorage.setItem('customer_token', token);
        localStorage.setItem('user', JSON.stringify(customer));
        localStorage.setItem('customer_info', JSON.stringify(customer));

        await showAlert({
          title: 'Đăng Ký Thành Công!',
          message: 'Chào mừng bạn đến với hệ thống đặt sân bóng đá. Bạn có thể đặt sân ngay bây giờ!',
          type: 'success'
        });

        navigate('/booking');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Đăng ký tài khoản không thành công. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: 'linear-gradient(135deg, #064e3b 0%, #047857 50%, #059669 100%)',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      {/* THANH TOPNAV ĐƠN GIẢN */}
      <header style={{
        padding: '16px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'rgba(6, 78, 59, 0.4)',
        backdropFilter: 'blur(8px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
      }}>
        <div
          onClick={() => navigate('/')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            cursor: 'pointer',
            color: '#ffffff',
            fontWeight: '800',
            fontSize: '18px'
          }}
        >
          <span style={{ fontSize: '24px' }}>⚽</span>
          <span>SÂN BÓNG ĐÁ ASKAAN</span>
        </div>

        <button
          onClick={() => navigate('/')}
          style={{
            background: 'rgba(255, 255, 255, 0.15)',
            border: '1px solid rgba(255, 255, 255, 0.25)',
            color: '#ffffff',
            padding: '8px 16px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          🏠 Trang Chủ
        </button>
      </header>

      {/* NỘI DUNG FORM ĐĂNG NHẬP / ĐĂNG KÝ */}
      <main style={{
        flex: 1,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '30px 20px'
      }}>
        <div style={{
          background: '#ffffff',
          borderRadius: '20px',
          width: '100%',
          maxWidth: '440px',
          padding: '32px 28px',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)'
        }}>
          {/* HEADER ICON & TIÊU ĐỀ */}
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <div style={{
              width: '56px',
              height: '56px',
              background: '#ecfdf5',
              color: '#059669',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '26px',
              margin: '0 auto 10px auto'
            }}>
              {activeTab === 'login' ? '🔐' : '👤'}
            </div>
            <h2 style={{ color: '#064e3b', fontSize: '22px', fontWeight: '800', margin: 0 }}>
              {activeTab === 'login' ? 'Đăng Nhập Hệ Thống' : 'Tạo Tài Khoản Khách Hàng'}
            </h2>
            <p style={{ fontSize: '13px', color: '#64748b', marginTop: '6px', marginBottom: 0 }}>
              {activeTab === 'login'
                ? 'Dành cho Khách hàng, Nhân viên trực ca & Ban quản lý'
                : 'Đăng ký nhanh chỉ bằng số điện thoại để đặt sân'}
            </p>
          </div>

          {/* TAB CHUYỂN ĐỔI: ĐĂNG NHẬP / ĐĂNG KÝ */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            background: '#f1f5f9',
            borderRadius: '10px',
            padding: '4px',
            marginBottom: '20px'
          }}>
            <button
              type="button"
              onClick={() => { setActiveTab('login'); setError(''); }}
              style={{
                padding: '9px',
                border: 'none',
                borderRadius: '8px',
                background: activeTab === 'login' ? '#ffffff' : 'transparent',
                color: activeTab === 'login' ? '#064e3b' : '#64748b',
                fontWeight: activeTab === 'login' ? '700' : '500',
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: activeTab === 'login' ? '0 2px 4px rgba(0,0,0,0.06)' : 'none',
                transition: 'all 0.2s'
              }}
            >
              🔑 Đăng Nhập
            </button>
            <button
              type="button"
              onClick={() => { setActiveTab('register'); setError(''); }}
              style={{
                padding: '9px',
                border: 'none',
                borderRadius: '8px',
                background: activeTab === 'register' ? '#ffffff' : 'transparent',
                color: activeTab === 'register' ? '#064e3b' : '#64748b',
                fontWeight: activeTab === 'register' ? '700' : '500',
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: activeTab === 'register' ? '0 2px 4px rgba(0,0,0,0.06)' : 'none',
                transition: 'all 0.2s'
              }}
            >
              📝 Đăng Ký Mới
            </button>
          </div>

          {/* CẢNH BÁO LỖI NẾU CÓ */}
          {error && (
            <div style={{
              background: '#fef2f2',
              color: '#b91c1c',
              border: '1px solid #fecaca',
              padding: '10px 14px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: '500',
              marginBottom: '16px'
            }}>
              ⚠️ {error}
            </div>
          )}

          {/* TAB 1: FORM ĐĂNG NHẬP HỢP NHẤT */}
          {activeTab === 'login' && (
            <form onSubmit={handleLoginSubmit}>
              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '13px', fontWeight: '600', color: '#1e293b' }}>
                  Số điện thoại hoặc Tên tài khoản:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: 0987654321 hoặc admin..."
                  value={loginAccount}
                  onChange={(e) => setLoginAccount(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '600', color: '#1e293b' }}>
                    Mật khẩu:
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#059669',
                      fontSize: '12px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      padding: 0
                    }}
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  placeholder="Nhập mật khẩu của bạn..."
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <button
                type="submit"
                className="btn-action-primary"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '12px',
                  fontSize: '15px',
                  fontWeight: '700',
                  borderRadius: '10px',
                  background: '#059669',
                  border: 'none',
                  color: '#ffffff',
                  cursor: loading ? 'not-allowed' : 'pointer'
                }}
              >
                {loading ? 'Đang xác thực...' : 'Đăng Nhập'}
              </button>

              {/* GỢI Ý ĐĂNG NHẬP DEMO CHO ĐỒNG NGHIỆP / QUẢN TRỊ */}
              <div style={{
                marginTop: '18px',
                padding: '10px 12px',
                background: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                fontSize: '12px',
                color: '#64748b',
                lineHeight: '1.5'
              }}>
                <div>💡 <b>Gợi ý tài khoản demo:</b></div>
                <div>• Khách: SĐT <code>0987654321</code> (Pass: <code>123456</code>)</div>
                <div>• Quản lý: Tài khoản <code>admin</code> (Pass: <code>123456</code>)</div>
                <div>• Lễ tân: Tài khoản <code>staff1</code> (Pass: <code>123456</code>)</div>
              </div>
            </form>
          )}

          {/* TAB 2: FORM ĐĂNG KÝ DÀNH CHO KHÁCH HÀNG */}
          {activeTab === 'register' && (
            <form onSubmit={handleRegisterSubmit}>
              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '13px', fontWeight: '600', color: '#1e293b' }}>
                  Họ và tên của bạn:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Nguyễn Văn Nam"
                  value={registerName}
                  onChange={(e) => setRegisterName(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '13px', fontWeight: '600', color: '#1e293b' }}>
                  Số điện thoại:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: 0912345678"
                  value={registerPhone}
                  onChange={(e) => setRegisterPhone(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '18px' }}>
                <label style={{ fontSize: '13px', fontWeight: '600', color: '#1e293b' }}>
                  Mật khẩu bảo vệ:
                </label>
                <input
                  type="password"
                  required
                  placeholder="Tối thiểu 6 ký tự..."
                  value={registerPassword}
                  onChange={(e) => setRegisterPassword(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <button
                type="submit"
                className="btn-action-primary"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '12px',
                  fontSize: '15px',
                  fontWeight: '700',
                  borderRadius: '10px',
                  background: '#059669',
                  border: 'none',
                  color: '#ffffff',
                  cursor: loading ? 'not-allowed' : 'pointer'
                }}
              >
                {loading ? 'Đang tạo tài khoản...' : 'Tạo Tài Khoản & Bắt Đầu'}
              </button>
            </form>
          )}
        </div>
      </main>

      {/* MODAL KHÔI PHỤC MẬT KHẨU BẰNG MÃ OTP (PHASE 13) */}
      <ForgotPasswordModal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        onSuccess={() => {
          setActiveTab('login');
          showAlert({
            title: 'Mật Khẩu Đã Cập Nhật',
            message: 'Mật khẩu mới đã được lưu thành công. Bạn hãy đăng nhập ngay nhé!',
            type: 'success'
          });
        }}
      />
    </div>
  );
}

export default LoginPage;
