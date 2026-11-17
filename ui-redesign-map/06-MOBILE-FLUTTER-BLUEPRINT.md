# BẢN ĐỒ THIẾT KẾ RIÊNG CHO MOBILE APP (FLUTTER 3.0)
## DỰ ÁN: SÂN BÓNG XANH — NATIVE FLUTTER MOBILE APP

> **Thư mục mã nguồn**: `mobile_app/`  
> **Công nghệ**: Flutter 3.x, Dart, Provider, Dio, Socket.io  
> **Phong cách đồng bộ**: **Editorial Football Club** (Tạp Chí Thể Thao & Câu Lạc Bộ Cổ Điển)  
> **Mục tiêu**: Đưa trải nghiệm tinh tế, hoài niệm, phi AI từ bản Web lên trọn vẹn trên ứng dụng di động iOS & Android.

---

## 📱 1. Vấn Đề Giao Diện Mobile App Hiện Tại

Hiện tại file `mobile_app/lib/core/app_colors.dart` đang dùng:
- Nền xanh nhạt Emerald: `#F0FDF4`, `#059669`, `#34D399`.
- Drop-shadow làm mờ bo cong 16px (`BoxShadow(blurRadius: 12)`).
- Icon và chip bo tròn theo phong cách Material 3 mặc định, thiếu cá tính thể thao bóng đá cổ điển.

---

## 🎨 2. Chuẩn Hóa Design Tokens Trong Flutter (`app_colors.dart` & `theme.dart`)

### Bảng màu Dart mới (`mobile_app/lib/core/app_colors.dart`):

```dart
import 'package:flutter/material.dart';

class AppColors {
  // ── 1. Nền Giấy In Báo & Khối (Heritage Paper & Surface) ───────────────
  static const Color paperBase    = Color(0xFFF6F4EE); // Giấy kem ấm áp
  static const Color paperCard    = Color(0xFFFFFFFF); // Giấy trắng tinh
  static const Color paperSubtle  = Color(0xFFFAFAF7); // Nền slot & form nhẹ

  // ── 2. Màu Sắc Chủ Đạo & Thương Hiệu (Club Heritage) ───────────────────
  static const Color racingGreen  = Color(0xFF073822); // Xanh Lục Bảo Câu Lạc Bộ
  static const Color racingGreenLight = Color(0xFFE8F2EC); // Xanh cỏ nhạt
  static const Color trophyGold   = Color(0xFFC28E25); // Vàng Đồng Cúp Vô Địch
  static const Color goldLight    = Color(0xFFFEF3C7); // Vàng nhạt giữ slot 5p

  // ── 3. Mực In Báo (Typography & Borders) ──────────────────────────────
  static const Color carbonInk    = Color(0xFF141716); // Mực đen than
  static const Color inkMuted     = Color(0xFF636664); // Chữ phụ xám chì
  static const Color borderRule   = Color(0xFF141716); // Viền đen 1px
  static const Color borderSubtle = Color(0x26141716); // Viền mờ 15%

  // ── 4. Trạng Thái Ngữ Nghĩa (Semantic) ─────────────────────────────────
  static const Color danger       = Color(0xFF9E1B32); // Đỏ thẻ phạt / Hết sân
  static const Color warning      = Color(0xFFC28E25); // Vàng giữ slot
  static const Color success      = Color(0xFF073822); // Đã cọc thành công

  // ── 5. Đổ Bóng Cơ Học Góc Cạnh (Hard Offset Shadows) ───────────────────
  static BoxShadow get offsetShadow => const BoxShadow(
    color: Color(0x26141716),
    offset: Offset(3, 3),
    blurRadius: 0, // Không làm mờ, bóng cứng cơ học
  );

  static BoxShadow get ticketShadow => const BoxShadow(
    color: Color(0xFF141716),
    offset: Offset(4, 4),
    blurRadius: 0,
  );
}
```

### Typography trong Flutter:
Thêm thư viện `google_fonts: ^6.2.1` vào `mobile_app/pubspec.yaml` để sử dụng:
- Tiêu đề AppBar & Tên Sân: `GoogleFonts.newsreader()` (Serif cổ điển).
- Khung Giờ & Giá Tiền: `GoogleFonts.chivoMono()` (Chữ máy đánh chữ).
- Thân bài & Nhãn nút: `GoogleFonts.plusJakartaSans()`.

---

## 🏟️ 3. Chi Tiết Từng Màn Hình Mobile App

### 1. `HomeScreen` (`screens/home_screen.dart`) — Trang Bìa Ấn Bản
- **AppBar**: Thiết kế dạng dòng Masthead báo in:
  - Dòng phụ: `SÂN BÓNG XANH • CLUB GAZETTE`.
  - Tiêu đề chính lớn: `GREEN TURF CLUB` (Font Serif).
  - Góc phải: Avatar hội viên hoặc nút Đăng nhập phong cách thẻ bài.
- **Hero Section Mobile**:
  - Banner ngang viền mực đen `border: 1px solid #141716`, bóng cứng `3px 3px 0px`.
  - Khẩu hiệu: *"Khung Giờ Vàng Sân 7 Chiều Tối"*.
- **Danh sách sân bóng**:
  - Thẻ sân bóng đánh số La Mã: `I. Sân Khán Đài A`, `II. Sân Khán Đài B`.
  - Huy hiệu cỏ FIFA Pro dệt nổi, nút `[ Xem Lịch Đấu ]` màu xanh lục bảo.

---

### 2. `BookingScreen` (`screens/booking_screen.dart`) — Đặt Sân Tức Thì Ngoài Sân
- **Thanh chọn ngày (Horizontal Date Strip)**:
  - Hiển thị thứ & ngày dạng các ô tem vuông vức, ngày đang chọn có viền kép và nền xanh lục bảo.
- **Lưới slot giờ đá bóng**:
  - Thay vì danh sách nút tròn, chuyển thành các ô dán tem `InkSlotChip`:
    - Giờ bắt đầu - Giờ kết thúc (Font `ChivoMono`).
    - Giá tiền rõ ràng (Ví dụ: `450k VNĐ`).
    - Trạng thái countdown 5 phút: Viền màu vàng cúp `#C28E25`, đồng hồ đếm ngược nhấp nháy `(4:59)`.
- **Bottom Sheet tổng kết đơn**:
  - Trượt từ dưới lên dạng "Phiếu Đăng Ký Ra Sân", tính cọc tự động, nút lớn `[ GIỮ CHỖ 5 PHÚT & THANH TOÁN QR ]` chạm dễ dàng bằng ngón tay cái.

---

### 3. `MyBookingsScreen` & `TicketDetailScreen` — Bộ Sưu Tập Vé Vào Sân
- **CustomPainter Đục Lỗ Vé Trận Đấu (`ClassicTicketPainter`)**:
  - Vẽ mép răng cưa bán nguyệt 2 bên thân vé.
  - Vạch kẻ đứt đoạn chia tách giữa phần thông tin và cuống vé (Ticket Stub).
- **Mã QR Check-in To Bản**:
  - Dùng `qr_flutter` với màu mực đen carbon trên nền giấy kem.
  - Cầu thủ cầm điện thoại đưa ra cho nhân viên quét là xong ngay trong 1 giây.
- **Con Dấu Mộc Đỏ (Stamp Effect)**:
  - Đơn đã xác nhận cọc có con dấu tròn đỏ mờ xoay nghiêng 12 độ: `OFFICIAL FIXTURE • CONFIRMED`.

---

### 4. `AdminQrScannerScreen` (`screens/admin_qr_scanner_screen.dart`)
- Khung ngắm quét camera được viền khung đen cổ điển, có 4 góc ngắm kim loại.
- Âm thanh "Bíp" nhẹ nhàng kèm rung phản hồi (Haptic Feedback) khi quét vé thành công.
- Hiện ngay thông tin trận đấu: Tên đội, Sân số, Giờ đá, Số tiền còn lại phải thu tại quầy.

---

### 5. `MatchmakingScreen` (`screens/matchmaking_screen.dart`) — Bảng Thách Đấu
- Mỗi bài tìm đối là một **Thẻ Thách Đấu Câu Lạc Bộ**:
  - Logo đội, cấp độ (Dưỡng sinh / Tranh cúp), thời gian và sân hẹn.
  - Nút bấm `[ Nhận Kèo Giao Lưu ]` góc cạnh, dứt khoát.

---

## 🛠️ 4. Danh Sách Component Tái Sử Dụng Sẽ Xây Mới Trong `mobile_app/lib/widgets/`

1. `widgets/gazette_app_bar.dart`: Thanh AppBar phong cách tạp chí cổ điển.
2. `widgets/classic_ticket_card.dart`: Thẻ vé bóng đá đục lỗ bán nguyệt răng cưa.
3. `widgets/ink_slot_chip.dart`: Ô slot giờ hiển thị countdown 5 phút.
4. `widgets/editorial_button.dart`: Nút bấm viền đen có bóng cứng cơ học (`offsetShadow`).
5. `widgets/club_stamp.dart`: Con dấu mộc câu lạc bộ dập chìm trên vé.

---

## 📅 5. Tích Hợp Vào Lộ Trình Triển Khai (Roadmap Integration)

- **Giai đoạn 1**: Nạp bảng màu và Theme mới vào `mobile_app/lib/core/app_colors.dart` & `theme.dart`.
- **Giai đoạn 2**: Cập nhật `HomeScreen` và `BookingScreen` trên Mobile song song với Web.
- **Giai đoạn 3**: Cập nhật `TicketDetailScreen` và `MyBookingsScreen`.
- **Giai đoạn 4**: Cập nhật màn hình Quản lý & Quét QR Scanner.
- **Giai đoạn 5**: Test trên máy ảo / thiết bị thật Android & iOS.
