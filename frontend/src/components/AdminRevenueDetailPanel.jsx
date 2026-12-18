import React, { useState, useMemo } from 'react';

function calcHours(startTime, endTime) {
  if (!startTime || !endTime) return 0;
  const [sh, sm] = String(startTime).slice(0, 5).split(':').map(Number);
  const [eh, em] = String(endTime).slice(0, 5).split(':').map(Number);
  if (!Number.isFinite(sh) || !Number.isFinite(eh)) return 0;
  const diff = (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0));
  return diff > 0 ? diff / 60 : 0;
}

function escapeCsv(val) {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function AdminRevenueDetailPanel({ allBookings = [], pitches = [] }) {
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const [filterMode, setFilterMode] = useState('month'); // today | day | month | year | range | all
  const [customDate, setCustomDate] = useState(todayStr);
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [rangeFrom, setRangeFrom] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`);
  const [rangeTo, setRangeTo] = useState(todayStr);

  const periodLabel = useMemo(() => {
    switch (filterMode) {
      case 'today': return `Hôm nay (${todayStr})`;
      case 'day': return `Ngày ${customDate}`;
      case 'month': return `Tháng ${String(selectedMonth).padStart(2, '0')}/${selectedYear}`;
      case 'year': return `Năm ${selectedYear}`;
      case 'range': return `Từ ${rangeFrom || '...'} đến ${rangeTo || '...'}`;
      default: return 'Toàn bộ thời gian';
    }
  }, [filterMode, todayStr, customDate, selectedMonth, selectedYear, rangeFrom, rangeTo]);

  // Lọc danh sách đơn theo kỳ chọn
  const periodBookings = useMemo(() => {
    const monthPrefix = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;
    const yearPrefix = `${selectedYear}-`;

    return allBookings.filter((b) => {
      const bDate = String(b.booking_date || '').split('T')[0];
      if (!bDate) return false;
      if (filterMode === 'today') return bDate === todayStr;
      if (filterMode === 'day') return bDate === customDate;
      if (filterMode === 'month') return bDate.startsWith(monthPrefix);
      if (filterMode === 'year') return bDate.startsWith(yearPrefix);
      if (filterMode === 'range') {
        if (rangeFrom && bDate < rangeFrom) return false;
        if (rangeTo && bDate > rangeTo) return false;
        return true;
      }
      return true;
    });
  }, [allBookings, filterMode, todayStr, customDate, selectedMonth, selectedYear, rangeFrom, rangeTo]);

  // Tổng hợp chi tiết doanh thu
  const report = useMemo(() => {
    let totalRevenue = 0;
    let pitchRevenue = 0;
    let serviceRevenue = 0;
    let activeCount = 0;

    let paidAmount = 0;
    let paidCount = 0;
    let depositedAmount = 0;
    let depositedCount = 0;
    let unpaidAmount = 0;
    let unpaidCount = 0;

    let cancelledAmount = 0;
    let cancelledCount = 0;

    const pitchMap = new Map();
    const serviceMap = new Map();
    const timelineMap = new Map();
    const groupByMonth = (filterMode === 'year' || filterMode === 'all');

    for (const b of periodBookings) {
      const status = String(b.status || '').toLowerCase();
      const payStatus = String(b.payment_status || 'unpaid').toLowerCase();
      const pPrice = Number(b.pitch_price ?? b.total_price ?? 0);
      const sPrice = Number(b.total_service_price || 0);
      const bTotal = Number(b.total_price ?? (pPrice + sPrice));

      if (status === 'cancelled') {
        cancelledCount += 1;
        cancelledAmount += bTotal;
        continue;
      }

      activeCount += 1;
      pitchRevenue += pPrice;
      serviceRevenue += sPrice;
      totalRevenue += bTotal;

      if (payStatus === 'paid') {
        paidCount += 1;
        paidAmount += bTotal;
      } else if (payStatus === 'deposited') {
        depositedCount += 1;
        depositedAmount += bTotal;
      } else {
        unpaidCount += 1;
        unpaidAmount += bTotal;
      }

      // 1. Gom theo sân
      const pitchKey = b.pitch_name || `Sân #${b.pitch_id}`;
      const hrs = calcHours(b.start_time, b.end_time);
      if (!pitchMap.has(pitchKey)) {
        pitchMap.set(pitchKey, {
          name: pitchKey,
          type: b.pitch_type || '',
          count: 0,
          hours: 0,
          pitchRevenue: 0,
          serviceRevenue: 0,
          totalRevenue: 0
        });
      }
      const pItem = pitchMap.get(pitchKey);
      pItem.count += 1;
      pItem.hours += hrs;
      pItem.pitchRevenue += pPrice;
      pItem.serviceRevenue += sPrice;
      pItem.totalRevenue += bTotal;

      // 2. Gom theo dịch vụ bán ra
      const svcs = Array.isArray(b.services) ? b.services : [];
      for (const s of svcs) {
        const sName = s.service_name || s.name || 'Dịch vụ';
        const qty = Number(s.quantity || 0);
        const itemTotal = Number(s.total_item_price ?? (qty * Number(s.unit_price || 0)));
        if (qty <= 0) continue;
        if (!serviceMap.has(sName)) {
          serviceMap.set(sName, {
            name: sName,
            unit: s.unit || '',
            quantity: 0,
            revenue: 0
          });
        }
        const sItem = serviceMap.get(sName);
        sItem.quantity += qty;
        sItem.revenue += itemTotal;
      }

      // 3. Gom theo Ngày hoặc Tháng
      const bDate = String(b.booking_date || '').split('T')[0];
      const timeKey = groupByMonth ? bDate.slice(0, 7) : bDate;
      if (!timelineMap.has(timeKey)) {
        timelineMap.set(timeKey, {
          key: timeKey,
          count: 0,
          pitchRevenue: 0,
          serviceRevenue: 0,
          paidAmount: 0,
          uncollectedAmount: 0,
          totalRevenue: 0
        });
      }
      const tItem = timelineMap.get(timeKey);
      tItem.count += 1;
      tItem.pitchRevenue += pPrice;
      tItem.serviceRevenue += sPrice;
      tItem.totalRevenue += bTotal;
      if (payStatus === 'paid') tItem.paidAmount += bTotal;
      else tItem.uncollectedAmount += bTotal;
    }

    const byPitch = Array.from(pitchMap.values()).sort((a, b) => b.totalRevenue - a.totalRevenue);
    const byService = Array.from(serviceMap.values()).sort((a, b) => b.revenue - a.revenue);
    const timeline = Array.from(timelineMap.values()).sort((a, b) => b.key.localeCompare(a.key));

    const pitchPct = totalRevenue > 0 ? Math.round((pitchRevenue / totalRevenue) * 100) : 0;
    const servicePct = totalRevenue > 0 ? (100 - pitchPct) : 0;

    return {
      totalRevenue,
      pitchRevenue,
      serviceRevenue,
      pitchPct,
      servicePct,
      activeCount,
      paidAmount,
      paidCount,
      depositedAmount,
      depositedCount,
      unpaidAmount,
      unpaidCount,
      cancelledAmount,
      cancelledCount,
      byPitch,
      byService,
      timeline,
      groupByMonth
    };
  }, [periodBookings, filterMode]);

  const handleExportCsv = () => {
    const lines = [];
    lines.push(['BÁO CÁO CHI TIẾT DOANH THU — UNILAND SPORT PARK', periodLabel].map(escapeCsv).join(','));
    lines.push('');
    lines.push(['TỔNG QUAN', 'Giá trị'].map(escapeCsv).join(','));
    lines.push(['Tổng doanh thu (không gồm đơn hủy)', report.totalRevenue].map(escapeCsv).join(','));
    lines.push(['Doanh thu tiền sân', report.pitchRevenue].map(escapeCsv).join(','));
    lines.push(['Doanh thu dịch vụ & nước uống', report.serviceRevenue].map(escapeCsv).join(','));
    lines.push(['Đã thu 100% (paid)', report.paidAmount].map(escapeCsv).join(','));
    lines.push(['Đã đặt cọc (deposited)', report.depositedAmount].map(escapeCsv).join(','));
    lines.push(['Chưa thu (unpaid)', report.unpaidAmount].map(escapeCsv).join(','));
    lines.push(['Đơn đã hủy (số đơn)', report.cancelledCount].map(escapeCsv).join(','));
    lines.push('');
    lines.push(['DOANH THU THEO SÂN', 'Loại sân', 'Số lượt', 'Tổng giờ', 'Tiền sân', 'Tiền dịch vụ', 'Tổng doanh thu'].map(escapeCsv).join(','));
    for (const p of report.byPitch) {
      lines.push([p.name, p.type, p.count, p.hours.toFixed(1), p.pitchRevenue, p.serviceRevenue, p.totalRevenue].map(escapeCsv).join(','));
    }
    lines.push('');
    lines.push(['DOANH THU THEO DỊCH VỤ', 'Đơn vị', 'Số lượng bán', 'Doanh thu'].map(escapeCsv).join(','));
    for (const s of report.byService) {
      lines.push([s.name, s.unit, s.quantity, s.revenue].map(escapeCsv).join(','));
    }
    lines.push('');
    lines.push([report.groupByMonth ? 'THÁNG' : 'NGÀY', 'Số đơn', 'Tiền sân', 'Tiền dịch vụ', 'Đã thu 100%', 'Chưa thu / Cọc', 'Tổng doanh thu'].map(escapeCsv).join(','));
    for (const t of report.timeline) {
      lines.push([t.key, t.count, t.pitchRevenue, t.serviceRevenue, t.paidAmount, t.uncollectedAmount, t.totalRevenue].map(escapeCsv).join(','));
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao-cao-doanh-thu-${filterMode}-${todayStr}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* HEADER + BỘ LỌC KỲ BÁO CÁO */}
      <div className="panel-card" style={{ padding: '18px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
          <div>
            <h2 className="panel-title" style={{ margin: 0 }}>💰 Báo Cáo Chi Tiết Doanh Thu</h2>
            <p className="panel-subtitle" style={{ margin: '4px 0 0 0' }}>
              Kỳ báo cáo: <strong>{periodLabel}</strong> ({report.activeCount} đơn hợp lệ • {report.cancelledCount} đơn hủy)
            </p>
          </div>
          <button
            type="button"
            className="btn-action-primary"
            onClick={handleExportCsv}
            style={{ padding: '8px 14px', fontSize: '12.5px', fontWeight: 700 }}
          >
            📥 Xuất Excel (CSV)
          </button>
        </div>

        {/* Các nút chọn chế độ thời gian */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          {[
            { id: 'today', label: 'Hôm nay' },
            { id: 'day', label: 'Theo ngày' },
            { id: 'month', label: 'Theo tháng' },
            { id: 'year', label: 'Theo năm' },
            { id: 'range', label: '📅 Từ ngày – Đến ngày' },
            { id: 'all', label: 'Toàn bộ' }
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setFilterMode(m.id)}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                border: filterMode === m.id ? '1.5px solid #047857' : '1px solid #cbd5e1',
                background: filterMode === m.id ? '#059669' : '#ffffff',
                color: filterMode === m.id ? '#ffffff' : '#334155'
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Ô nhập chi tiết theo chế độ */}
        {filterMode === 'day' && (
          <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 700 }}>Chọn ngày:</span>
            <input
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #059669', fontSize: '13px', fontWeight: 700 }}
            />
          </div>
        )}

        {filterMode === 'month' && (
          <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', fontWeight: 700 }}>Tháng &amp; Năm:</span>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #059669', fontSize: '13px', fontWeight: 700 }}
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                <option key={m} value={m}>Tháng {m}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #059669', fontSize: '13px', fontWeight: 700 }}
            >
              {[2024, 2025, 2026, 2027, 2028].map(y => (
                <option key={y} value={y}>Năm {y}</option>
              ))}
            </select>
          </div>
        )}

        {filterMode === 'year' && (
          <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 700 }}>Chọn năm:</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #059669', fontSize: '13px', fontWeight: 700 }}
            >
              {[2024, 2025, 2026, 2027, 2028].map(y => (
                <option key={y} value={y}>Năm {y}</option>
              ))}
            </select>
          </div>
        )}

        {filterMode === 'range' && (
          <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <label style={{ fontSize: '12px', fontWeight: 700 }}>
              Từ ngày:{' '}
              <input
                type="date"
                value={rangeFrom}
                onChange={(e) => setRangeFrom(e.target.value)}
                style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #059669', fontSize: '13px', marginLeft: '4px' }}
              />
            </label>
            <label style={{ fontSize: '12px', fontWeight: 700 }}>
              Đến ngày:{' '}
              <input
                type="date"
                value={rangeTo}
                onChange={(e) => setRangeTo(e.target.value)}
                style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #059669', fontSize: '13px', marginLeft: '4px' }}
              />
            </label>
          </div>
        )}
      </div>

      {/* KHỐI 1: CƠ CẤU NGUỒN THU & TÌNH TRẠNG THU TIỀN */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
        <div className="panel-card" style={{ padding: '14px 16px', borderLeft: '4px solid #059669' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#047857' }}>💰 TỔNG DOANH THU KỲ</div>
          <div style={{ fontSize: '22px', fontWeight: 900, color: '#064e3b', marginTop: '4px' }}>
            {report.totalRevenue.toLocaleString('vi-VN')} đ
          </div>
          <div style={{ fontSize: '11.5px', color: '#475569', marginTop: '4px' }}>
            🏟️ Tiền sân: <b>{report.pitchRevenue.toLocaleString('vi-VN')}đ</b> ({report.pitchPct}%)
          </div>
          <div style={{ fontSize: '11.5px', color: '#475569' }}>
            🥤 Dịch vụ: <b>{report.serviceRevenue.toLocaleString('vi-VN')}đ</b> ({report.servicePct}%)
          </div>
        </div>

        <div className="panel-card" style={{ padding: '14px 16px', borderLeft: '4px solid #10b981' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#059669' }}>✅ ĐÃ THU 100% (PAID)</div>
          <div style={{ fontSize: '22px', fontWeight: 900, color: '#059669', marginTop: '4px' }}>
            {report.paidAmount.toLocaleString('vi-VN')} đ
          </div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '6px' }}>
            {report.paidCount} đơn đã hoàn tất thanh toán
          </div>
        </div>

        <div className="panel-card" style={{ padding: '14px 16px', borderLeft: '4px solid #f59e0b' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#b45309' }}>⏳ ĐÃ CỌC / CHƯA THU</div>
          <div style={{ fontSize: '22px', fontWeight: 900, color: '#b45309', marginTop: '4px' }}>
            {(report.depositedAmount + report.unpaidAmount).toLocaleString('vi-VN')} đ
          </div>
          <div style={{ fontSize: '11.5px', color: '#475569', marginTop: '4px' }}>
            Đã cọc: <b>{report.depositedAmount.toLocaleString('vi-VN')}đ</b> ({report.depositedCount} đơn)
          </div>
          <div style={{ fontSize: '11.5px', color: '#dc2626' }}>
            Chưa thu: <b>{report.unpaidAmount.toLocaleString('vi-VN')}đ</b> ({report.unpaidCount} đơn)
          </div>
        </div>

        <div className="panel-card" style={{ padding: '14px 16px', borderLeft: '4px solid #ef4444' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#b91c1c' }}>❌ ĐƠN ĐÃ HỦY</div>
          <div style={{ fontSize: '22px', fontWeight: 900, color: '#b91c1c', marginTop: '4px' }}>
            {report.cancelledCount} đơn
          </div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '6px' }}>
            Giá trị hủy: {report.cancelledAmount.toLocaleString('vi-VN')} đ (không tính vào doanh thu)
          </div>
        </div>
      </div>

      {/* KHỐI 2 & 3: BẢNG DOANH THU THEO TỪNG SÂN & THEO DỊCH VỤ */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '16px' }}>
        {/* Theo sân */}
        <div className="panel-card" style={{ padding: '16px' }}>
          <h3 className="panel-title" style={{ margin: '0 0 12px 0', fontSize: '15px' }}>
            🏟️ Doanh Thu Theo Từng Sân ({report.byPitch.length}/{pitches.length} sân có đơn)
          </h3>
          {report.byPitch.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
              Chưa có doanh thu sân nào trong kỳ này.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ width: '100%', fontSize: '12.5px' }}>
                <thead>
                  <tr>
                    <th>Sân bóng</th>
                    <th style={{ textAlign: 'center' }}>Lượt</th>
                    <th style={{ textAlign: 'center' }}>Giờ</th>
                    <th style={{ textAlign: 'right' }}>Tiền sân</th>
                    <th style={{ textAlign: 'right' }}>Dịch vụ</th>
                    <th style={{ textAlign: 'right' }}>Tổng</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byPitch.map((p) => {
                    const pct = report.totalRevenue > 0 ? Math.round((p.totalRevenue / report.totalRevenue) * 100) : 0;
                    return (
                      <tr key={p.name}>
                        <td>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>{p.name}</div>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>{p.type} • {pct}%</div>
                        </td>
                        <td style={{ textAlign: 'center', fontWeight: 700 }}>{p.count}</td>
                        <td style={{ textAlign: 'center' }}>{p.hours.toFixed(1)}h</td>
                        <td style={{ textAlign: 'right' }}>{p.pitchRevenue.toLocaleString('vi-VN')}đ</td>
                        <td style={{ textAlign: 'right', color: '#b45309' }}>{p.serviceRevenue.toLocaleString('vi-VN')}đ</td>
                        <td style={{ textAlign: 'right', fontWeight: 800, color: '#059669' }}>
                          {p.totalRevenue.toLocaleString('vi-VN')}đ
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Theo dịch vụ */}
        <div className="panel-card" style={{ padding: '16px' }}>
          <h3 className="panel-title" style={{ margin: '0 0 12px 0', fontSize: '15px' }}>
            🥤 Doanh Thu Theo Dịch Vụ Bán Ra ({report.byService.length} món)
          </h3>
          {report.byService.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
              Chưa có dịch vụ/nước uống nào được bán trong kỳ này.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ width: '100%', fontSize: '12.5px' }}>
                <thead>
                  <tr>
                    <th>Tên dịch vụ</th>
                    <th style={{ textAlign: 'center' }}>SL bán</th>
                    <th style={{ textAlign: 'right' }}>Doanh thu</th>
                    <th style={{ textAlign: 'right' }}>Tỷ trọng</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byService.map((s) => {
                    const pct = report.serviceRevenue > 0 ? Math.round((s.revenue / report.serviceRevenue) * 100) : 0;
                    return (
                      <tr key={s.name}>
                        <td>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>{s.name}</div>
                          {s.unit && <div style={{ fontSize: '11px', color: '#64748b' }}>Đơn vị: {s.unit}</div>}
                        </td>
                        <td style={{ textAlign: 'center', fontWeight: 700 }}>x{s.quantity}</td>
                        <td style={{ textAlign: 'right', fontWeight: 800, color: '#b45309' }}>
                          {s.revenue.toLocaleString('vi-VN')}đ
                        </td>
                        <td style={{ textAlign: 'right', color: '#475569', fontWeight: 600 }}>{pct}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* KHỐI 4: BẢNG TỔNG HỢP THEO NGÀY / THÁNG */}
      <div className="panel-card" style={{ padding: '16px' }}>
        <h3 className="panel-title" style={{ margin: '0 0 12px 0', fontSize: '15px' }}>
          📅 Chi Tiết Doanh Thu Theo {report.groupByMonth ? 'Tháng' : 'Ngày'} ({report.timeline.length} {report.groupByMonth ? 'tháng' : 'ngày'})
        </h3>
        {report.timeline.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
            Không có dữ liệu doanh thu trong kỳ đã chọn.
          </div>
        ) : (
          <div style={{ overflowX: 'auto', maxHeight: '360px', overflowY: 'auto' }}>
            <table className="data-table" style={{ width: '100%', fontSize: '12.5px' }}>
              <thead>
                <tr>
                  <th>{report.groupByMonth ? 'Tháng' : 'Ngày'}</th>
                  <th style={{ textAlign: 'center' }}>Số đơn</th>
                  <th style={{ textAlign: 'right' }}>Tiền sân</th>
                  <th style={{ textAlign: 'right' }}>Tiền dịch vụ</th>
                  <th style={{ textAlign: 'right' }}>Đã thu 100%</th>
                  <th style={{ textAlign: 'right' }}>Chưa thu / Cọc</th>
                  <th style={{ textAlign: 'right' }}>Tổng doanh thu</th>
                </tr>
              </thead>
              <tbody>
                {report.timeline.map((row) => (
                  <tr key={row.key}>
                    <td style={{ fontWeight: 700 }}>{row.key}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{row.count}</td>
                    <td style={{ textAlign: 'right' }}>{row.pitchRevenue.toLocaleString('vi-VN')}đ</td>
                    <td style={{ textAlign: 'right', color: '#b45309' }}>{row.serviceRevenue.toLocaleString('vi-VN')}đ</td>
                    <td style={{ textAlign: 'right', color: '#059669', fontWeight: 700 }}>{row.paidAmount.toLocaleString('vi-VN')}đ</td>
                    <td style={{ textAlign: 'right', color: row.uncollectedAmount > 0 ? '#dc2626' : '#64748b' }}>
                      {row.uncollectedAmount.toLocaleString('vi-VN')}đ
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 800, color: '#0f172a' }}>
                      {row.totalRevenue.toLocaleString('vi-VN')}đ
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminRevenueDetailPanel;
