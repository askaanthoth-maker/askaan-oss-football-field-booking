import React from 'react';

/**
 * EditorialButton: Nút bấm mang phong cách in ấn cổ điển với phản hồi xúc giác cơ học.
 * Variants:
 * - 'primary': Xanh Lục Bảo cổ điển (Racing Green)
 * - 'gold': Vàng Đồng Cúp Vô Địch (Trophy Gold)
 * - 'outline': Nền giấy trắng ngà, viền mực đen
 * - 'danger': Đỏ thẻ phạt
 */
export default function EditorialButton({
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
    fontFamily: 'var(--font-editorial, serif)',
    fontSize: '16px',
    fontWeight: '700',
    letterSpacing: '0.3px',
    padding: '10px 22px',
    border: '1px solid var(--color-carbon-ink, #141716)',
    borderRadius: 'var(--radius-xs, 2px)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.5 : 1,
    width: fullWidth ? '100%' : 'auto',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    transition: 'all 0.15s ease',
    boxShadow: disabled ? 'none' : 'var(--shadow-card, 4px 4px 0px rgba(20, 23, 22, 0.15))',
    textDecoration: 'none',
    ...style
  };

  switch (variant) {
    case 'primary':
      baseStyle = {
        ...baseStyle,
        backgroundColor: 'var(--color-racing-green, #073822)',
        color: '#FFFFFF',
      };
      break;
    case 'gold':
      baseStyle = {
        ...baseStyle,
        backgroundColor: 'var(--color-trophy-gold, #C28E25)',
        color: '#FFFFFF',
      };
      break;
    case 'danger':
      baseStyle = {
        ...baseStyle,
        backgroundColor: 'var(--color-crimson-red, #9E1B32)',
        color: '#FFFFFF',
      };
      break;
    case 'outline':
    default:
      baseStyle = {
        ...baseStyle,
        backgroundColor: 'var(--color-paper-card, #FFFFFF)',
        color: 'var(--color-carbon-ink, #141716)',
      };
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
