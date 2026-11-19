# BẢN ĐỒ THIẾT KẾ RIÊNG CHO MOBILE APP (FLUTTER 3.0)
## PHONG CÁCH: SWISS ATHLETIC MINIMALIST (TỐI GIẢN LƯỚI THỤY SĨ)

> **Thư mục mã nguồn**: `mobile_app/`  
> **Công nghệ**: Flutter 3.x, Dart, Provider, Dio, Socket.io  
> **Phong cách đồng bộ**: **Swiss Athletic Minimalist** (Tối Giản Lưới Thụy Sĩ)  
> **Mục tiêu**: Đưa trải nghiệm tối giản, chính xác, tốc độ cao và phẳng phiu lên ứng dụng di động iOS & Android.

---

## 🎨 1. Chuẩn Hóa Bảng Màu Dart (`mobile_app/lib/core/app_colors.dart`)

```dart
import 'package:flutter/material.dart';

/// Bảng màu UI 3.0: Swiss Athletic Minimalist
class AppColors {
  // ── 1. Nền Sạch & Bề Mặt Thụy Sĩ (Swiss Canvas & Surfaces) ──────────────
  static const Color canvas       = Color(0xFFFFFFFF); // Trắng tinh thể thao
  static const Color surface      = Color(0xFFF8F9FA); // Xám băng siêu nhạt
  static const Color subtle       = Color(0xFFF1F5F9); // Nền hover / slot kín

  // ── 2. Mực Đen & Chữ Sâu (Pitch Black Typography) ───────────────────────
  static const Color pitchBlack   = Color(0xFF0F172A); // Đen tuyền sắc sảo
  static const Color textPrimary  = pitchBlack;
  static const Color textSecondary= Color(0xFF475569); // Xám chữ phụ
  static const Color textMuted    = Color(0xFF94A3B8); // Chú thích nhỏ

  // ── 3. Màu Nhấn Thể Thao Sân Cỏ (Swiss Athletic Accent) ─────────────────
  static const Color primary      = Color(0xFF059669); // Xanh Sân Cỏ Chuẩn Quốc Tế
  static const Color primaryLight = Color(0xFF10B981); // Xanh sáng
  static const Color primaryDark  = Color(0xFF047857); // Xanh đậm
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

  // ── 6. Đổ Bóng: Tối Giản Về 0 Hoặc Flat Siêu Nhẹ ───────────────────────
  // Tuyệt đối không dùng blur radius to mờ ảo của AI
  static BoxShadow get cardShadow => const BoxShadow(
    color: Color(0x0A0F172A),
    offset: Offset(0, 1),
    blurRadius: 2,
  );

  static BoxShadow get noneShadow => const BoxShadow(
    color: Colors.transparent,
  );
}
```

---

## 📱 2. Chi Tiết Từng Màn Hình Mobile Flutter

### 1. `HomeScreen` (`screens/home_screen.dart`)
- **AppBar**: Nền trắng tinh khôi, đường viền đáy 1px xám `border: 1px solid #E2E8F0`. Tiêu đề chữ đen in hoa sắc nét: **`PITCHFLOW • SÂN BÓNG XANH`**.
- **Danh sách sân**: Trình bày dạng danh mục tối giản. Mỗi cụm sân có nhãn trạng thái xanh `● 4 SLOTS TRỐNG HÔM NAY`.

### 2. `BookingScreen` (`screens/booking_screen.dart`)
- **Dải ngày (Horizontal Date Strip)**: Các ô ngày liền kề ngăn cách bởi viền 1px, ngày được chọn đổi thành nền đen tuyền chữ trắng.
- **Ma trận giờ đá (Time Grid)**:
  - Các ô slot xếp theo lưới 2-3 cột liền mạch.
  - Ô đang chọn: Nền đen chữ trắng, giá tiền màu xanh mint.
  - Ô đang giữ 5 phút: Nền vàng nhạt `warningBg`, hiển thị countdown `4:59...`.
- **Bottom Sheet chốt đơn**: Nổi bật nút bấm màu đen tuyền `[ TIẾN HÀNH THANH TOÁN QR ]` phẳng, không đổ bóng thừa.

### 3. `TicketDetailScreen` & `MyBookingsScreen`
- Thẻ vé vào sân dạng thẻ số hóa (Digital Pass): Gọn gàng, mã QR to rõ ở trung tâm, thông tin sân bóng và giờ đá hiển thị font tabular mono sắc nét.

### 4. `AdminQrScannerScreen`
- Khung quét camera tối giản với 4 vạch ngắm góc xanh emerald, quét vé và phản hồi kết quả trong tích tắc.

---

## 🛠️ 3. Danh Sách Widgets Mới Cho `mobile_app/lib/widgets/`

1. `widgets/swiss_app_bar.dart`: Thanh AppBar phẳng tối giản viền 1px đáy.
2. `widgets/swiss_slot_cell.dart`: Ô slot thời gian lưới Thụy Sĩ.
3. `widgets/swiss_button.dart`: Nút bấm phẳng chữ đen/nền đen hoặc viền 1px dứt khoát.
4. `widgets/digital_pass_card.dart`: Thẻ vé trận đấu số hóa tối giản.
