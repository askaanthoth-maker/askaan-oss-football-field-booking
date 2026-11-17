import React from 'react';
import QRCode from 'qrcode.react';

/**
 * MatchdayTicketStub: Tấm Vé Trận Đấu Giấy Cổ Điển
 * Mô phỏng cuống vé bóng đá thập niên 80-90 với rãnh xé vé, mép đục lỗ và con dấu mộc.
 */
export default function MatchdayTicketStub({
  ticketNumber = '2026-SBX-001',
  pitchName = 'Sân Số 1 (7 Người)',
  date = '17/11/2026',
  timeSlot = '17:30 - 19:00',
  customerName = 'Đội Khách',
  depositAmount = '150.000 VNĐ',
  qrValue = '',
  status = 'confirmed', // 'confirmed' | 'pending' | 'cancelled'
  style = {}
}) {
  return (
    <div
      style={{
        position: 'relative',
        backgroundColor: '#FFFFFF',
        border: '1px solid var(--color-carbon-ink, #141716)',
        borderRadius: 'var(--radius-xs, 2px)',
        boxShadow: 'var(--shadow-ticket, 6px 6px 0px #141716)',
        maxWidth: '380px',
        width: '100%',
        margin: '0 auto',
        overflow: 'hidden',
        ...style
      }}
    >
      {/* VẾT ĐỤC LỖ BÁN NGUYỆT 2 BÊN MÉP (TICKET CUTOUT NOTCHES) */}
      <div
        style={{
          position: 'absolute',
          top: '64%',
          left: '-10px',
          width: '20px',
          height: '20px',
          backgroundColor: 'var(--color-paper-base, #F6F4EE)',
          borderRight: '1px solid var(--color-carbon-ink, #141716)',
          borderRadius: '50%',
          zIndex: 10
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: '64%',
          right: '-10px',
          width: '20px',
          height: '20px',
          backgroundColor: 'var(--color-paper-base, #F6F4EE)',
          borderLeft: '1px solid var(--color-carbon-ink, #141716)',
          borderRadius: '50%',
          zIndex: 10
        }}
      />

      {/* PHẦN ĐẦU VÉ (HEADER) */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '3px double var(--color-carbon-ink, #141716)',
        backgroundColor: '#FAF9F5',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <div style={{
            fontSize: '10px',
            fontFamily: 'var(--font-mono, monospace)',
            letterSpacing: '1px',
            textTransform: 'uppercase',
            color: 'var(--color-ink-muted, #636664)'
          }}>
            OFFICIAL MATCH PASS
          </div>
          <div style={{
            fontFamily: 'var(--font-editorial, serif)',
            fontSize: '18px',
            fontWeight: '700',
            color: 'var(--color-racing-green, #073822)'
          }}>
            SÂN BÓNG XANH F.C
          </div>
        </div>

        <div style={{
          fontFamily: 'var(--font-mono, monospace)',
          fontSize: '11px',
          fontWeight: '700',
          color: 'var(--color-carbon-ink, #141716)',
          border: '1px solid var(--color-carbon-ink, #141716)',
          padding: '2px 6px',
          borderRadius: '2px'
        }}>
          #{ticketNumber}
        </div>
      </div>

      {/* PHẦN THÂN VÉ (MATCH DETAILS) */}
      <div style={{ padding: '18px 20px' }}>
        <div style={{ marginBottom: '12px' }}>
          <div style={{ fontSize: '11px', color: 'var(--color-ink-muted, #636664)', textTransform: 'uppercase' }}>
            Sân Thi Đấu
          </div>
          <div style={{
            fontFamily: 'var(--font-editorial, serif)',
            fontSize: '20px',
            fontWeight: '700',
            color: 'var(--color-carbon-ink, #141716)'
          }}>
            {pitchName}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--color-ink-muted, #636664)', textTransform: 'uppercase' }}>
              Ngày Đá
            </div>
            <div style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: '14px', fontWeight: '700' }}>
              {date}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--color-ink-muted, #636664)', textTransform: 'uppercase' }}>
              Khung Giờ
            </div>
            <div style={{
              fontFamily: 'var(--font-mono, monospace)',
              fontSize: '14px',
              fontWeight: '700',
              color: 'var(--color-racing-green, #073822)'
            }}>
              {timeSlot}
            </div>
          </div>
        </div>

        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#F7F6F0',
          padding: '8px 12px',
          borderRadius: '2px',
          fontSize: '13px'
        }}>
          <span>Đã Cọc: <strong>{depositAmount}</strong></span>
          <span className="club-stamp">
            {status === 'confirmed' ? 'XÁC NHẬN' : 'CHỜ DUYỆT'}
          </span>
        </div>
      </div>

      {/* ĐƯỜNG RÃNH XÉ VÉ (PERFORATION LINE) */}
      <div style={{
        borderBottom: '2px dashed rgba(20, 23, 22, 0.25)',
        margin: '0 12px'
      }} />

      {/* PHẦN ĐUÔI VÉ (CUỐNG CHECK-IN QR) */}
      <div style={{
        padding: '16px 20px',
        backgroundColor: '#FAFAF8',
        textAlign: 'center'
      }}>
        {qrValue ? (
          <div style={{
            display: 'inline-block',
            padding: '8px',
            backgroundColor: '#FFFFFF',
            border: '1px solid var(--color-carbon-ink, #141716)',
            boxShadow: '2px 2px 0px rgba(20, 23, 22, 0.1)',
            marginBottom: '8px'
          }}>
            <QRCode value={qrValue} size={110} />
          </div>
        ) : (
          <div style={{
            width: '110px',
            height: '110px',
            margin: '0 auto 8px',
            border: '1px dashed var(--color-carbon-ink, #141716)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-mono, monospace)',
            fontSize: '11px',
            color: 'var(--color-ink-muted, #636664)'
          }}>
            [ MÃ QR VÉ ]
          </div>
        )}
        <div style={{
          fontSize: '11px',
          color: 'var(--color-ink-muted, #636664)',
          fontStyle: 'italic'
        }}>
          Xuất trình mã QR tại quầy tiếp tân trước giờ bóng lăn 15 phút.
        </div>
      </div>
    </div>
  );
}
