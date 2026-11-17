import React from 'react';

/**
 * SwissButton: Nút bấm phong cách tối giản Thụy Sĩ.
 * Phẳng phiu, dứt khoát, không bóng mờ.
 * Variants:
 * - 'primary': Đen tuyền (#0F172A), chữ trắng
 * - 'emerald': Xanh sân cỏ (#059669), chữ trắng
 * - 'outline': Nền trắng, viền 1px đen
 * - 'subtle': Nền xám nhạt, chữ đen
 */
export default function SwissButton({
  variant = 'primary',
  children,
  onClick,
  disabled = false,
  fullWidth = false,
  style = {},
  className = '',
  type = 'button'
}) {
  let baseStyle = {
    fontFamily: 'var(--font-sans)',
    fontSize: '14px',
    fontWeight: '600',
    letterSpacing: '-0.2px',
    padding: '10px 18px',
    border: '1px solid var(--color-swiss-border)',
    borderRadius: 'var(--radius-sm, 4px)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.4 : 1,
    width: fullWidth ? '100%' : 'auto',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    transition: 'background-color 0.15s ease, border-color 0.15s ease',
    textDecoration: 'none',
    boxShadow: 'none',
    ...style
  };

  switch (variant) {
    case 'primary':
      baseStyle = {
        ...baseStyle,
        backgroundColor: 'var(--color-swiss-black, #0F172A)',
        color: '#FFFFFF',
        borderColor: 'var(--color-swiss-black, #0F172A)',
      };
      break;
    case 'emerald':
      baseStyle = {
        ...baseStyle,
        backgroundColor: 'var(--color-swiss-emerald, #059669)',
        color: '#FFFFFF',
        borderColor: 'var(--color-swiss-emerald, #059669)',
      };
      break;
    case 'outline':
      baseStyle = {
        ...baseStyle,
        backgroundColor: '#FFFFFF',
        color: 'var(--color-swiss-black, #0F172A)',
        borderColor: 'var(--color-swiss-border-strong, #CBD5E1)',
      };
      break;
    case 'subtle':
      baseStyle = {
        ...baseStyle,
        backgroundColor: 'var(--color-swiss-surface, #F8F9FA)',
        color: 'var(--color-swiss-black, #0F172A)',
        borderColor: 'var(--color-swiss-border, #E2E8F0)',
      };
      break;
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      style={baseStyle}
      className={className}
    >
      {children}
    </button>
  );
}
