import React from 'react';

/**
 * SwissBadge: Huy hiệu trạng thái Thụy Sĩ tối giản.
 * Types:
 * - 'available': Slot khả dụng (Chữ xanh emerald, nền xanh nhạt)
 * - 'holding': Giữ slot 5p (Chữ vàng amber, nền vàng nhạt)
 * - 'booked': Kín sân (Chữ xám, nền xám nhạt)
 * - 'black': Nhãn chính đen tuyền
 */
export default function SwissBadge({ type = 'available', children, style = {} }) {
  let badgeStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '3px 8px',
    fontSize: '11px',
    fontWeight: '700',
    fontFamily: 'var(--font-mono, monospace)',
    borderRadius: 'var(--radius-xs, 2px)',
    letterSpacing: '0.2px',
    ...style
  };

  switch (type) {
    case 'available':
      badgeStyle = {
        ...badgeStyle,
        backgroundColor: 'var(--color-swiss-emerald-bg, #ECFDF5)',
        color: 'var(--color-swiss-emerald, #059669)',
        border: '1px solid rgba(5, 150, 105, 0.2)',
      };
      break;
    case 'holding':
      badgeStyle = {
        ...badgeStyle,
        backgroundColor: 'var(--color-swiss-amber-bg, #FFFBEB)',
        color: 'var(--color-swiss-amber, #D97706)',
        border: '1px solid rgba(217, 119, 6, 0.2)',
      };
      break;
    case 'booked':
      badgeStyle = {
        ...badgeStyle,
        backgroundColor: 'var(--color-swiss-subtle, #F1F5F9)',
        color: 'var(--color-swiss-muted, #64748B)',
        border: '1px solid var(--color-swiss-border, #E2E8F0)',
      };
      break;
    case 'black':
      badgeStyle = {
        ...badgeStyle,
        backgroundColor: 'var(--color-swiss-black, #0F172A)',
        color: '#FFFFFF',
      };
      break;
  }

  return (
    <span style={badgeStyle}>
      {children}
    </span>
  );
}
