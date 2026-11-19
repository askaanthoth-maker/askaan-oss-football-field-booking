import 'package:flutter/material.dart';

/// Bảng màu UI 3.0: Swiss Athletic Minimalist (Tối Giản Lưới Thụy Sĩ)
class AppColors {
  // ── 1. Nền Sạch & Bề Mặt Thụy Sĩ (Swiss Canvas & Surfaces) ──────────────
  static const Color canvas       = Color(0xFFFFFFFF); // Trắng tinh thể thao
  static const Color surface      = Color(0xFFF8F9FA); // Xám băng siêu nhạt
  static const Color subtle       = Color(0xFFF1F5F9); // Nền hover / slot kín
  static const Color background   = canvas;
  static const Color surfaceLight = surface;

  // ── 2. Mực Đen & Chữ Sâu (Pitch Black Typography) ───────────────────────
  static const Color pitchBlack   = Color(0xFF0F172A); // Đen tuyền sắc sảo
  static const Color textPrimary  = pitchBlack;
  static const Color textSecondary= Color(0xFF475569); // Xám chữ phụ
  static const Color textMuted    = Color(0xFF94A3B8); // Chú thích nhỏ

  // ── 3. Màu Nhấn Thể Thao Sân Cỏ (Swiss Athletic Accent) ─────────────────
  static const Color primary      = Color(0xFF059669); // Xanh Sân Cỏ Chuẩn Quốc Tế
  static const Color primaryLight = Color(0xFF10B981); // Xanh sáng
  static const Color primaryDark  = Color(0xFF047857); // Xanh đậm
  static const Color forestGreen  = primaryDark;       // Xanh đậm sân cỏ
  static const Color emeraldBg    = Color(0xFFECFDF5); // Nền badge khả dụng

  // ── 4. Đường Lưới Chuẩn Thụy Sĩ 1px (Hairline Grid Borders) ─────────────
  static const Color border       = Color(0xFFE2E8F0); // Đường lưới 1px
  static const Color borderDark   = Color(0xFF0F172A); // Viền đen active
  static const Color inputFill    = Color(0xFFFFFFFF); // Nền ô nhập

  // ── 5. Trạng Thái Ngữ Nghĩa (Semantic) ──────────────────────────────────
  static const Color warning      = Color(0xFFD97706); // Amber: Giữ slot 5p
  static const Color warningBg    = Color(0xFFFFFBEB); // Nền slot giữ chỗ
  static const Color danger       = Color(0xFFDC2626); // Kín sân / Hủy
  static const Color dangerBg     = Color(0xFFFEF2F2); // Nền đỏ nhạt
  static const Color success      = primary;
  static const Color info         = Color(0xFF2563EB);

  // ── 6. Đổ Bóng: Tối Giản Về 0 Hoặc Flat Siêu Nhẹ ───────────────────────
  static BoxShadow get cardShadow => const BoxShadow(
    color: Color(0x0A0F172A),
    offset: Offset(0, 1),
    blurRadius: 2,
  );

  static BoxShadow get noneShadow => const BoxShadow(
    color: Colors.transparent,
  );
}
