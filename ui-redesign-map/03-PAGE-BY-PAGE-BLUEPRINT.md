# BẢN ĐỒ THIẾT KẾ CHI TIẾT TỪNG MÀN HÌNH (PAGE BLUEPRINT)
## PHONG CÁCH: SWISS ATHLETIC MINIMALIST (TỐI GIẢN LƯỚI THỤY SĨ)

> Kế hoạch tái thiết kế từng trang trong ứng dụng theo phong cách **Tối giản Lưới Thụy Sĩ**. Đặt tốc độ đặt sân và tính chuẩn xác lên hàng đầu.

---

## 1. Trang Chủ (HomePage.jsx) — "The Athletic Grid Portal"

### Ý tưởng chủ đạo:
Cắt bỏ các banner quảng cáo dài dòng. Khách hàng vào trang là thấy ngay bảng tổng quan trạng thái các sân bóng hôm nay và có thể bắt đầu đặt sân trong 1 click.

### Chi tiết các phần:
1. **Header / Navbar Thụy Sĩ**:
   - Logo: Hình vuông màu xanh sân cỏ (`12px x 12px #059669`) bên cạnh chữ in đậm: **`SÂN BÓNG XANH`**.
   - Phụ đề: `PITCHFLOW SYSTEM — 2026`.
   - Menu ngang tối giản: [Lịch Sân] • [Sơ Đồ 2D] • [Bảng Giá] • [Tra Cứu Vé] • [Tài Khoản].
   - Đường viền đáy 1px xám mảnh (`border-bottom: 1px solid #E2E8F0`).

2. **Hero Section Tinh Gọn (Speed Booking Bar)**:
   - Headline: *"Đặt Sân Bóng Đá Nhanh Chóng & Chuẩn Xác"*.
   - Subtitle: *"Đồng bộ dữ liệu thời gian thực trực tiếp từ hệ thống quản lý sân cỏ."*
   - Thanh chọn nhanh 1-chạm (Quick Bar) gắn liền trên Hero:
     `[ Chọn Ngày 📅 ] | [ Cụm Sân A / B / C ] | [ Khung Giờ ] -> [ XEM GIỜ TRỐNG ⚡ ]`.

3. **Bảng Trạng Thái Các Sân Trực Quan (Pitch Matrix Overview)**:
   - Mỗi cụm sân được thể hiện như một khối ma trận lưới 1px:
     - Tên sân: `CỤM SÂN 1 (SÂN 7 VIP)` — Nhãn xanh: `● 04 KHUNG GIỜ CÒN TRỐNG`.
     - Lưới 4-6 slot giờ trong ngày: Khách nhìn lướt qua là biết ngay giờ nào còn, giờ nào hết mà chưa cần phải vào sâu trang đặt.

4. **Khu Vực Đăng Nhập / Thành Viên**:
   - Mở modal popup tinh gọn hoặc khung nhỏ bên phải, không chiếm nửa trang như giao diện cũ.

---

## 2. Trang Đặt Sân & Chọn Giờ (CustomerBookingPage.jsx) — "Swiss Time Matrix"

### Ý tưởng chủ đạo:
Màn hình cốt lõi nhất của ứng dụng: Ma trận thời gian tương tác mượt mà như Google Calendar / Linear.

### Chi tiết các phần:
1. **Dải Thẻ Ngày (Precision Date Tabs)**:
   - Các ô ngày xếp liền kề nhau bằng đường lưới 1px.
   - Hiển thị: Thứ, Ngày/Tháng, số lượng slot trống trong ngày (`Hôm nay (6 trống)`).
   - Ngày đang chọn: Nền màu đen tuyền `#0F172A`, chữ trắng tinh, có vạch xanh emerald.
2. **Ma Trận Lưới Thời Gian (Swiss Time Slots Matrix)**:
   - Khung lưới liền kề không kẽ hở (Gap 1px):
     - **Slot khả dụng**: Nền trắng, giờ font mono đen đậm, giá tiền font mono xanh emerald (`#059669`).
     - **Slot đang có người giữ chỗ 5 phút**: Nền vàng nhạt `#FFFBEB`, chữ vàng amber `#D97706`, đồng hồ đếm lùi `4:59...`.
     - **Slot đã kín**: Nền xám nhạt `#F1F5F9`, chữ mờ `Kín Lịch`.
     - **Slot bạn đang chọn**: Nền đen `#0F172A`, chữ trắng, giá tiền xanh nhạt (`#A7F3D0`).
3. **Thanh Chốt Đơn Tức Thì (Instant Checkout Panel)**:
   - Nằm cố định ở cột phải (hoặc thanh bar trượt dưới đáy trên điện thoại).
   - Hiển thị ngắn gọn 4 dòng:
     - Khung giờ đã chọn: `17:30 - 19:00 (90 phút)`
     - Sân: `Sân 1 (7 người)`
     - Tiền thuê sân & Tiền cọc: `150.000 VNĐ (Cọc 30%)`
     - Đồng hồ đếm ngược giữ slot: `Bảo lưu 05:00`
   - Nút hành động: `[ TIẾN HÀNH THANH TOÁN QR ]` màu đen tuyền chữ trắng, hover đổi màu nhẹ, bấm là mở ngay VietQR.

---

## 3. Trang Lịch Sử & Thẻ Vé Của Khách (CustomerHistoryPage.jsx)

### Ý tưởng chủ đạo:
Thẻ vào sân kỹ thuật số (Precision Digital Pass) tinh gọn, không rườm rà.

### Chi tiết các phần:
1. **Danh Sách Vé Kỹ Thuật Số (Digital Passes)**:
   - Mỗi đơn đặt thành công được hiển thị dưới dạng một thẻ vé phẳng hình học:
     - Góc trái: Tên sân, Khung giờ, Ngày đá (font to rõ ràng).
     - Góc phải: Mã QR check-in cỡ lớn (`120x120px`) nét căng.
     - Trạng thái: Badge xanh `● ĐÃ XÁC NHẬN` hoặc vàng `● CHỜ DUYỆT CỌC`.
2. **Tab Lọc Đơn Tinh Tế**:
   - [Trận Sắp Tới] • [Trận Đã Đá] • [Đã Hủy].
   - Nút thao tác nhanh: `[ Tải Mã QR ]` • `[ Xem Bản Đồ Đường Đi ]` • `[ Đặt Lại Giờ Này ]`.

---

## 4. Bảng Điều Khiển Nhân Viên (StaffDashboard.jsx) & POS Quầy

### Ý tưởng chủ đạo:
Bảng điều phối sân vận động chuẩn xác theo phút (Dispatcher Grid).

### Chi tiết các phần:
1. **Lịch Điều Phối Lưới Ngang (Multi-Pitch Schedule Grid)**:
   - Trục thời gian từ 06:00 đến 23:00 chia vạch 30 phút một đường kẻ.
   - Sân 1, Sân 2, Sân 3 hiển thị như các thanh tiến độ (Gantt bars):
     - Xanh lá: Đang có khách đá trên sân.
     - Đen/Xám: Chưa đến giờ hoặc sân trống.
     - Nhấp nháy nhẹ: Sắp hết giờ trong 10 phút nữa.
2. **Quầy Check-in Siêu Tốc (Rapid Reception Bar)**:
   - Máy quét QR camera viền khung hairline 1px sắc nét, quét mã của khách trong 1 giây là hệ thống tự đổi trạng thái sang "ĐÃ VÀO SÂN".
   - Bảng POS thêm nước giải khát, tiền áo bib dạng bảng tính tối giản, tính tổng tiền tự động.

---

## 5. Bảng Quản Trị Hệ Thống (AdminDashboard.jsx)

### Ý tưởng chủ đạo:
Báo cáo số liệu dạng bảng số liệu tinh khiết (Pure Data Metrics).

### Chi tiết các phần:
1. **Chỉ Số Hoạt Động (Key Performance Indicators)**:
   - Doanh thu hôm nay, Số trận đã đá, Tỷ lệ lấp đầy sân (% Occupancy).
   - Thiết kế tối giản: Số to bản font mono, không dùng đồ thị rườm rà khó nhìn.
2. **Cấu Hình Khung Giờ & Bảng Giá (Dynamic Pricing Table)**:
   - Bảng cấu hình giá giờ thường vs giờ cao điểm tinh gọn, chỉnh sửa trực tiếp trên ô (Inline Edit).
