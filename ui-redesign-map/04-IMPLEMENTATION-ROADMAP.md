# LỘ TRÌNH CHI TIẾT NÂNG CẤP UI 3.0 (THE EDITORIAL REVAMP)
## DỰ ÁN: SÂN BÓNG XANH — ĐỒNG BỘ CẢ WEB & NATIVE MOBILE APP (FLUTTER)

> **Tên chiến dịch**: Sân Bóng Xanh UI 3.0 (The Editorial Revamp)  
> **Phong cách**: Editorial Football Club (Tạp Chí Thể Thao & Câu Lạc Bộ Cổ Điển)  
> **Nền tảng**: **Web (React 18 + Vite)** + **Mobile App (Flutter 3.x Dart)**  
> **Nguyên tắc bảo vệ**: Đổi mới 100% thị giác — Giữ nguyên 100% logic, API và State  
> **Nhánh Git triển khai**: `feature/ui-3.0-editorial`

---

## 🗺️ TỔNG QUAN LỘ TRÌNH 6 GIAI ĐOẠN ĐỒNG BỘ SONG SONG (WEB & MOBILE)

```mermaid
flowchart TD
    P0["Giai đoạn 0: Thiết Lập Lá Chắn An Toàn (Git Branch & Baseline Test)"]
    P1["Giai đoạn 1: Nền Tảng Design System 3.0 (Web CSS Tokens & Flutter AppColors Theme)"]
    P2["Giai đoạn 2: Bộ Mặt Đón Tiếp & Đặt Sân (Web HomePage/Booking & Flutter HomeScreen/BookingScreen)"]
    P3["Giai đoạn 3: Vé Ra Sân Điện Tử & Lịch Sử (Web Matchday Ticket & Flutter CustomPainter Ticket)"]
    P4["Giai đoạn 4: Bàn Điều Hành & Quản Trị (Web Staff POS Ledger & Flutter Admin QR Scanner)"]
    P5["Giai đoạn 5: Ghép Kèo Sân Cỏ & Tối Ưu Toàn Diện (Web Matchmaking & Flutter MatchmakingScreen)"]
    P6["Giai đoạn 6: Kiểm Thử Toàn Diện & Hợp Nhất Nhánh (Web E2E & Mobile Flutter Test)"]

    P0 --> P1
    P1 --> P2
    P2 --> P3
    P3 --> P4
    P4 --> P5
    P5 --> P6
```

---

## 📋 CHI TIẾT TỪNG GIAI ĐOẠN & ĐẦU VIỆC CHO CẢ HAI NỀN TẢNG

### 🛡️ GIAI ĐOẠN 0: Khởi Tạo Nhánh An Toàn & Chụp Baseline
- **Web & Mobile**:
  - Tạo nhánh chung: `git checkout -b feature/ui-3.0-editorial`.
  - Chạy bộ test kiểm thử tự động của hệ thống: `node scripts/test_automated_verification_suite.js`.
- **Nghiệm thu**: Nhánh an toàn được cô lập, nhánh `main` nguyên vẹn 100%.

---

### 🎨 GIAI ĐOẠN 1: Xương Sống Design System UI 3.0 (Web + Flutter)
- **Frontend Web (`frontend/`)**:
  - `index.html`: Nhúng font `Newsreader`, `Plus Jakarta Sans`, `Chivo Mono`.
  - `src/index.css`: Khai báo biến CSS `--color-paper-base`, `--color-racing-green`, `--color-trophy-gold`, viền kép, bóng cơ học.
  - Component dùng chung: `EditorialNavbar.jsx`, `EditorialBadge.jsx`, `MatchdayTicketStub.jsx`.
- **Flutter Mobile App (`mobile_app/`)**:
  - `lib/core/app_colors.dart`: Chuyển sang mã màu `paperBase`, `racingGreen`, `trophyGold`, `carbonInk`, `offsetShadow`.
  - `pubspec.yaml`: Thêm `google_fonts` để nạp font Serif và Mono.
  - Tạo widget dùng chung: `GazetteAppBar`, `EditorialButton`, `ClubStamp`.
- **Nghiệm thu**: Cả Web và Mobile App đều nạp thành công bộ màu và font chữ mới mà không ảnh hưởng logic.

---

### 🏟️ GIAI ĐOẠN 2: Trang Chủ & Màn Hình Đặt Sân (Core Booking UX)
- **Frontend Web**:
  - `HomePage.jsx`: Phong cách trang bìa ấn bản "The Green Turf Gazette", danh mục sân số La Mã, sổ đăng ký hội viên.
  - `CustomerBookingPage.jsx`: Lịch báo in, ma trận slot giờ mực in `InkTimeSlot`, countdown giữ chỗ 5 phút, thanh tóm tắt đơn cọc.
- **Flutter Mobile App**:
  - `home_screen.dart`: Banner phong cách câu lạc bộ, danh sách sân bóng với huy hiệu cỏ FIFA nổi bật.
  - `booking_screen.dart`: Dải ngày dạng tem vuông vức, ma trận slot giờ `InkSlotChip`, Bottom Sheet xác nhận giữ slot 5 phút realtime.
- **Nghiệm thu**: Cầu thủ thao tác mượt mà trên cả trình duyệt máy tính và điện thoại.

---

### 🎫 GIAI ĐOẠN 3: Kỷ Vật Thi Đấu & Vé Ra Sân Điện Tử
- **Frontend Web**:
  - `CustomerHistoryPage.jsx`: Bộ sưu tập vé vào sân bằng giấy dày cổ điển có rãnh đục lỗ, dấu mộc tròn đỏ, mã QR check-in to bản.
  - `VietQRModal.jsx`: Popup chuyển khoản VietQR mang phong cách giấy in sang trọng.
- **Flutter Mobile App**:
  - `my_bookings_screen.dart` & `ticket_detail_screen.dart`:
    - Vẽ vé đục lỗ răng cưa bằng `CustomPainter (ClassicTicketPainter)`.
    - Mã QR check-in nét căng qua `qr_flutter`, con dấu mộc câu lạc bộ dập chìm `CONFIRMED`.
- **Nghiệm thu**: Khách mở vé trên máy tính hay trên app điện thoại đều nhìn thấy tấm vé đồng nhất đẳng cấp.

---

### 👔 GIAI ĐOẠN 4: Bàn Điều Hành Nhân Viên & Quản Trị
- **Frontend Web**:
  - `StaffDashboard.jsx`: Sổ cái điều phối các sân (Master Schedule Ledger), trạm camera QR viền mực đen, POS quầy 1 chạm.
  - `AdminDashboard.jsx`: Báo cáo tài chính & tỷ lệ lấp đầy sân thường niên.
- **Flutter Mobile App**:
  - `admin_qr_scanner_screen.dart`: Khung ngắm quét camera 4 góc kim loại cổ điển, phản hồi rung haptic và chuông nhận diện vé trong 1 giây.
  - `admin_dashboard_screen.dart` & `admin_bookings_screen.dart`: Thẻ thống kê tinh tế, thao tác duyệt đơn nhanh.
- **Nghiệm thu**: Nhân viên tại quầy quét vé từ điện thoại khách bằng camera máy tính hoặc app mobile cực kỳ nhanh chóng.

---

### 🤝 GIAI ĐOẠN 5: Ghép Kèo Sân Cỏ & Tối Ưu Cảm Ứng Ngoài Sân
- **Frontend Web**:
  - `MatchmakingPage.jsx` & `MatchmakingMap.jsx`: Thẻ đội bóng thách đấu câu lạc bộ, bản đồ Leaflet tông màu giấy cổ điển.
- **Flutter Mobile App**:
  - `matchmaking_screen.dart`: Bảng thách đấu phủi, nút bấm to bản `44px` dễ thao tác bằng 1 ngón tay khi đang đi giày đá bóng ngoài sân.
- **Nghiệm thu**: Tính năng ghép kèo hoạt động đồng bộ giữa Web và Mobile.

---

### 🚀 GIAI ĐOẠN 6: Kiểm Thử Toàn Diện & Hợp Nhất Nhánh (Final Merge)
- Chạy trọn vẹn test suite tự động:
  - `node scripts/test_automated_verification_suite.js` (PASS 100%).
  - `node scripts/test_real_web_ui_e2e.js` (PASS 100%).
  - Kiểm tra build Flutter: `flutter analyze` hoặc chạy trên máy ảo Android/iOS.
- Mời bạn trực tiếp kiểm tra và nghiệm thu.
- Hợp nhất nhánh `feature/ui-3.0-editorial` vào `main`.
