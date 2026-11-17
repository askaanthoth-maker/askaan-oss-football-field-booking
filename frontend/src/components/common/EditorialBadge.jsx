import React from 'react';

/**
 * EditorialBadge: Huy hiệu trạng thái theo phong cách Tạp chí thể thao cổ điển.
 * Types:
 * - 'available': Slot còn trống (Nền xanh nhạt, chữ xanh lục bảo)
 * - 'holding': Đang giữ slot 5 phút (Nền vàng nhạt, viền vàng đồng)
 * - 'booked': Đã cọc / kín sân (Nền xám chì nhạt, viền mực)
 * - 'gold': Điểm nhấn Cúp vô địch / Giờ vàng
 * - 'danger': Hủy / Cảnh báo
 */
export default function EditorialBadge({ type = 'available', children, style = {} }) {
  let badgeStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '3px 8px',
    fontSize: '11px',
    fontWeight: '700',
    fontFamily: 'var(--font-mono, monospace)',
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
    borderRadius: 'var(--radius-xs, 2px)',
    border: '1px solid var(--color-carbon-ink, #141716)',
    boxShadow: '1px 1px 0px rgba(20, 23, 22, 0.1)',
    ...style
  };

  switch (type) {
    case 'available':
      badgeStyle = {
        ...badgeStyle,
        backgroundColor: 'var(--color-green-light, #E8F2EC)',
        color: 'var(--color-racing-green, #073822)',
        borderColor: 'var(--color-racing-green, #073822)',
      };
      break;
    case 'holding':
      badgeStyle = {
        ...badgeStyle,
        backgroundColor: 'var(--color-gold-light, #FEF3C7)',
        color: '#92400E',
        borderColor: 'var(--color-trophy-gold, #C28E25)',
      };
      break;
    case 'booked':
      badgeStyle = {
        ...badgeStyle,
        backgroundColor: '#F1F0EA',
        color: 'var(--color-ink-muted, #636664)',
        borderColor: 'rgba(20, 23, 22, 0.2)',
      };
      break;
    case 'gold':
      badgeStyle = {
        ...badgeStyle,
        backgroundColor: 'var(--color-trophy-gold, #C28E25)',
        color: '#FFFFFF',
        borderColor: 'var(--color-carbon-ink, #141716)',
      };
      break;
    case 'danger':
      badgeStyle = {
        ...badgeStyle,
        backgroundColor: '#FEE2E2',
        color: 'var(--color-crimson-red, #9E1B32)',
        borderColor: 'var(--color-crimson-red, #9E1B32)',
      };
      break;
    default:
      badgeStyle = {
        ...badgeStyle,
        backgroundColor: 'var(--color-paper-card, #FFFFFF)',
        color: 'var(--color-carbon-ink, #141716)',
      };
  }

  return (
    <span style={badgeStyle}>
      {children}
    </span>
  );
}
