import 'package:flutter/material.dart';
import '../core/app_colors.dart';

enum SwissButtonVariant {
  primary, // Nền xanh Emerald (#059669)
  dark,    // Nền đen tuyền Pitch Black (#0F172A)
  outline, // Nền trắng, viền hairline 1px
  danger,  // Nền đỏ cảnh báo
}

/// SwissButton: Nút bấm phẳng phong cách Swiss Athletic Minimalist
/// Đặc trưng: Bo góc sắc sảo 4px, không đổ bóng mờ ảo, dứt khoát 1 chạm.
class SwissButton extends StatelessWidget {
  final String text;
  final VoidCallback? onPressed;
  final SwissButtonVariant variant;
  final Widget? icon;
  final bool isLoading;
  final bool isFullWidth;
  final double height;
  final double fontSize;

  const SwissButton({
    super.key,
    required this.text,
    required this.onPressed,
    this.variant = SwissButtonVariant.primary,
    this.icon,
    this.isLoading = false,
    this.isFullWidth = false,
    this.height = 44.0,
    this.fontSize = 13.0,
  });

  @override
  Widget build(BuildContext context) {
    Color backgroundColor;
    Color textColor;
    Border? border;

    switch (variant) {
      case SwissButtonVariant.primary:
        backgroundColor = AppColors.primary;
        textColor = Colors.white;
        border = Border.all(color: AppColors.primaryDark, width: 1.0);
        break;
      case SwissButtonVariant.dark:
        backgroundColor = AppColors.pitchBlack;
        textColor = Colors.white;
        border = Border.all(color: Colors.black, width: 1.0);
        break;
      case SwissButtonVariant.outline:
        backgroundColor = Colors.white;
        textColor = AppColors.pitchBlack;
        border = Border.all(color: AppColors.border, width: 1.0);
        break;
      case SwissButtonVariant.danger:
        backgroundColor = AppColors.danger;
        textColor = Colors.white;
        border = Border.all(color: const Color(0xFFB91C1C), width: 1.0);
        break;
    }

    final isEnabled = onPressed != null && !isLoading;

    Widget buttonContent = Row(
      mainAxisSize: isFullWidth ? MainAxisSize.max : MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (isLoading) ...[
          SizedBox(
            width: 16,
            height: 16,
            child: CircularProgressIndicator(
              strokeWidth: 2,
              valueColor: AlwaysStoppedAnimation<Color>(textColor),
            ),
          ),
          const SizedBox(width: 8),
        ] else if (icon != null) ...[
          icon!,
          const SizedBox(width: 8),
        ],
        Text(
          text,
          style: TextStyle(
            color: isEnabled ? textColor : AppColors.textMuted,
            fontSize: fontSize,
            fontWeight: FontWeight.w700,
            letterSpacing: 0.2,
          ),
        ),
      ],
    );

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: isEnabled ? onPressed : null,
        borderRadius: BorderRadius.circular(4.0),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 150),
          height: height,
          padding: const EdgeInsets.symmetric(horizontal: 16.0),
          decoration: BoxDecoration(
            color: isEnabled ? backgroundColor : AppColors.subtle,
            borderRadius: BorderRadius.circular(4.0),
            border: isEnabled ? border : Border.all(color: AppColors.border, width: 1.0),
          ),
          alignment: Alignment.center,
          child: buttonContent,
        ),
      ),
    );
  }
}
