import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

function QrCameraScannerModal({ isOpen, onClose, onScanSuccess }) {
  const [errorMessage, setErrorMessage] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const html5QrCodeRef = useRef(null);
  const scannerContainerId = 'qr-camera-stream-reader';

  useEffect(() => {
    if (!isOpen) return;

    let html5QrCode = null;
    let isStopped = false;

    const startScanner = async () => {
      try {
        setErrorMessage('');
        setIsScanning(true);

        html5QrCode = new Html5Qrcode(scannerContainerId);
        html5QrCodeRef.current = html5QrCode;

        const config = {
          fps: 15,
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1.0
        };

        await html5QrCode.start(
          { facingMode: 'environment' },
          config,
          (decodedText) => {
            if (isStopped) return;
            isStopped = true;
            console.log('📷 [QR CAMERA] Đã quét thành công mã:', decodedText);

            // Dừng camera và trả kết quả
            html5QrCode.stop().then(() => {
              html5QrCode.clear();
              setIsScanning(false);
              onScanSuccess(decodedText);
            }).catch(err => {
              console.warn('Lỗi khi dừng camera:', err);
              setIsScanning(false);
              onScanSuccess(decodedText);
            });
          },
          () => {
            // Frame không có mã QR (bình thường trong quá trình quét)
          }
        );
      } catch (err) {
        console.error('Không thể khởi động Camera:', err);
        setErrorMessage(
          err.message || 'Không thể truy cập camera. Vui lòng cấp quyền camera trong cài đặt trình duyệt của bạn!'
        );
        setIsScanning(false);
      }
    };

    // Đợi 200ms để DOM render div container
    const timer = setTimeout(() => {
      startScanner();
    }, 200);

    return () => {
      clearTimeout(timer);
      if (html5QrCodeRef.current) {
        html5QrCodeRef.current.stop().then(() => {
          html5QrCodeRef.current.clear();
        }).catch(() => {});
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.55)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '20px',
      fontFamily: 'var(--font-sans, sans-serif)'
    }}>
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '4px',
        border: '1px solid #CBD5E1',
        borderTop: '4px solid #059669',
        maxWidth: '480px',
        width: '100%',
        textAlign: 'center',
        padding: '24px',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15)'
      }}>
        {/* HEADER MODAL */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '14px',
          borderBottom: '1px solid #E2E8F0',
          paddingBottom: '12px'
        }}>
          <div style={{ textAlign: 'left' }}>
            <h3 style={{ margin: 0, fontSize: '16px', color: '#0A3D24', fontWeight: '800' }}>
              📷 Trạm Quét Camera // Check-in Siêu Tốc
            </h3>
            <span style={{ fontSize: '11px', color: '#059669', fontFamily: 'var(--font-mono, monospace)', fontWeight: '700' }}>
              SWISS VIEWFINDER SCANNER
            </span>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '22px',
              color: '#64748B',
              cursor: 'pointer',
              padding: '2px 8px'
            }}
          >
            &times;
          </button>
        </div>

        <p style={{ fontSize: '13px', color: '#64748B', margin: '0 0 16px 0', textAlign: 'left' }}>
          Hướng ống kính vào mã QR trên vé Match Day Pass của khách hàng để check-in tức thì:
        </p>

        {errorMessage ? (
          <div style={{
            backgroundColor: '#FEF2F2',
            border: '1px solid #FCA5A5',
            color: '#DC2626',
            padding: '14px',
            borderRadius: '4px',
            fontSize: '12px',
            marginBottom: '16px',
            lineHeight: '1.5',
            textAlign: 'left'
          }}>
            ⚠️ <b>Lỗi truy cập Camera:</b>
            <div style={{ marginTop: '4px' }}>{errorMessage}</div>
          </div>
        ) : (
          <div style={{
            position: 'relative',
            borderRadius: '4px',
            overflow: 'hidden',
            backgroundColor: '#0F172A',
            border: '1px solid #334155',
            margin: '0 auto 18px auto',
            minHeight: '280px'
          }}>
            <div id={scannerContainerId} style={{ width: '100%', minHeight: '280px' }}></div>

            {/* KHUNG NGẮM SWISS VIEWFINDER 4 GÓC */}
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: '200px',
              height: '200px',
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
              border: '1px dashed rgba(255, 255, 255, 0.4)'
            }}>
              {/* Góc trên-trái */}
              <div style={{ position: 'absolute', top: '-2px', left: '-2px', width: '18px', height: '18px', borderTop: '3px solid #059669', borderLeft: '3px solid #059669' }}></div>
              {/* Góc trên-phải */}
              <div style={{ position: 'absolute', top: '-2px', right: '-2px', width: '18px', height: '18px', borderTop: '3px solid #059669', borderRight: '3px solid #059669' }}></div>
              {/* Góc dưới-trái */}
              <div style={{ position: 'absolute', bottom: '-2px', left: '-2px', width: '18px', height: '18px', borderBottom: '3px solid #059669', borderLeft: '3px solid #059669' }}></div>
              {/* Góc dưới-phải */}
              <div style={{ position: 'absolute', bottom: '-2px', right: '-2px', width: '18px', height: '18px', borderBottom: '3px solid #059669', borderRight: '3px solid #059669' }}></div>
            </div>

            {isScanning && (
              <div style={{
                position: 'absolute',
                bottom: '12px',
                left: '50%',
                transform: 'translateX(-50%)',
                backgroundColor: 'rgba(15, 23, 42, 0.85)',
                color: '#10B981',
                padding: '4px 14px',
                borderRadius: '2px',
                fontSize: '11px',
                fontFamily: 'var(--font-mono, monospace)',
                fontWeight: '700',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                pointerEvents: 'none'
              }}>
                ● CAMERA ĐANG HOẠT ĐỘNG
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 20px',
              fontSize: '13px',
              borderRadius: '4px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
              color: '#0F172A',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Đóng Trạm Quét
          </button>
        </div>
      </div>
    </div>
  );
}

export default QrCameraScannerModal;
