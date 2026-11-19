import React, { createContext, useContext, useState, useCallback, useRef } from 'react';

const ConfirmContext = createContext(null);

// Hệ màu chuẩn Swiss Athletic Minimalist dùng chung cho toàn bộ Modal & Toast
const getSwissTheme = (type) => {
  switch (type) {
    case 'danger':
    case 'error':
      return {
        icon: '!',
        accent: '#DC2626',
        iconBg: '#FEF2F2',
        iconBorder: '#FECACA',
        iconColor: '#DC2626',
        btnBg: '#DC2626',
        btnHover: '#B91C1C',
        label: 'CẢNH BÁO / LỖI',
      };
    case 'warning':
      return {
        icon: '!',
        accent: '#D97706',
        iconBg: '#FFFBEB',
        iconBorder: '#FDE68A',
        iconColor: '#B45309',
        btnBg: '#D97706',
        btnHover: '#B45309',
        label: 'LƯU Ý',
      };
    case 'success':
      return {
        icon: '✓',
        accent: '#059669',
        iconBg: '#ECFDF5',
        iconBorder: '#A7F3D0',
        iconColor: '#047857',
        btnBg: '#059669',
        btnHover: '#047857',
        label: 'THÀNH CÔNG',
      };
    case 'info':
      return {
        icon: 'i',
        accent: '#0284C7',
        iconBg: '#F0F9FF',
        iconBorder: '#BAE6FD',
        iconColor: '#0369A1',
        btnBg: '#0284C7',
        btnHover: '#0369A1',
        label: 'THÔNG BÁO',
      };
    default:
      return {
        icon: '?',
        accent: '#059669',
        iconBg: '#ECFDF5',
        iconBorder: '#A7F3D0',
        iconColor: '#047857',
        btnBg: '#059669',
        btnHover: '#047857',
        label: 'XÁC NHẬN',
      };
  }
};

export function ConfirmProvider({ children }) {
  const [modalState, setModalState] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Xác nhận',
    cancelText: 'Hủy bỏ',
    type: 'primary',
    isAlertOnly: false,
  });

  const [toasts, setToasts] = useState([]);
  const resolverRef = useRef(null);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (arg1, arg2, arg3) => {
      let options = {};
      if (typeof arg1 === 'string') {
        options = { message: arg1, title: arg2 || '', type: arg3 || 'info' };
      } else if (arg1 && typeof arg1 === 'object') {
        options = arg1;
      }
      const {
        title = '',
        message = '',
        type = 'info',
        duration = 3500,
      } = options;

      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, type }]);

      if (duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, duration);
      }
      return id;
    },
    []
  );

  const confirm = useCallback((arg1, arg2, arg3) => {
    let options = {};
    if (typeof arg1 === 'string') {
      options = {
        message: arg1,
        title: arg2 || 'Xác nhận thao tác',
        type: arg3 || 'primary',
      };
    } else if (arg1 && typeof arg1 === 'object') {
      options = arg1;
    }

    const {
      title = 'Xác nhận thao tác',
      message = 'Bạn có chắc chắn muốn thực hiện hành động này?',
      confirmText = 'Đồng ý',
      cancelText = 'Hủy bỏ',
      type = 'primary',
    } = options;

    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setModalState({
        isOpen: true,
        title,
        message,
        confirmText,
        cancelText,
        type,
        isAlertOnly: false,
      });
    });
  }, []);

  const showAlert = useCallback((arg1, arg2, arg3) => {
    let options = {};
    if (typeof arg1 === 'string') {
      options = {
        message: arg1,
        title: arg2 || 'Thông báo',
        type: arg3 || 'info',
      };
    } else if (arg1 && typeof arg1 === 'object') {
      options = arg1;
    }

    const {
      title = 'Thông báo',
      message = '',
      confirmText = 'Đã hiểu',
      type = 'info',
    } = options;

    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setModalState({
        isOpen: true,
        title,
        message,
        confirmText,
        cancelText: '',
        type,
        isAlertOnly: true,
      });
    });
  }, []);

  const handleConfirm = () => {
    setModalState((prev) => ({ ...prev, isOpen: false }));
    if (resolverRef.current) {
      resolverRef.current(true);
      resolverRef.current = null;
    }
  };

  const handleCancel = () => {
    setModalState((prev) => ({ ...prev, isOpen: false }));
    if (resolverRef.current) {
      resolverRef.current(false);
      resolverRef.current = null;
    }
  };

  const currentTheme = getSwissTheme(modalState.type);

  return (
    <ConfirmContext.Provider value={{ confirm, showConfirm: confirm, showAlert, showToast }}>
      {children}

      {/* SWISS ATHLETIC CONFIRM / ALERT MODAL */}
      {modalState.isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '16px',
            animation: 'fadeIn 0.16s ease-out',
          }}
          onClick={handleCancel}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderTop: `4px solid ${currentTheme.accent}`,
              borderRadius: '4px',
              maxWidth: '440px',
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(15, 23, 42, 0.12), 0 8px 10px -6px rgba(15, 23, 42, 0.06)',
              padding: '22px 24px',
              color: '#0F172A',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', paddingBottom: '12px', borderBottom: '1px solid #E2E8F0' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '4px',
                  backgroundColor: currentTheme.iconBg,
                  border: `1px solid ${currentTheme.iconBorder}`,
                  color: currentTheme.iconColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '16px',
                  fontWeight: '800',
                  flexShrink: 0,
                }}
              >
                {currentTheme.icon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '10px', fontWeight: '700', letterSpacing: '0.08em', color: currentTheme.accent, textTransform: 'uppercase', marginBottom: '2px' }}>
                  {currentTheme.label}
                </div>
                <h3
                  style={{
                    margin: 0,
                    fontSize: '16px',
                    fontWeight: '700',
                    color: '#0F172A',
                    lineHeight: '1.35',
                  }}
                >
                  {modalState.title}
                </h3>
              </div>
            </div>

            {/* Body */}
            <div
              style={{
                fontSize: '14px',
                color: '#475569',
                lineHeight: '1.6',
                whiteSpace: 'pre-line',
              }}
            >
              {modalState.message}
            </div>

            {/* Footer Actions */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: '10px',
                marginTop: '6px',
                paddingTop: '12px',
                borderTop: '1px solid #F1F5F9',
              }}
            >
              {!modalState.isAlertOnly && (
                <button
                  type="button"
                  onClick={handleCancel}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '4px',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#FFFFFF',
                    color: '#334155',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#F8FAFC';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#FFFFFF';
                  }}
                >
                  {modalState.cancelText}
                </button>
              )}
              <button
                type="button"
                autoFocus
                onClick={handleConfirm}
                style={{
                  padding: '8px 18px',
                  borderRadius: '4px',
                  border: `1px solid ${currentTheme.btnBg}`,
                  backgroundColor: currentTheme.btnBg,
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = currentTheme.btnHover;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = currentTheme.btnBg;
                }}
              >
                {modalState.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SWISS ATHLETIC TOAST STACK (BOTTOM-RIGHT) */}
      {toasts.length > 0 && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 100000,
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            maxWidth: '380px',
            width: 'calc(100vw - 32px)',
            pointerEvents: 'none',
          }}
        >
          {toasts.map((toast) => {
            const theme = getSwissTheme(toast.type);
            return (
              <div
                key={toast.id}
                role="status"
                style={{
                  pointerEvents: 'auto',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  borderLeft: `4px solid ${theme.accent}`,
                  borderRadius: '4px',
                  padding: '12px 14px',
                  boxShadow: '0 10px 15px -3px rgba(15, 23, 42, 0.1), 0 4px 6px -4px rgba(15, 23, 42, 0.06)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  color: '#0F172A',
                  fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
                }}
              >
                <div
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '4px',
                    backgroundColor: theme.iconBg,
                    border: `1px solid ${theme.iconBorder}`,
                    color: theme.iconColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: '800',
                    flexShrink: 0,
                    marginTop: '1px',
                  }}
                >
                  {theme.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  {toast.title && (
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A', marginBottom: '2px' }}>
                      {toast.title}
                    </div>
                  )}
                  <div style={{ fontSize: '13px', color: '#475569', lineHeight: '1.45', whiteSpace: 'pre-line' }}>
                    {toast.message}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Đóng thông báo"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#94A3B8',
                    fontSize: '16px',
                    lineHeight: 1,
                    cursor: 'pointer',
                    padding: '2px 4px',
                  }}
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const context = useContext(ConfirmContext);
  if (!context) {
    throw new Error('useConfirm must be used within a ConfirmProvider');
  }
  return context;
}
