import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';

function VietQRModal({ isOpen, onClose, booking, onPaymentSuccess }) {
  if (!isOpen || !booking) return null;

  const [copiedField, setCopiedField] = useState(null);
  const [settings, setSettings] = useState({
    account_name: 'SAN BONG DA ASKAAN',
    account_number: '0987654321',
    bank_code: 'MB',
    qr_image_url: null,
    instructions: 'Mở ứng dụng Ngân hàng hoặc Ví điện tử bất kỳ và Quét mã QR trên để chuyển khoản tự động.'
  });

  // Tải cấu hình thanh toán động từ hệ thống
  useEffect(() => {
    let isMounted = true;
    axiosClient.get('/payment-settings')
      .then((res) => {
        if (isMounted && res.data && res.data.data) {
          setSettings(res.data.data);
        }
      })
      .catch(() => {
        // Dùng fallback mặc định nếu mất kết nối
      });
    return () => { isMounted = false; };
  }, []);

  // Số tiền cần thanh toán
  const amount = Math.round(Number(booking.final_total_amount || booking.total_price || 0));

  // Tự động sinh nội dung chuyển khoản theo mẫu cấu hình của Admin (VD: BOOKING 105)
  const template = settings.content_template || 'BOOKING {id}';
  const description = template
    .replace(/\{id\}/gi, booking.id)
    .replace(/\{phone\}/gi, (booking.customer_phone || '').slice(-4))
    .trim();

  const bankId = settings.bank_code || 'MB';
  const accountNo = settings.account_number || '0987654321';
  const accountName = settings.account_name || 'SAN BONG DA ASKAAN';

  // Nếu Admin đã cài đặt ảnh QR tĩnh riêng thì dùng ảnh đó, ngược lại sinh mã QR tự động
  const qrUrl = settings.qr_image_url && settings.qr_image_url.trim()
    ? settings.qr_image_url.trim()
    : `https://img.vietqr.io/image/${bankId}-${accountNo}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(description)}&accountName=${encodeURIComponent(accountName)}`;

  // Hàm copy vào bộ nhớ tạm
  const handleCopy = (text, fieldName) => {
    if (!text) return;
    try {
      navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => {
        setCopiedField(null);
      }, 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedField(fieldName);
      setTimeout(() => {
        setCopiedField(null);
      }, 2000);
    }
  };

  return (
    <div className="modal-overlay" style={{ zIndex: 1100 }}>
      <div className="modal-box" style={{ maxWidth: '480px', padding: '24px', textAlign: 'center' }}>
        {/* TIÊU ĐỀ MODAL */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #e2e8f0',
          paddingBottom: '12px',
          marginBottom: '16px'
        }}>
          <div style={{ textAlign: 'left' }}>
            <h3 style={{ margin: 0, color: '#064e3b', fontSize: '18px', fontWeight: '800' }}>
              💳 Quét Mã QR Thanh Toán
            </h3>
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              Đơn đặt sân #{booking.id} - {booking.pitch_name || 'Sân bóng'}
            </span>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '22px',
              cursor: 'pointer',
              color: '#64748b'
            }}
          >
            &times;
          </button>
        </div>

        {/* HÌNH ẢNH MÃ QR */}
        <div style={{
          background: '#ffffff',
          padding: '12px',
          borderRadius: '16px',
          border: '1.5px solid #10b981',
          display: 'inline-block',
          boxShadow: '0 4px 14px rgba(16, 185, 129, 0.15)',
          marginBottom: '16px'
        }}>
          <img
            src={qrUrl}
            alt={`Mã QR Thanh Toán Đơn #${booking.id}`}
            style={{ width: '100%', maxWidth: '280px', height: 'auto', display: 'block', borderRadius: '8px' }}
            loading="lazy"
          />
        </div>

        {/* MẸO HƯỚNG DẪN */}
        <div style={{
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: '10px',
          padding: '10px 14px',
          fontSize: '12px',
          color: '#166534',
          marginBottom: '16px',
          lineHeight: '1.5',
          textAlign: 'left'
        }}>
          💡 <b>Hướng dẫn:</b> {settings.instructions || 'Mở ứng dụng Ngân hàng hoặc Ví điện tử bất kỳ và Quét mã QR trên để chuyển khoản tự động chính xác 100%!'}
        </div>

        {/* THÔNG TIN CHUYỂN KHOẢN CHI TIẾT (KHÔNG GHI RÕ TÊN NGÂN HÀNG NÀO) */}
        <div style={{
          background: '#f8fafc',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '14px',
          fontSize: '13px',
          textAlign: 'left',
          marginBottom: '18px'
        }}>
          {/* HÀNG 1: CHỦ TÀI KHOẢN */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ color: '#64748b' }}>Chủ tài khoản:</span>
            <span style={{ fontWeight: 'bold', color: '#0f172a' }}>{accountName}</span>
          </div>

          {/* HÀNG 2: SỐ TÀI KHOẢN + NÚT SAO CHÉP */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ color: '#64748b' }}>Số tài khoản:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontWeight: '800', color: '#047857', fontSize: '14px', letterSpacing: '0.5px' }}>
                {accountNo}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(accountNo, 'accountNo')}
                style={{
                  background: copiedField === 'accountNo' ? '#10b981' : '#e2e8f0',
                  color: copiedField === 'accountNo' ? '#ffffff' : '#334155',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '2px 8px',
                  fontSize: '11px',
                  cursor: 'pointer',
                  fontWeight: '600'
                }}
              >
                {copiedField === 'accountNo' ? '✓ Đã chép' : 'Sao chép'}
              </button>
            </div>
          </div>

          {/* HÀNG 3: SỐ TIỀN + NÚT SAO CHÉP */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ color: '#64748b' }}>Số tiền thanh toán:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontWeight: '900', color: '#dc2626', fontSize: '15px' }}>
                {amount.toLocaleString('vi-VN')} đ
              </span>
              <button
                type="button"
                onClick={() => handleCopy(amount.toString(), 'amount')}
                style={{
                  background: copiedField === 'amount' ? '#10b981' : '#e2e8f0',
                  color: copiedField === 'amount' ? '#ffffff' : '#334155',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '2px 8px',
                  fontSize: '11px',
                  cursor: 'pointer',
                  fontWeight: '600'
                }}
              >
                {copiedField === 'amount' ? '✓ Đã chép' : 'Sao chép'}
              </button>
            </div>
          </div>

          {/* HÀNG 4: NỘI DUNG CHUYỂN KHOẢN + NÚT SAO CHÉP */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#64748b' }}>Nội dung chuyển:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontWeight: '800', color: '#2563eb', background: '#eff6ff', padding: '2px 8px', borderRadius: '4px' }}>
                {description}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(description, 'description')}
                style={{
                  background: copiedField === 'description' ? '#10b981' : '#e2e8f0',
                  color: copiedField === 'description' ? '#ffffff' : '#334155',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '2px 8px',
                  fontSize: '11px',
                  cursor: 'pointer',
                  fontWeight: '600'
                }}
              >
                {copiedField === 'description' ? '✓ Đã chép' : 'Sao chép'}
              </button>
            </div>
          </div>
        </div>

        {/* NÚT THAO TÁC */}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          {onPaymentSuccess && (
            <button
              type="button"
              className="btn-success"
              style={{ padding: '8px 16px', borderRadius: '8px', fontSize: '13px' }}
              onClick={onPaymentSuccess}
            >
              ✓ Xác Nhận Đã Nhận Tiền
            </button>
          )}
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '8px 16px', borderRadius: '8px', fontSize: '13px' }}
            onClick={onClose}
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

export default VietQRModal;
