# BẢN ĐỒ CẢI TỔ TOÀN DIỆN GIAO DIỆN (UI/UX REDESIGN MAP)
## HỆ THỐNG ĐẶT SÂN BÓNG ĐÁ — PHIÊN BẢN UI 3.0
### PHONG CÁCH CHÍNH THỨC: SWISS ATHLETIC MINIMALIST (TỐI GIẢN LƯỚI THỤY SĨ)

> **Dự án**: Sân Bóng Xanh (Football Field Booking System)  
> **Quyết định phê duyệt cuối cùng**: **Phong Cách 4: Swiss Athletic Minimalist**  
> **Trạng thái**: Đã khóa Design System & Hoàn tất bản đồ thiết kế chi tiết trước khi code.

---

## 1. Tuyên Ngôn Thiết Kế: "Precision, Utility & Pure Sport"

Sau khi thử nghiệm các trường phái khác nhau, dự án chính thức chọn **Swiss Athletic Minimalist (Tối Giản Lưới Thụy Sĩ)**:
- **Tập trung 100% vào Công Năng (Function First)**: Khách đặt sân chỉ cần 3 thông tin cốt lõi: *Sân nào? Mấy giờ? Giá bao nhiêu?* Hệ thống Thụy Sĩ loại bỏ tất cả chi tiết trang trí thừa thãi để người dùng chọn sân và thanh toán xong trong **10 đến 15 giây**.
- **Đập tan hoàn toàn "Vibe AI"**: AI sinh giao diện luôn có thói quen lười biếng: lạm dụng drop shadow mờ mịt, card bo tròn `24px` trôi nổi vô định, màu sắc ngọc bích xỉn màu. Phong cách Thụy Sĩ đi ngược lại hoàn toàn:
  - **Không dùng drop shadow mờ ảo** (Zero fuzzy shadows).
  - Cấu trúc dựa trên **Hệ thống Lưới Chuẩn Xác (Precision 1px Grid)**.
  - Phân tách khối bằng các đường kẻ hairline tinh xảo (`1px solid #E5E7EB`).
  - Tỷ lệ khoảng trắng (Whitespace) tinh tế, mạch lạc.
- **Tính Chính Xác Của Thể Thao (Athletic Timing)**: Khung giờ, giá tiền, thời gian giữ chỗ 5 phút được hiển thị như bảng đo điện tử của các giải đấu Olympic do TAG Heuer / Tissot bấm giờ.

---

## 2. Bảng So Sánh Trước & Sau Khi Cải Tổ

| Yếu tố | Giao diện cũ (AI Generic Vibe) | Giao diện mới UI 3.0 (Swiss Athletic Minimalist) |
| :--- | :--- | :--- |
| **Bảng màu** | Nền xám nhạt (`#f8fafc`), xanh ngọc lặp lại (`#10b981`). | Nền trắng tinh thể thao (`#FFFFFF`) kết hợp xám băng nhẹ (`#F8F9FA`), điểm xuyết **Xanh Sân Cỏ Chuẩn Quốc Tế (`#059669`)** và mực đen sâu (`#0F172A`). |
| **Cấu trúc khối** | Bo góc tròn lỏng lẻo (`16px - 24px`), bóng mờ trôi nổi. | **Lưới ô Thụy Sĩ 1px liền kề**, bo góc tối giản (`2px - 4px`), phẳng phiu, cứng cáp. |
| **Typography** | Font Inter mỏng, cỡ chữ đều đều thiếu phân cấp. | Tiêu đề: **Hình học đanh thép (`Plus Jakarta Sans` Bold)**; Con số & Khung giờ: **Tabular Mono (`JetBrains Mono`)** không bị nhảy khung. |
| **Ma trận giờ** | Các nút bấm rải rác khó bấm ngoài trời. | **Ma trận ô thời gian (Swiss Time Matrix)**: Nhìn lướt toàn bộ các sân và các slot trong 1 khung nhìn duy nhất. |
| **Thẻ đặt sân** | Popup trắng thông thường. | **Phiếu Vào Sân Kỹ Thuật Số Chuẩn Xác (Precision Digital Pass)** có mã QR nét căng và vạch thông số. |

---

## 3. Cấu Trúc Toàn Bộ Bộ Hồ Sơ Thiết Kế (Đã Khóa Phong Cách 4)

- 📄 [00-EXECUTIVE-SUMMARY.md](./00-EXECUTIVE-SUMMARY.md): Tuyên ngôn, định hướng và nguyên tắc Thụy Sĩ (Tài liệu này).
- 📄 [01-CHOSEN-DESIGN-STYLE.md](./01-CHOSEN-DESIGN-STYLE.md): Chi tiết triết lý, tỷ lệ vàng và văn hóa thị giác Thụy Sĩ.
- 📄 [02-DESIGN-SYSTEM-TOKENS.md](./02-DESIGN-SYSTEM-TOKENS.md): Bảng mã màu Hex, Typography, Grid rules, và 3 thành phần UI cốt lõi.
- 📄 [03-PAGE-BY-PAGE-BLUEPRINT.md](./03-PAGE-BY-PAGE-BLUEPRINT.md): Bản vẽ chi tiết từng màn hình Web (`HomePage`, `CustomerBookingPage`, `CustomerHistoryPage`, `StaffDashboard`, `AdminDashboard`).
- 📱 [06-MOBILE-FLUTTER-BLUEPRINT.md](./06-MOBILE-FLUTTER-BLUEPRINT.md): Bản thiết kế chi tiết Native Mobile App (Flutter 3.x).
- 🛡️ [05-SAFETY-MIGRATION-STRATEGY.md](./05-SAFETY-MIGRATION-STRATEGY.md): Chiến lược bảo vệ 4 lớp an toàn không gãy logic.
- 📄 [04-IMPLEMENTATION-ROADMAP.md](./04-IMPLEMENTATION-ROADMAP.md): Lộ trình 6 giai đoạn thực thi mã nguồn.
- 🌐 [styles-preview.html](./styles-preview.html): File demo trực quan (Đã kích hoạt mặc định tab Phong cách 4).
