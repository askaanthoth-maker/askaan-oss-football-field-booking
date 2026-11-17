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

### 🛡️ GIAI ĐOẠN 0: Khởi Tạo Nhánh & Chụp Baseline (ĐÃ HOÀN THÀNH ✅)
- Đã tạo nhánh Git cô lập an toàn, nhánh `main` nguyên vẹn.
- Bộ test 42/42 PASS 100%.

---

### 🎨 GIAI ĐOẠN 1: Nền Tảng Tokens Thụy Sĩ (ĐÃ HOÀN THÀNH ✅)
- **Frontend Web**:
  - `frontend/index.html`: Nhúng font `Plus Jakarta Sans` và `JetBrains Mono`.
  - `frontend/src/index.css`: Thiết lập bảng màu Thụy Sĩ: Nền trắng `#FFFFFF`, chữ đen `#0F172A`, điểm nhấn xanh sân cỏ `#059669`, đường lưới `--border-swiss: 1px solid #E2E8F0`. Cắt bỏ drop-shadow mờ ảo.
  - Component dùng chung: `SwissButton.jsx`, `SwissBadge.jsx`, `PrecisionDigitalPass.jsx`.
- **Flutter Mobile App**:
  - `mobile_app/lib/core/app_colors.dart`: Cập nhật bảng màu `canvas`, `pitchBlack`, `primary (#059669)`, `border (#E2E8F0)`.

---

### 🏟️ GIAI ĐOẠN 2: Lột Xác Trang Chủ & Ma Trận Đặt Sân (ĐÃ HOÀN THÀNH ✅)
- **Frontend Web**:
  - `HomePage.jsx`: Giao diện Cổng đặt sân thể thao Thụy Sĩ, thanh tìm kiếm tốc độ, tổng quan ma trận trạng thái các sân, 3 chỉ số thể thao uy tín.
  - `CustomerBookingPage.jsx`:
    - Dải ngày Thụy Sĩ `WeekStrip` với nút "Hôm nay" xanh ngọc emerald.
    - Ma trận khung giờ chia ô 1px liền mạch, countdown giữ slot 5 phút realtime qua Socket.io.
    - Modal đặt sân & chọn dịch vụ tinh gọn, chuẩn Swiss Athletic.

---

### 🎫 GIAI ĐOẠN 3: Thẻ Vào Sân Kỹ Thuật Số & VietQR (ĐÃ HOÀN THÀNH ✅)
- **Frontend Web & Mobile App**:
  - `CustomerHistoryPage.jsx`: Chuyển đổi thành thẻ vé kỹ thuật số (Digital Match Pass) phẳng, dải màu xanh lục đậm `#0A3D24`, mã QR nét căng.
  - `VietQRModal.jsx`: Modal VietQR thanh toán 1-chạm đồng bộ phong cách tối giản, sao chép tức thì.

---

### 👔 GIAI ĐOẠN 4: Bàn Điều Hành & Quản Trị Trực Quan (ĐÃ HOÀN THÀNH ✅)
- **Frontend Web**:
  - `StaffDashboard.jsx`: Bảng điều phối sân vận động dạng lưới ngang (Dispatcher Grid), trạm quét QR camera siêu tốc, POS quầy 1 chạm.
  - `QrCameraScannerModal.jsx`: Khung ngắm camera 4 góc crosshair Thụy Sĩ và đèn tín hiệu trực tiếp.
  - `AdminDashboard.jsx`: Báo cáo ma trận doanh thu, quản trị dynamic pricing và cấu hình VietQR phẳng.
  - `App.css`: Tinh giản toàn bộ hệ thống lớp giao diện sang đường nét phẳng 1px, bo góc 4px/2px.

---

### 🤝 GIAI ĐOẠN 5: Ghép Kèo Sân Cỏ & Tối Ưu Mobile (ĐÃ HOÀN THÀNH ✅)
- `MatchmakingPage.jsx`: Nâng cấp theo phong cách bảng thách đấu Thụy Sĩ tối giản, bộ lọc loại sân 5/7/11, thẻ trận đấu viền hairline 1px, nút gọi điện thoại và Zalo 1-chạm tiện lợi.

---

### 🚀 GIAI ĐOẠN 6: Kiểm Thử Toàn Diện & Nghiệm Thu (ĐÃ HOÀN THÀNH ✅)
- Chạy toàn bộ test tự động:
  - `node scripts/test_automated_verification_suite.js`: **42/42 tests PASS (100%)**.
  - `node scripts/test_real_web_ui_e2e.js`: **22/22 tests PASS (100%)**.
- Hợp nhất (Fast-forward Merge) nhánh `feature/ui-3.0-editorial` vào nhánh `main` thành công.
- Build production frontend hoàn tất trong 3.73s với 0 lỗi.
