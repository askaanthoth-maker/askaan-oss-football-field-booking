# LỘ TRÌNH CHI TIẾT NÂNG CẤP UI 3.0 (THE SWISS ATHLETIC REVAMP)
## DỰ ÁN: SÂN BÓNG XANH — ĐỒNG BỘ CẢ WEB & NATIVE MOBILE APP (FLUTTER)

> **Tên chiến dịch**: Sân Bóng Xanh UI 3.0 (Swiss Athletic Revamp)  
> **Phong cách**: Swiss Athletic Minimalist (Tối Giản Lưới Thụy Sĩ)  
> **Mục tiêu**: Tối ưu 100% công năng, đường lưới 1px tinh xảo, đặt sân trong 10 giây, phi AI  
> **Nhánh Git triển khai**: `feature/ui-3.0-editorial` (hoặc đổi tên thành `feature/ui-3.0-swiss`)

---

## 🗺️ TỔNG QUAN LỘ TRÌNH 6 GIAI ĐOẠN

```mermaid
flowchart TD
    P0["Giai đoạn 0: Thiết Lập Lá Chắn An Toàn (Git Branch & Baseline Test)"]
    P1["Giai đoạn 1: Nền Tảng Design System Thụy Sĩ (Web CSS Grid Tokens & Flutter AppColors)"]
    P2["Giai đoạn 2: Bộ Mặt Tối Giản & Ma Trận Đặt Sân (Web HomePage & Booking Swiss Matrix)"]
    P3["Giai đoạn 3: Vé Kỹ Thuật Số Chuẩn Xác (Web Digital Pass & Flutter DigitalPassCard)"]
    P4["Giai đoạn 4: Bàn Điều Hành & Quản Trị Trực Quan (Web Staff Dispatcher & Admin Analytics)"]
    P5["Giai đoạn 5: Ghép Kèo Sân Cỏ & Tối Ưu Mobile (Matchmaking Grid & Responsive)"]
    P6["Giai đoạn 6: Kiểm Thử E2E Toàn Diện & Hợp Nhất Nhánh (Final Verification & Merge)"]

    P0 --> P1
    P1 --> P2
    P2 --> P3
    P3 --> P4
    P4 --> P5
    P5 --> P6
```

---

## 📋 CHI TIẾT CÁC GIAI ĐOẠN TRIỂN KHAI

### 🛡️ GIAI ĐOẠN 0: Khởi Tạo Nhánh & Chụp Baseline (Đã Hoàn Thành)
- Đã tạo nhánh Git cô lập an toàn, nhánh `main` nguyên vẹn.
- Bộ test 42/42 PASS 100%.

---

### 🎨 GIAI ĐOẠN 1: Nền Tảng Tokens Thụy Sĩ (Chuẩn Bị Sẵn Sàng Code)
- **Frontend Web**:
  - `frontend/index.html`: Nhúng font `Plus Jakarta Sans` và `JetBrains Mono`.
  - `frontend/src/index.css`: Thiết lập bảng màu Thụy Sĩ: Nền trắng `#FFFFFF`, chữ đen `#0F172A`, điểm nhấn xanh sân cỏ `#059669`, đường lưới `--border-swiss: 1px solid #E2E8F0`. Cắt bỏ drop-shadow mờ ảo.
  - Component dùng chung: `SwissButton.jsx`, `SwissBadge.jsx`, `PrecisionDigitalPass.jsx`.
- **Flutter Mobile App**:
  - `mobile_app/lib/core/app_colors.dart`: Cập nhật bảng màu `canvas`, `pitchBlack`, `primary (#059669)`, `border (#E2E8F0)`.

---

### 🏟️ GIAI ĐOẠN 2: Lột Xác Trang Chủ & Ma Trận Đặt Sân (Trọng Tâm 1)
- **Frontend Web**:
  - `HomePage.jsx`: Giao diện Cổng đặt sân thể thao Thụy Sĩ, thanh tìm kiếm tốc độ, tổng quan ma trận trạng thái các sân.
  - `CustomerBookingPage.jsx`:
    - Dải ngày Thụy Sĩ `Precision Date Tabs`.
    - Ma trận khung giờ `SwissTimeMatrix` chia ô 1px liền mạch, countdown giữ slot 5 phút realtime qua Socket.io.
    - Thanh chốt đơn bên phải: Tóm tắt 4 dòng, nút thanh toán đen tuyền dứt khoát.
- **Flutter Mobile App**:
  - Cập nhật `HomeScreen` và `BookingScreen` theo ma trận giờ lưới phẳng.

---

### 🎫 GIAI ĐOẠN 3: Thẻ Vào Sân Kỹ Thuật Số (Trọng Tâm 2)
- **Frontend Web & Mobile App**:
  - `CustomerHistoryPage.jsx` & `ticket_detail_screen.dart`:
    - Chuyển đổi thành thẻ vé kỹ thuật số (Precision Digital Pass) phẳng, mã QR nét căng, không rườm rà.
    - Modal VietQR thanh toán 1-chạm đồng bộ phong cách tối giản.

---

### 👔 GIAI ĐOẠN 4: Bàn Điều Hành & Quản Trị Trực Quan
- **Frontend Web**:
  - `StaffDashboard.jsx`: Bảng điều phối sân vận động dạng lưới ngang (Dispatcher Grid), trạm quét QR camera siêu tốc, POS quầy 1 chạm.
  - `AdminDashboard.jsx`: Báo cáo chỉ số hoạt động dạng số liệu tinh khiết.
- **Flutter Mobile App**:
  - `admin_qr_scanner_screen.dart`: Khung quét QR camera tối giản 4 góc ngắm.

---

### 🤝 GIAI ĐOẠN 5: Ghép Kèo Sân Cỏ & Tinh Chỉnh Cảm Ứng Mobile
- Nâng cấp `MatchmakingPage.jsx` theo phong cách bảng thách đấu tối giản.
- Tinh chỉnh Responsive trên điện thoại: Tối ưu ngón tay cái, bấm slot trong 1 chạm.

---

### 🚀 GIAI ĐOẠN 6: Kiểm Thử Toàn Diện & Nghiệm Thu
- Chạy toàn bộ test tự động: `node scripts/test_automated_verification_suite.js` và `node scripts/test_real_web_ui_e2e.js`.
- Bàn giao để bạn tự tay trải nghiệm trên trình duyệt.
- Hợp nhất (Merge) nhánh vào `main`.
