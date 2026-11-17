import React from 'react';
import QRCode from 'qrcode.react';

/**
 * PrecisionDigitalPass: Thẻ Vé Kỹ Thuật Số Chuẩn Xác Thụy Sĩ.
 * Tối giản hình học, phẳng phiu, mã QR nét căng.
 */
export default function PrecisionDigitalPass({
  ticketNumber = '2026-SBX-001',
  pitchName = 'Sân 1 (7 Người VIP)',
  date = '17/11/2026',
  timeSlot = '17:30 - 19:00',
  depositAmount = '150.000 VNĐ',
  qrValue = '',
  status = 'confirmed',
  style = {}
}) {
  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid var(--color-swiss-border, #E2E8F0)',
        borderRadius: 'var(--radius-sm, 4px)',
        padding: '20px',
        maxWidth: '380px',
        width: '100%',
        margin: '0 auto',
        boxShadow: 'var(--shadow-subtle, 0 1px 2px rgba(15, 23, 42, 0.05))',
        ...style
      }}
    >
      {/* HEADER VÉ */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: '12px',
        borderBottom: '1px solid var(--color-swiss-border, #E2E8F0)',
        marginBottom: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '10px', height: '10px', backgroundColor: 'var(--color-swiss-emerald, #059669)', borderRadius: '2px' }} />
          <span style={{ fontSize: '13px', fontWeight: '800', letterSpacing: '-0.3px', textTransform: 'uppercase' }}>
            DIGITAL PASS
          </span>
        </div>
        <span style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: '11px', color: 'var(--color-swiss-muted, #64748B)' }}>
          #{ticketNumber}
        </span>
      </div>

      {/* CHI TIẾT TRẬN ĐẤU */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '11px', color: 'var(--color-swiss-muted, #64748B)', textTransform: 'uppercase', marginBottom: '2px' }}>
          Sân Thi Đấu
        </div>
        <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--color-swiss-black, #0F172A)' }}>
          {pitchName}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
        <div>
          <div style={{ fontSize: '11px', color: 'var(--color-swiss-muted, #64748B)', textTransform: 'uppercase', marginBottom: '2px' }}>
            Ngày Đá
          </div>
          <div style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: '13px', fontWeight: '700' }}>
            {date}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '11px', color: 'var(--color-swiss-muted, #64748B)', textTransform: 'uppercase', marginBottom: '2px' }}>
            Khung Giờ
          </div>
          <div style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: '13px', fontWeight: '700', color: 'var(--color-swiss-emerald, #059669)' }}>
            {timeSlot}
          </div>
        </div>
      </div>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'var(--color-swiss-surface, #F8F9FA)',
        padding: '10px 12px',
        border: '1px solid var(--color-swiss-border, #E2E8F0)',
        borderRadius: 'var(--radius-xs, 2px)',
        fontSize: '13px',
        marginBottom: '16px'
      }}>
        <span>Đã Cọc: <strong>{depositAmount}</strong></span>
        <span style={{
          fontSize: '11px',
          fontWeight: '700',
          color: status === 'confirmed' ? 'var(--color-swiss-emerald, #059669)' : 'var(--color-swiss-amber, #D97706)',
          backgroundColor: status === 'confirmed' ? 'var(--color-swiss-emerald-bg, #ECFDF5)' : 'var(--color-swiss-amber-bg, #FFFBEB)',
          padding: '2px 8px',
          borderRadius: '2px'
        }}>
          {status === 'confirmed' ? '● ĐÃ XÁC NHẬN' : '● CHỜ DUYỆT'}
        </span>
      </div>

      {/* KHUNG MÃ QR */}
      <div style={{
        textAlign: 'center',
        padding: '16px',
        border: '1px dashed var(--color-swiss-border, #E2E8F0)',
        borderRadius: 'var(--radius-xs, 2px)',
        backgroundColor: '#FFFFFF'
      }}>
        {qrValue ? (
          <div style={{ display: 'inline-block', marginBottom: '8px' }}>
            <QRCode value={qrValue} size={110} />
          </div>
        ) : (
          <div style={{
            width: '110px',
            height: '110px',
            margin: '0 auto 8px',
            backgroundColor: 'var(--color-swiss-surface, #F8F9FA)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-mono, monospace)',
            fontSize: '11px',
            color: 'var(--color-swiss-muted, #64748B)'
          }}>
            [ MÃ QR VÉ ]
          </div>
        )}
        <div style={{ fontSize: '11px', color: 'var(--color-swiss-muted, #64748B)' }}>
          Xuất trình mã QR tại quầy tiếp tân để nhận sân nhanh chóng.
        </div>
      </div>
    </div>
  );
}
