import React from 'react';

/**
 * WeekStrip: Thanh chọn lịch theo tuần phong cách Swiss Athletic Minimalist
 * @param {string} selectedDate - Ngày đang chọn định dạng YYYY-MM-DD
 * @param {function} onSelectDate - Callback khi chọn ngày mới (newDateStr)
 * @param {boolean} allowPast - Cho phép chọn ngày trong quá khứ hay không
 * @param {string} title - Tiêu đề khối
 * @param {string} subtitle - Phụ đề hướng dẫn
 */
function WeekStrip({
  selectedDate,
  onSelectDate,
  allowPast = false,
  title = "Lịch Thi Đấu Theo Tuần",
  subtitle = "Dữ liệu trạng thái slot giờ đồng bộ theo thời gian thực"
}) {
  const toLocalDateStr = (d) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const todayStr = toLocalDateStr(new Date());

  const getDayOfWeekName = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    const daysMap = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    return daysMap[d.getDay()];
  };

  const formatDisplayDate = (dateStr) => {
    if (!dateStr) return '';
    const [yyyy, mm, dd] = dateStr.split('-');
    return `${dd}/${mm}/${yyyy}`;
  };

  const getWeekDays = (baseDateStr) => {
    const curr = new Date(baseDateStr + 'T00:00:00');
    const day = curr.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;

    const monday = new Date(curr);
    monday.setDate(curr.getDate() + diffToMonday);

    const week = [];
    const dayShortLabels = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'];
    const dayFullNames = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);

      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const dateStr = `${yyyy}-${mm}-${dd}`;

      week.push({
        dateStr,
        label: dayShortLabels[i],
        fullName: dayFullNames[i],
        dayNum: dd,
        monthNum: mm,
        displayDate: `${dd}/${mm}`,
        isWeekend: i >= 5,
        isToday: dateStr === todayStr,
        isPast: dateStr < todayStr
      });
    }

    return week;
  };

  const handlePrevWeek = () => {
    const curr = new Date(selectedDate + 'T00:00:00');
    curr.setDate(curr.getDate() - 7);
    onSelectDate(toLocalDateStr(curr));
  };

  const handleCurrentWeek = () => {
    onSelectDate(todayStr);
  };

  const handleNextWeek = () => {
    const curr = new Date(selectedDate + 'T00:00:00');
    curr.setDate(curr.getDate() + 7);
    onSelectDate(toLocalDateStr(curr));
  };

  const weekDays = getWeekDays(selectedDate);

  return (
    <div style={{
      backgroundColor: '#FFFFFF',
      borderRadius: '4px',
      border: '1px solid #E2E8F0',
      borderLeft: '4px solid #059669',
      padding: '16px 20px',
      marginBottom: '20px',
      boxSizing: 'border-box',
      width: '100%',
      boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)'
    }}>
      {/* HEADER ĐIỀU HƯỚNG TUẦN THỤY SĨ */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '14px',
        flexWrap: 'wrap',
        gap: '12px',
        borderBottom: '1px solid #F1F5F9',
        paddingBottom: '12px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '8px', height: '8px', backgroundColor: '#059669', borderRadius: '1px' }} />
            <h3 style={{ margin: 0, fontSize: '15px', color: '#0A3D24', fontWeight: '800', letterSpacing: '-0.3px' }}>
              {getDayOfWeekName(selectedDate)} — Ngày {formatDisplayDate(selectedDate)}
            </h3>
          </div>
          <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: '#64748B' }}>
            {subtitle}
          </p>
        </div>

        {/* NÚT ĐIỀU HƯỚNG TỐI GIẢN */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handlePrevWeek}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              border: '1px solid #CBD5E1',
              fontSize: '12px',
              padding: '6px 12px',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            &larr; Tuần Trước
          </button>

          <button
            type="button"
            onClick={handleCurrentWeek}
            style={{
              backgroundColor: '#059669',
              color: '#FFFFFF',
              border: '1px solid #047857',
              fontSize: '12px',
              fontWeight: '700',
              padding: '6px 14px',
              borderRadius: '4px',
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(5, 150, 105, 0.25)'
            }}
          >
            Hôm Nay
          </button>

          <button
            type="button"
            onClick={handleNextWeek}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              border: '1px solid #CBD5E1',
              fontSize: '12px',
              padding: '6px 12px',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Tuần Sau &rarr;
          </button>

          <input
            type="date"
            min={!allowPast ? todayStr : undefined}
            value={selectedDate}
            onChange={(e) => onSelectDate(e.target.value)}
            style={{
              padding: '5px 8px',
              fontSize: '12px',
              borderRadius: '4px',
              border: '1px solid #CBD5E1',
              outline: 'none',
              fontFamily: 'var(--font-mono, monospace)'
            }}
          />
        </div>
      </div>

      {/* DẢI 7 NGÀY PRECISION DATE TABS */}
      <div style={{
        width: '100%',
        overflowX: 'auto',
        boxSizing: 'border-box'
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(80px, 1fr))',
          gap: '6px',
          width: '100%',
          minWidth: '580px'
        }}>
          {weekDays.map((dItem) => {
            const isSelected = dItem.dateStr === selectedDate;
            const isDisabled = dItem.isPast && !allowPast;

            return (
              <button
                key={dItem.dateStr}
                type="button"
                onClick={() => onSelectDate(dItem.dateStr)}
                disabled={isDisabled}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '10px 4px',
                  borderRadius: '4px',
                  border: '1px solid',
                  borderColor: isSelected ? '#047857' : '#E2E8F0',
                  backgroundColor: isSelected ? '#059669' : '#FFFFFF',
                  color: isSelected ? '#FFFFFF' : isDisabled ? '#94A3B8' : '#0F172A',
                  cursor: isDisabled ? 'not-allowed' : 'pointer',
                  opacity: (isDisabled && !isSelected) ? 0.4 : 1,
                  boxSizing: 'border-box',
                  minHeight: '68px',
                  width: '100%',
                  margin: 0,
                  outline: 'none',
                  boxShadow: isSelected ? '0 2px 6px rgba(5, 150, 105, 0.25)' : 'none',
                  position: 'relative',
                  transition: 'background-color 0.15s ease'
                }}
              >
                {/* HUY HIỆU ĐÁNH DẤU */}
                {dItem.isToday ? (
                  <span style={{
                    fontSize: '9px',
                    fontWeight: '800',
                    fontFamily: 'var(--font-mono, monospace)',
                    padding: '1px 5px',
                    borderRadius: '2px',
                    backgroundColor: isSelected ? '#059669' : '#ECFDF5',
                    color: isSelected ? '#FFFFFF' : '#059669',
                    marginBottom: '4px',
                    lineHeight: '1.2'
                  }}>
                    HÔM NAY
                  </span>
                ) : dItem.isWeekend ? (
                  <span style={{
                    fontSize: '9px',
                    fontWeight: '800',
                    fontFamily: 'var(--font-mono, monospace)',
                    padding: '1px 5px',
                    borderRadius: '2px',
                    backgroundColor: isSelected ? '#D97706' : '#FFFBEB',
                    color: isSelected ? '#FFFFFF' : '#D97706',
                    marginBottom: '4px',
                    lineHeight: '1.2'
                  }}>
                    CUỐI TUẦN
                  </span>
                ) : (
                  <span style={{ height: '14px', marginBottom: '4px' }}></span>
                )}

                {/* TÊN THỨ */}
                <span style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  color: isSelected ? '#ECFDF5' : '#64748B',
                  lineHeight: '1.2',
                  marginBottom: '2px',
                  textTransform: 'uppercase'
                }}>
                  {dItem.label}
                </span>

                {/* NGÀY THÁNG */}
                <span style={{
                  fontSize: '15px',
                  fontWeight: '800',
                  fontFamily: 'var(--font-mono, monospace)',
                  color: isSelected ? '#FFFFFF' : '#0F172A',
                  lineHeight: '1.2'
                }}>
                  {dItem.displayDate}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default WeekStrip;
