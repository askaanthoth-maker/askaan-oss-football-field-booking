import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';

function VietQRModal({ isOpen, onClose, booking, onPaymentSuccess }) {
  if (!isOpen || !booking) return null;

  const [copiedField, setCopiedField] = useState(null);
  const [settings, setSettings] = useState({
    account_name: 'UNILAND SPORT PARK',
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
  const accountName = settings.account_name || 'UNILAND SPORT PARK';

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
    <div
      className="modal-overlay vietqr-modal"
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1100,
        padding: '20px',
        fontFamily: 'var(--font-sans, sans-serif)'
      }}
    >
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '4px',
        border: '1px solid #CBD5E1',
        borderTop: '4px solid #059669',
        maxWidth: '480px',
        width: '100%',
        padding: '24px',
        textAlign: 'center',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
      }}>
        {/* TIÊU ĐỀ MODAL */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #E2E8F0',
          paddingBottom: '14px',
          marginBottom: '16px'
        }}>
          <div style={{ textAlign: 'left' }}>
            <h3 style={{ margin: 0, color: '#0A3D24', fontSize: '18px', fontWeight: '800' }}>
              💳 Quét Mã QR Thanh Toán
            </h3>
            <span style={{ fontSize: '12px', color: '#64748B', fontFamily: 'var(--font-mono, monospace)' }}>
              Đơn đặt sân #{booking.id} • {booking.pitch_name || 'Sân bóng'}
            </span>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '22px',
              cursor: 'pointer',
              color: '#64748B',
              padding: '2px 8px'
            }}
          >
            &times;
          </button>
        </div>

        {/* HÌNH ẢNH MÃ QR */}
        <div style={{
          backgroundColor: '#FFFFFF',
          padding: '12px',
          borderRadius: '4px',
          border: '1px solid #E2E8F0',
          display: 'inline-block',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
          marginBottom: '16px'
        }}>
          <img
            src={qrUrl}
            alt={`Mã QR Thanh Toán Đơn #${booking.id}`}
            style={{ width: '100%', maxWidth: '260px', height: 'auto', display: 'block', borderRadius: '2px' }}
            loading="lazy"
          />
        </div>

        {/* MẸO HƯỚNG DẪN XANH LỤC SÂN CỎ */}
        <div style={{
          backgroundColor: '#ECFDF5',
          border: '1px solid #A7F3D0',
          borderRadius: '4px',
          padding: '10px 14px',
          fontSize: '12px',
          color: '#047857',
          marginBottom: '16px',
          lineHeight: '1.5',
          textAlign: 'left'
        }}>
          ● <b>Hướng dẫn:</b> {settings.instructions || 'Mở app Ngân hàng hoặc Ví điện tử bất kỳ quét mã QR trên để chuyển khoản tự động chính xác 100%!'}
        </div>

        {/* THÔNG TIN CHUYỂN KHOẢN CHI TIẾT */}
        <div style={{
          backgroundColor: '#F8F9FA',
          borderRadius: '4px',
          border: '1px solid #E2E8F0',
          padding: '14px',
          fontSize: '13px',
          textAlign: 'left',
          marginBottom: '18px'
        }}>
          {/* HÀNG 1: CHỦ TÀI KHOẢN */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ color: '#64748B' }}>Chủ tài khoản:</span>
            <span style={{ fontWeight: '700', color: '#0F172A' }}>{accountName}</span>
          </div>

          {/* HÀNG 2: SỐ TÀI KHOẢN + NÚT SAO CHÉP */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ color: '#64748B' }}>Số tài khoản:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontWeight: '800', color: '#0A3D24', fontFamily: 'var(--font-mono, monospace)', fontSize: '14px' }}>
                {accountNo}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(accountNo, 'accountNo')}
                style={{
                  backgroundColor: copiedField === 'accountNo' ? '#059669' : '#FFFFFF',
                  color: copiedField === 'accountNo' ? '#FFFFFF' : '#0F172A',
                  border: '1px solid #CBD5E1',
                  borderRadius: '2px',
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
            <span style={{ color: '#64748B' }}>Số tiền thanh toán:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontWeight: '800', color: '#059669', fontFamily: 'var(--font-mono, monospace)', fontSize: '15px' }}>
                {amount.toLocaleString('vi-VN')} đ
              </span>
              <button
                type="button"
                onClick={() => handleCopy(amount.toString(), 'amount')}
                style={{
                  backgroundColor: copiedField === 'amount' ? '#059669' : '#FFFFFF',
                  color: copiedField === 'amount' ? '#FFFFFF' : '#0F172A',
                  border: '1px solid #CBD5E1',
                  borderRadius: '2px',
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
            <span style={{ color: '#64748B' }}>Nội dung chuyển:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{
                fontWeight: '700',
                color: '#0A3D24',
                backgroundColor: '#ECFDF5',
                border: '1px solid #A7F3D0',
                padding: '2px 8px',
                borderRadius: '2px',
                fontFamily: 'var(--font-mono, monospace)'
              }}>
                {description}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(description, 'description')}
                style={{
                  backgroundColor: copiedField === 'description' ? '#059669' : '#FFFFFF',
                  color: copiedField === 'description' ? '#FFFFFF' : '#0F172A',
                  border: '1px solid #CBD5E1',
                  borderRadius: '2px',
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
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
          {onPaymentSuccess && (
            <button
              type="button"
              style={{
                padding: '8px 16px',
                borderRadius: '4px',
                backgroundColor: '#059669',
                border: '1px solid #047857',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer'
              }}
              onClick={onPaymentSuccess}
            >
              ✓ Xác Nhận Đã Nhận Tiền
            </button>
          )}
          <button
            type="button"
            style={{
              padding: '8px 16px',
              borderRadius: '4px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
              color: '#0F172A',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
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
