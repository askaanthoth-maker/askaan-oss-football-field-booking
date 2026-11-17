import 'package:flutter/material.dart';
import '../core/app_colors.dart';

enum SlotCellState {
  free,         // Khả dụng (+ TRỐNG)
  selected,     // Đang chọn (✓ CHỌN)
  locked,       // Đang giữ chỗ 5p (⏳ GIỮ)
  booked,       // Đã kín sân
  past,         // Giờ đã trôi qua
  maintenance,  // Sân bảo trì
}

/// SwissSlotCell: Ô khung giờ thể thao Thụy Sĩ dạng lưới 1px
class SwissSlotCell extends StatelessWidget {
  final String timeLabel;
  final int? price;
  final SlotCellState state;
  final VoidCallback? onTap;

  const SwissSlotCell({
    super.key,
    required this.timeLabel,
    this.price,
    required this.state,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    Color bg;
    Color border;
    Color timeColor;
    Color statusColor;
    String statusText;

    switch (state) {
      case SlotCellState.free:
        bg = AppColors.emeraldBg;
        border = AppColors.primaryLight;
        timeColor = AppColors.pitchBlack;
        statusColor = AppColors.primaryDark;
        statusText = '+ TRỐNG';
        break;
      case SlotCellState.selected:
        bg = AppColors.primary;
        border = AppColors.primaryDark;
        timeColor = Colors.white;
        statusColor = Colors.white;
        statusText = '✓ ĐANG CHỌN';
        break;
      case SlotCellState.locked:
        bg = AppColors.warningBg;
        border = const Color(0xFFEAB308);
        timeColor = const Color(0xFF854D0E);
        statusColor = const Color(0xFF854D0E);
        statusText = '⏳ GIỮ 5P';
        break;
      case SlotCellState.booked:
        bg = AppColors.subtle;
        border = AppColors.border;
        timeColor = AppColors.textMuted;
        statusColor = AppColors.textMuted;
        statusText = 'ĐÃ KÍN';
        break;
      case SlotCellState.past:
        bg = const Color(0xFFF8FAFC);
        border = AppColors.border;
        timeColor = const Color(0xFFCBD5E1);
        statusColor = const Color(0xFF94A3B8);
        statusText = 'ĐÃ QUA';
        break;
      case SlotCellState.maintenance:
        bg = const Color(0xFFFEF3C7);
        border = const Color(0xFFFDE68A);
        timeColor = const Color(0xFFB45309);
        statusColor = const Color(0xFFB45309);
        statusText = 'BẢO TRÌ';
        break;
    }

    final isClickable = state == SlotCellState.free || state == SlotCellState.selected;

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: isClickable ? onTap : null,
        borderRadius: BorderRadius.circular(3.0),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 6.0, vertical: 8.0),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(3.0),
            border: Border.all(color: border, width: 1.0),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                timeLabel,
                style: TextStyle(
                  color: timeColor,
                  fontSize: 12.0,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.2,
                ),
              ),
              const SizedBox(height: 3),
              Text(
                statusText,
                style: TextStyle(
                  color: statusColor,
                  fontSize: 10.0,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.3,
                ),
              ),
              if (price != null && state == SlotCellState.free) ...[
                const SizedBox(height: 2),
                Text(
                  '${(price! / 1000).toStringAsFixed(0)}k',
                  style: TextStyle(
                    color: statusColor.withOpacity(0.85),
                    fontSize: 9.0,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
