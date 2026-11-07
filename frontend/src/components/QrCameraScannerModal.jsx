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
          fps: 10,
          qrbox: { width: 250, height: 250 },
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
          (errorMessage) => {
            // Lỗi frame không có mã QR (bình thường trong quá trình quét)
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
    <div className="modal-overlay" style={{ zIndex: 9999 }}>
      <div className="modal-box" style={{ maxWidth: '480px', textAlign: 'center', padding: '20px' }}>
        <div className="modal-header" style={{ marginBottom: '14px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', color: '#064e3b', display: 'flex', alignItems: 'center', gap: '8px' }}>
            📷 Quét Mã Vé Check-in Bằng Camera
          </h3>
          <button className="btn-close" onClick={onClose}>&times;</button>
        </div>

        <p style={{ fontSize: '13px', color: '#64748b', margin: '0 0 14px 0' }}>
          Hướng camera vào mã QR vé điện tử trên điện thoại của khách để check-in tự động vào sân:
        </p>

        {errorMessage ? (
          <div style={{
            background: '#fef2f2',
            border: '1px solid #ef4444',
            color: '#b91c1c',
            padding: '16px',
            borderRadius: '10px',
            fontSize: '13px',
            marginBottom: '16px',
            lineHeight: '1.5'
          }}>
            ⚠️ <b>Lỗi truy cập Camera:</b>
            <div style={{ marginTop: '6px' }}>{errorMessage}</div>
          </div>
        ) : (
          <div style={{
            position: 'relative',
            borderRadius: '12px',
            overflow: 'hidden',
            background: '#0f172a',
            margin: '0 auto 16px auto',
            minHeight: '280px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
          }}>
            <div id={scannerContainerId} style={{ width: '100%', minHeight: '280px' }}></div>
            {isScanning && (
              <div style={{
                position: 'absolute',
                bottom: '10px',
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'rgba(0,0,0,0.65)',
                color: '#10b981',
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '11px',
                fontWeight: 'bold',
                pointerEvents: 'none'
              }}>
                🟢 Camera Đang Quét...
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            style={{ padding: '8px 24px', fontSize: '14px', borderRadius: '8px' }}
          >
            Đóng Camera
          </button>
        </div>
      </div>
    </div>
  );
}

export default QrCameraScannerModal;
