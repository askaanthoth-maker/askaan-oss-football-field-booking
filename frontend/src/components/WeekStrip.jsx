import React from 'react';

/**
 * Component thanh chọn thứ trong tuần (Thứ 2 đến Chủ Nhật)
 * Phong cách: Editorial Football Club (Tạp chí & Câu lạc bộ Cổ điển)
 * @param {string} selectedDate - Ngày đang chọn định dạng YYYY-MM-DD
 * @param {function} onSelectDate - Callback khi chọn ngày mới (newDateStr)
 * @param {boolean} allowPast - Cho phép chọn ngày trong quá khứ hay không (true cho Admin/Staff, false cho Customer)
 * @param {string} title - Tiêu đề khối
 * @param {string} subtitle - Phụ đề hướng dẫn
 */
function WeekStrip({
  selectedDate,
  onSelectDate,
  allowPast = false,
  title = "Lịch Thi Đấu Trong Tuần",
  subtitle = "Lựa chọn ngày bóng lăn từ Thứ Hai đến Chủ Nhật"
}) {
  const todayStr = new Date().toISOString().split('T')[0];

  // Lấy tên Thứ trong tuần theo ngày YYYY-MM-DD
  const getDayOfWeekName = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    const daysMap = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    return daysMap[d.getDay()];
  };

  // Định dạng ngày hiển thị DD/MM/YYYY
  const formatDisplayDate = (dateStr) => {
    if (!dateStr) return '';
    const [yyyy, mm, dd] = dateStr.split('-');
    return `${dd}/${mm}/${yyyy}`;
  };

  // Lấy danh sách 7 ngày từ Thứ 2 đến Chủ Nhật của tuần chứa baseDateStr
  const getWeekDays = (baseDateStr) => {
    const curr = new Date(baseDateStr + 'T00:00:00');
    const day = curr.getDay(); // 0 là Chủ Nhật, 1 là Thứ Hai...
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
        isWeekend: i >= 5, // Thứ 7 & Chủ Nhật
        isToday: dateStr === todayStr,
        isPast: dateStr < todayStr
      });
    }

    return week;
  };

  const handlePrevWeek = () => {
    const curr = new Date(selectedDate + 'T00:00:00');
    curr.setDate(curr.getDate() - 7);
    onSelectDate(curr.toISOString().split('T')[0]);
  };

  const handleCurrentWeek = () => {
    onSelectDate(todayStr);
  };

  const handleNextWeek = () => {
    const curr = new Date(selectedDate + 'T00:00:00');
    curr.setDate(curr.getDate() + 7);
    onSelectDate(curr.toISOString().split('T')[0]);
  };

  const weekDays = getWeekDays(selectedDate);

  return (
    <div style={{
      backgroundColor: '#FFFFFF',
      borderRadius: 'var(--radius-xs, 2px)',
      border: '1px solid var(--color-carbon-ink, #141716)',
      padding: '18px 20px',
      marginBottom: '24px',
      boxSizing: 'border-box',
      width: '100%',
      maxWidth: '100%',
      boxShadow: 'var(--shadow-card, 4px 4px 0px rgba(20, 23, 22, 0.12))',
      overflow: 'hidden'
    }}>
      {/* THANH ĐIỀU HƯỚNG & TIÊU ĐỀ BÁO IN */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px',
        borderBottom: '2px dashed var(--color-carbon-ink, #141716)',
        paddingBottom: '14px',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div style={{ minWidth: '240px' }}>
          <div style={{
            fontSize: '11px',
            fontFamily: 'var(--font-mono, monospace)',
            letterSpacing: '1px',
            color: 'var(--color-ink-muted, #636664)',
            textTransform: 'uppercase'
          }}>
            FIXTURE CALENDAR
          </div>
          <h3 style={{
            margin: '2px 0 0 0',
            fontFamily: 'var(--font-editorial, serif)',
            fontSize: '22px',
            color: 'var(--color-racing-green, #073822)',
            fontWeight: '700'
          }}>
            {getDayOfWeekName(selectedDate)} — Ngày {formatDisplayDate(selectedDate)}
          </h3>
          <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: 'var(--color-ink-muted, #636664)', fontStyle: 'italic' }}>
            {subtitle}
          </p>
        </div>

        {/* CÁC NÚT ĐIỀU HƯỚNG TUẦN THEO PHONG CÁCH TEM BÁO */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handlePrevWeek}
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid var(--color-carbon-ink, #141716)',
              padding: '6px 12px',
              fontSize: '12px',
              fontFamily: 'var(--font-editorial, serif)',
              fontWeight: '700',
              borderRadius: '2px',
              cursor: 'pointer',
              boxShadow: '1px 1px 0px var(--color-carbon-ink, #141716)'
            }}
            title="Xem tuần trước"
          >
            &larr; Tuần Trước
          </button>

          <button
            type="button"
            onClick={handleCurrentWeek}
            style={{
              backgroundColor: 'var(--color-green-light, #E8F2EC)',
              color: 'var(--color-racing-green, #073822)',
              border: '1px solid var(--color-racing-green, #073822)',
              fontSize: '12px',
              fontFamily: 'var(--font-editorial, serif)',
              fontWeight: '700',
              padding: '6px 14px',
              borderRadius: '2px',
              cursor: 'pointer',
              boxShadow: '1px 1px 0px var(--color-racing-green, #073822)'
            }}
          >
            ● Hôm Nay
          </button>

          <button
            type="button"
            onClick={handleNextWeek}
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid var(--color-carbon-ink, #141716)',
              padding: '6px 12px',
              fontSize: '12px',
              fontFamily: 'var(--font-editorial, serif)',
              fontWeight: '700',
              borderRadius: '2px',
              cursor: 'pointer',
              boxShadow: '1px 1px 0px var(--color-carbon-ink, #141716)'
            }}
            title="Xem tuần sau"
          >
            Tuần Sau &rarr;
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: '6px' }}>
            <input
              type="date"
              min={!allowPast ? todayStr : undefined}
              value={selectedDate}
              onChange={(e) => onSelectDate(e.target.value)}
              style={{
                padding: '5px 8px',
                fontSize: '12px',
                fontFamily: 'var(--font-mono, monospace)',
                borderRadius: '2px',
                border: '1px solid var(--color-carbon-ink, #141716)',
                outline: 'none',
                backgroundColor: '#FAFAF7'
              }}
            />
          </div>
        </div>
      </div>

      {/* DẢI 7 NÚT THỨ 2 ĐẾN CHỦ NHẬT PHONG CÁCH TEM BÁO CỔ ĐIỂN */}
      <div style={{
        width: '100%',
        maxWidth: '100%',
        overflowX: 'auto',
        boxSizing: 'border-box',
        padding: '2px 0'
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(75px, 1fr))',
          gap: '8px',
          width: '100%',
          minWidth: '560px',
          boxSizing: 'border-box'
        }}>
          {weekDays.map((dItem) => {
            const isSelected = dItem.dateStr === selectedDate;
            const isDisabled = dItem.isPast && !allowPast;

            return (
              <button
                key={dItem.dateStr}
                type="button"
                disabled={isDisabled}
                onClick={() => onSelectDate(dItem.dateStr)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '10px 4px',
                  borderRadius: 'var(--radius-xs, 2px)',
                  border: isSelected
                    ? '2px solid var(--color-carbon-ink, #141716)'
                    : '1px solid rgba(20, 23, 22, 0.2)',
                  backgroundColor: isSelected
                    ? 'var(--color-racing-green, #073822)'
                    : isDisabled
                    ? '#F0EFEA'
                    : '#FFFFFF',
                  color: isSelected
                    ? '#FFFFFF'
                    : isDisabled
                    ? '#A5A8A4'
                    : 'var(--color-carbon-ink, #141716)',
                  cursor: isDisabled ? 'not-allowed' : 'pointer',
                  boxShadow: isSelected
                    ? 'var(--shadow-card, 4px 4px 0px var(--color-carbon-ink, #141716))'
                    : 'none',
                  transform: isSelected ? 'translate(-1px, -1px)' : 'none',
                  transition: 'all 0.15s ease',
                  position: 'relative'
                }}
              >
                {/* HUY HIỆU HÔM NAY */}
                {dItem.isToday && (
                  <span style={{
                    position: 'absolute',
                    top: '-6px',
                    backgroundColor: isSelected ? 'var(--color-trophy-gold, #C28E25)' : 'var(--color-racing-green, #073822)',
                    color: '#FFFFFF',
                    fontSize: '9px',
                    fontFamily: 'var(--font-mono, monospace)',
                    fontWeight: '700',
                    padding: '1px 5px',
                    borderRadius: '2px',
                    border: '1px solid var(--color-carbon-ink, #141716)'
                  }}>
                    HÔM NAY
                  </span>
                )}

                <span style={{
                  fontSize: '11px',
                  fontFamily: 'var(--font-mono, monospace)',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  opacity: isSelected ? 0.9 : 0.75,
                  marginBottom: '2px'
                }}>
                  {dItem.label}
                </span>

                <span style={{
                  fontFamily: 'var(--font-editorial, serif)',
                  fontSize: '20px',
                  fontWeight: '700',
                  lineHeight: '1.1'
                }}>
                  {dItem.dayNum}
                </span>

                <span style={{
                  fontSize: '10px',
                  fontFamily: 'var(--font-mono, monospace)',
                  marginTop: '2px',
                  opacity: isSelected ? 0.85 : 0.6
                }}>
                  Th{dItem.monthNum}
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
