import 'package:flutter/material.dart';
import '../core/app_colors.dart';

enum SwissBadgeVariant {
  success,   // Xanh lá
  warning,   // Vàng hổ phách
  danger,    // Đỏ
  info,      // Xanh dương
  neutral,   // Xám
  active,    // Hoạt động / Đã duyệt (Xanh Emerald)
  live,      // Trực tiếp / Đang đá / Chờ duyệt (Hổ phách)
  cancelled, // Đã hủy / Đang bảo trì (Đỏ)
}

/// SwissBadge: Huy hiệu viền 1px chuẩn Thụy Sĩ
class SwissBadge extends StatelessWidget {
  final String label;
  final SwissBadgeVariant variant;
  final IconData? icon;

  const SwissBadge({
    super.key,
    required this.label,
    this.variant = SwissBadgeVariant.neutral,
    this.icon,
  });

  @override
  Widget build(BuildContext context) {
    Color bg;
    Color fg;
    Color border;

    switch (variant) {
      case SwissBadgeVariant.success:
      case SwissBadgeVariant.active:
        bg = AppColors.emeraldBg;
        fg = AppColors.primaryDark;
        border = AppColors.primaryLight;
        break;
      case SwissBadgeVariant.warning:
      case SwissBadgeVariant.live:
        bg = AppColors.warningBg;
        fg = AppColors.warning;
        border = const Color(0xFFFDE68A);
        break;
      case SwissBadgeVariant.danger:
      case SwissBadgeVariant.cancelled:
        bg = AppColors.dangerBg;
        fg = AppColors.danger;
        border = const Color(0xFFFECACA);
        break;
      case SwissBadgeVariant.info:
        bg = const Color(0xFFEFF6FF);
        fg = const Color(0xFF1D4ED8);
        border = const Color(0xFFBFDBFE);
        break;
      case SwissBadgeVariant.neutral:
        bg = AppColors.subtle;
        fg = AppColors.textSecondary;
        border = AppColors.border;
        break;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6.0, vertical: 2.0),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(2.0),
        border: Border.all(color: border, width: 0.8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 10, color: fg),
            const SizedBox(width: 4),
          ],
          Text(
            label.toUpperCase(),
            style: TextStyle(
              color: fg,
              fontSize: 10.0,
              fontWeight: FontWeight.w700,
              letterSpacing: 0.5,
            ),
          ),
        ],
      ),
    );
  }
}
