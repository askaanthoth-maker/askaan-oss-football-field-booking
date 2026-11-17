# LỘ TRÌNH THI CÔNG MOBILE APP UI 3.0 (SWISS ATHLETIC MINIMALIST)
## DỰ ÁN: ỨNG DỤNG DI ĐỘNG SÂN BÓNG XANH (FLUTTER)

> **Mã nguồn**: `mobile_app/lib/`  
> **Framework**: Flutter 3.x / Dart  
> **Ngôn ngữ thiết kế**: **Swiss Athletic Minimalist** (Tối Giản Lưới Thụy Sĩ + Xanh Sân Cỏ `#059669` / `#0A3D24`)  
> **Nhánh Git triển khai**: `feature/mobile-ui-3.0-swiss`  
> **Tiêu chí**: Tốc độ phản hồi cực nhanh, phẳng phiu 100%, đường viền 1px sắc nét, số liệu Tabular Mono rõ ràng, phi AI, đặt sân và quét mã vé dưới 10 giây.

---

## 🗺️ TỔNG QUAN 5 GIAI ĐOẠN TRIỂN KHAI

```mermaid
flowchart TD
    M0["Giai đoạn M0: Lá Chắn An Toàn (Tạo nhánh Git feature/mobile-ui-3.0-swiss)"]
    M1["Giai đoạn M1: Thư Viện Swiss Widgets Dùng Chung (AppBar, Button, Slot, Pass)"]
    M2["Giai đoạn M2: Màn Hình Khách Hàng (Home, Booking Ma Trận Giờ & TabBar)"]
    M3["Giai đoạn M3: Vé Kỹ Thuật Số & Ghép Kèo (Digital Pass, VietQR, Matchmaking)"]
    M4["Giai đoạn M4: Quản Trị & Trạm Quét QR (Dispatcher, Scanner 4 Góc Ngắm)"]
    M5["Giai đoạn M5: Kiểm Thử Toàn Diện & Hợp Nhất Vào Main"]

    M0 --> M1
    M1 --> M2
    M2 --> M3
    M3 --> M4
    M4 --> M5
```

---

## 📋 CHI TIẾT TỪNG GIAI ĐOẠN

### 🛡️ GIAI ĐOẠN M0: Khởi Tạo Nhánh & Bảo Vệ Mã Nguồn (ĐÃ HOÀN THÀNH ✅)
- Tạo nhánh cô lập `feature/mobile-ui-3.0-swiss`.
- Nhánh `main` an toàn tuyệt đối.

---

### 🎨 GIAI ĐOẠN M1: Thư Viện Swiss Widgets Dùng Chung (`mobile_app/lib/widgets/`) (ĐÃ HOÀN THÀNH ✅)
Xây dựng các thành phần giao diện nền tảng theo chuẩn Thụy Sĩ:
1. `widgets/swiss_app_bar.dart`: Thanh tiêu đề phẳng, viền đáy 1px `#E2E8F0`, logo hộp vuông xanh emerald `⚽`, font chữ in hoa dứt khoát.
2. `widgets/swiss_button.dart`: Nút bấm phẳng, bo góc 4px, các biến thể:
   - Primary: Nền xanh emerald `#059669` chữ trắng.
   - Dark: Nền đen tuyền `#0F172A` chữ trắng.
   - Outline: Nền trắng, viền 1px `#E2E8F0` hoặc `#CBD5E1`.
3. `widgets/swiss_badge.dart`: Huy hiệu trạng thái viền 1px, bo góc 2px, màu sắc ngữ nghĩa rõ ràng.
4. `widgets/swiss_slot_cell.dart`: Ô hiển thị slot giờ bóng lăn dạng lưới 1px, 4 trạng thái:
   - Trống: Khung xanh mint, chữ xanh `#047857`, bấm 1 chạm.
   - Đang chọn: Nền xanh emerald đậm `#059669` chữ trắng.
   - Giữ chỗ 5 phút: Nền vàng hổ phách, countdown realtime.
   - Đã kín / Đã qua: Nền xám nhạt, gạch mờ.
5. `widgets/digital_pass_card.dart`: Thẻ vé điện tử Match Day Pass, header xanh lục đậm `#0A3D24`, mã QR sắc nét trung tâm, font số đơn khoảng cách đều.

---

### 🏟️ GIAI ĐOẠN M2: Trải Nghiệm Khách Hàng Cốt Lõi (`screens/`) (ĐÃ HOÀN THÀNH ✅)
Lột xác giao diện xem sân và đặt sân trực tiếp:
1. `screens/main_tab_screen.dart`: Thanh BottomNavigationBar phẳng chuẩn Thụy Sĩ, đường viền trên 1px, icon tối giản, không đổ bóng mờ.
2. `screens/home_screen.dart`:
   - Dải đếm 3 chỉ số thể thao: `100% Cỏ FIFA Pro` | `500 Lux Đèn LED` | `10s Đặt Sân`.
   - Danh sách cụm sân viền hairline 1px, thẻ sân với thanh chỉ báo xanh 3px trên đỉnh.
3. `screens/booking_screen.dart`:
   - Dải ngày chọn ngang (Horizontal Date Strip) với nút "Hôm Nay" xanh emerald.
   - Ma trận giờ lưới 2-3 cột liền mạch, hiển thị trực quan các ca Sáng / Chiều / Tối (Giờ Vàng).
   - Bottom sheet chốt đơn 10 giây: chọn nhanh nước uống (Revive, Sting, Lavie) và nút đặt sân dứt khoát.
4. `screens/pitch_detail_screen.dart`: Trang thông số kỹ thuật sân (kích thước, loại cỏ, đèn chiếu sáng, tiện ích).

---

### 🎫 GIAI ĐOẠN M3: Vé Số Hóa & Ghép Kèo Sân Cỏ (ĐÃ HOÀN THÀNH ✅)
1. `screens/my_bookings_screen.dart`: Danh sách vé vào sân dạng Digital Pass Cards, bộ lọc tab phẳng (Tất cả, Chờ duyệt, Đã xác nhận, Đang đá, Hoàn tất).
2. `screens/ticket_detail_screen.dart`: Chi tiết vé số hóa, bảng kê dịch vụ nước uống, mã QR check-in, nút gọi thanh toán VietQR với mã QR ngân hàng tự động.
3. `screens/matchmaking_screen.dart`: Sàn tìm đối thủ giao hữu thể thao phẳng 1px, huy hiệu trình độ (Vừa phải / Căng sức / Giao lưu), nút gọi điện và kết nối Zalo 1 chạm.

---

### 👔 GIAI ĐOẠN M4: Quản Trị & Trạm Quét QR Lễ Tân (ĐÃ HOÀN THÀNH ✅)
1. `screens/admin_qr_scanner_screen.dart`: Khung ngắm quét camera Thụy Sĩ với 4 vạch ngắm góc xanh emerald `#059669`, kiểm tra vé tức thì dưới 1 giây.
2. `screens/admin_dashboard_screen.dart`: Bàn điều hành doanh thu và tỷ lệ lấp đầy sân dạng thẻ số phẳng.
3. `screens/admin_bookings_screen.dart` & `screens/admin_pitches_screen.dart`: Quản lý danh sách đặt sân và trạng thái sân (Sẵn sàng / Bảo trì).

---

### 🚀 GIAI ĐOẠN M5: Phân Tích Mã Nguồn, Kiểm Thử & Hợp Nhất (ĐÃ HOÀN THÀNH ✅)
1. Phân tích cú pháp Dart & Flutter lint.
2. Kiểm tra tính toàn vẹn của tất cả các luồng dữ liệu (Provider, Dio, Socket.io).
3. Đã vượt qua 42 bài kiểm thử Automated Verification Suite (IEEE 829) đạt 100% PASS.
4. Đã vượt qua 22 kịch bản Real Web UI Chrome E2E đạt 100% PASS.
5. Hợp nhất nhánh `feature/mobile-ui-3.0-swiss` an toàn vào `main`.
