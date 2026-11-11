import React, { useState } from 'react';
import axiosClient from '../api/axiosClient';

function ForgotPasswordModal({ isOpen, onClose, onSuccess }) {
  const [step, setStep] = useState(1); // 1: Nhập SĐT, 2: Nhập OTP, 3: Đặt mật khẩu mới
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [mockOtp, setMockOtp] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const handleResetState = () => {
    setStep(1);
    setPhone('');
    setOtp('');
    setMockOtp('');
    setCustomerName('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setSuccessMsg('');
    onClose();
  };

  // Bước 1: Gửi mã OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await axiosClient.post('/auth/forgot-password/send-otp', {
        phone: phone.trim()
      });

      if (res.data.success) {
        setMockOtp(res.data.data.mock_otp);
        setCustomerName(res.data.data.customer_name || '');
        setStep(2);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể gửi mã OTP. Vui lòng kiểm tra lại số điện thoại.');
    } finally {
      setLoading(false);
    }
  };

  // Bước 2: Xác thực mã OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await axiosClient.post('/auth/forgot-password/verify-otp', {
        phone: phone.trim(),
        otp: otp.trim()
      });

      if (res.data.success) {
        setStep(3);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Mã OTP không hợp lệ hoặc đã hết hạn.');
    } finally {
      setLoading(false);
    }
  };

  // Bước 3: Đặt lại mật khẩu mới
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Mật khẩu mới phải có tối thiểu 6 ký tự.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không trùng khớp.');
      return;
    }

    setLoading(true);

    try {
      const res = await axiosClient.post('/auth/forgot-password/reset', {
        phone: phone.trim(),
        otp: otp.trim(),
        new_password: newPassword.trim()
      });

      if (res.data.success) {
        setSuccessMsg(res.data.message || 'Đặt lại mật khẩu thành công!');
        setTimeout(() => {
          handleResetState();
          if (onSuccess) onSuccess();
        }, 1800);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Có lỗi khi đặt lại mật khẩu. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.65)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '20px'
    }}>
      <div style={{
        background: '#ffffff',
        borderRadius: '16px',
        maxWidth: '440px',
        width: '100%',
        padding: '28px',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        position: 'relative'
      }}>
        {/* Nút Đóng */}
        <button
          onClick={handleResetState}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'none',
            border: 'none',
            fontSize: '20px',
            color: '#94a3b8',
            cursor: 'pointer',
            padding: '4px 8px'
          }}
        >
          ✕
        </button>

        {/* TIÊU ĐỀ MODAL */}
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{
            width: '54px',
            height: '54px',
            borderRadius: '50%',
            background: '#ecfdf5',
            color: '#059669',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px',
            margin: '0 auto 10px auto'
          }}>
            🔑
          </div>
          <h2 style={{ fontSize: '20px', color: '#064e3b', margin: 0, fontWeight: '800' }}>
            {step === 1 && 'Khôi Phục Mật Khẩu'}
            {step === 2 && 'Xác Thực Mã OTP'}
            {step === 3 && 'Tạo Mật Khẩu Mới'}
          </h2>
          <p style={{ fontSize: '13px', color: '#64748b', marginTop: '6px' }}>
            {step === 1 && 'Nhập số điện thoại đăng ký tài khoản để nhận mã xác thực OTP.'}
            {step === 2 && (customerName ? `Mã OTP xác thực tài khoản "${customerName}":` : 'Nhập mã 6 chữ số vừa nhận:')}
            {step === 3 && 'Nhập mật khẩu mới an toàn cho tài khoản của bạn.'}
          </p>

          {/* THANH TIẾN TRÌNH 3 BƯỚC */}
          <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', marginTop: '14px' }}>
            <div style={{ flex: 1, height: '4px', borderRadius: '2px', background: step >= 1 ? '#10b981' : '#e2e8f0' }} />
            <div style={{ flex: 1, height: '4px', borderRadius: '2px', background: step >= 2 ? '#10b981' : '#e2e8f0' }} />
            <div style={{ flex: 1, height: '4px', borderRadius: '2px', background: step >= 3 ? '#10b981' : '#e2e8f0' }} />
          </div>
        </div>

        {/* THÔNG BÁO LỖI / THÀNH CÔNG */}
        {error && (
          <div style={{
            background: '#fef2f2',
            color: '#b91c1c',
            border: '1px solid #fecaca',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            marginBottom: '16px'
          }}>
            ⚠️ {error}
          </div>
        )}

        {successMsg && (
          <div style={{
            background: '#ecfdf5',
            color: '#065f46',
            border: '1px solid #a7f3d0',
            padding: '12px 14px',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 'bold',
            textAlign: 'center',
            marginBottom: '16px'
          }}>
            ✅ {successMsg}
          </div>
        )}

        {/* ==================== BƯỚC 1: NHẬP SỐ ĐIỆN THOẠI ==================== */}
        {step === 1 && (
          <form onSubmit={handleSendOtp}>
            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '13px', fontWeight: '600', color: '#334155', display: 'block', marginBottom: '6px' }}>
                Số điện thoại của bạn:
              </label>
              <input
                type="tel"
                required
                placeholder="Ví dụ: 0987654321"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              padding: '10px 12px',
              borderRadius: '8px',
              fontSize: '12px',
              color: '#64748b',
              marginBottom: '18px'
            }}>
              ℹ️ <i>Nếu bạn là Quản trị viên hoặc Nhân viên, vui lòng liên hệ trực tiếp Chủ sân để được cấp lại mật khẩu.</i>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-action-primary"
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '14px',
                fontWeight: 'bold',
                borderRadius: '8px'
              }}
            >
              {loading ? 'Đang gửi mã...' : '📩 Gửi Mã Xác Thực OTP'}
            </button>
          </form>
        )}

        {/* ==================== BƯỚC 2: NHẬP MÃ OTP ==================== */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp}>
            {/* HỘP MÃ DEMO PHỤC VỤ ĐỒ ÁN / DEV */}
            {mockOtp && (
              <div style={{
                background: '#ecfdf5',
                border: '1px dashed #10b981',
                borderRadius: '10px',
                padding: '12px 14px',
                marginBottom: '16px',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '12px', color: '#047857', marginBottom: '4px' }}>
                  📩 <b>MÃ OTP DEMO HỆ THỐNG CẤP:</b>
                </div>
                <div style={{
                  fontSize: '22px',
                  fontWeight: '900',
                  color: '#064e3b',
                  letterSpacing: '6px'
                }}>
                  {mockOtp}
                </div>
                <button
                  type="button"
                  onClick={() => setOtp(mockOtp)}
                  style={{
                    marginTop: '8px',
                    background: '#10b981',
                    color: '#ffffff',
                    border: 'none',
                    padding: '5px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    cursor: 'pointer'
                  }}
                >
                  ⚡ Tự động điền mã này
                </button>
              </div>
            )}

            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '13px', fontWeight: '600', color: '#334155', display: 'block', marginBottom: '6px', textAlign: 'center' }}>
                Nhập 6 chữ số mã xác thực:
              </label>
              <input
                type="text"
                required
                maxLength={6}
                placeholder="------"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '8px',
                  border: '2px solid #10b981',
                  fontSize: '22px',
                  fontWeight: 'bold',
                  letterSpacing: '8px',
                  textAlign: 'center',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setStep(1)}
                style={{
                  flex: 1,
                  background: '#f1f5f9',
                  color: '#475569',
                  border: 'none',
                  padding: '11px',
                  borderRadius: '8px',
                  fontWeight: 'bold',
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                &larr; Đổi Số Khác
              </button>
              <button
                type="submit"
                disabled={loading || otp.length < 6}
                className="btn-action-primary"
                style={{
                  flex: 2,
                  padding: '11px',
                  borderRadius: '8px',
                  fontWeight: 'bold',
                  fontSize: '14px'
                }}
              >
                {loading ? 'Đang kiểm tra...' : 'Xác Nhận OTP &rarr;'}
              </button>
            </div>
          </form>
        )}

        {/* ==================== BƯỚC 3: ĐẶT MẬT KHẨU MỚI ==================== */}
        {step === 3 && (
          <form onSubmit={handleResetPassword}>
            <div className="form-group" style={{ marginBottom: '14px' }}>
              <label style={{ fontSize: '13px', fontWeight: '600', color: '#334155', display: 'block', marginBottom: '6px' }}>
                Mật khẩu mới (tối thiểu 6 ký tự):
              </label>
              <input
                type="password"
                required
                placeholder="Nhập mật khẩu mới..."
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '18px' }}>
              <label style={{ fontSize: '13px', fontWeight: '600', color: '#334155', display: 'block', marginBottom: '6px' }}>
                Xác nhận lại mật khẩu mới:
              </label>
              <input
                type="password"
                required
                placeholder="Gõ lại mật khẩu mới..."
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-action-primary"
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '14px',
                fontWeight: 'bold',
                borderRadius: '8px'
              }}
            >
              {loading ? 'Đang lưu mật khẩu...' : '✅ Hoàn Tất & Đổi Mật Khẩu'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default ForgotPasswordModal;
