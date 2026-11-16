# BẢN ĐỒ THIẾT KẾ CHI TIẾT TỪNG MÀN HÌNH (PAGE BLUEPRINT)
## CHI TIẾT CẢI TIẾN GIAO DIỆN THEO TỪNG TRANG

> Tài liệu này vạch ra sự thay đổi cụ thể trên từng màn hình, so sánh giữa cách làm cũ (AI vibe) và kiến trúc giao diện mới (Authentic Athletic UI).

---

## 1. Trang Chủ (HomePage.jsx)

### Hiện trạng cũ:
- Hero banner 2 cột thông thường: Bên trái chữ giới thiệu chung chung, bên phải nhét nguyên form đăng nhập/đăng ký trong 1 hộp trắng nổi bồng bềnh.
- Danh sách sân hiển thị dạng card trắng đơn điệu, icon emoji lặp lại.

### Thiết kế mới (Hero Sân Vận Động & Quick Action):
1. **Hero Section - "Night Match Atmosphere"**:
   - Background: Tông tối xanh cỏ đêm (`#080E0B`), phủ hiệu ứng ánh đèn pha sân bóng (Subtle radial glow từ góc trên) kết hợp đường kẻ vạch sân mờ tạo chiều sâu thực tế.
   - Headline: *"KHUNG GIỜ VÀNG - SẴN SÀNG RA SÂN"* (Font `Barlow Condensed`, in hoa mạnh mẽ).
   - Thanh tìm kiếm nhanh (Quick Pitch Finder): Tích hợp trực tiếp vào chân Hero: [Chọn ngày 📅] | [Loại sân: Sân 5 / Sân 7 / Sân 11] | [Khung giờ mong muốn] -> Nút `[ TÌM SÂN TRỐNG ⚡ ]` màu Volt rực lửa.
   - Thẻ thành viên / Đăng nhập: Được thiết kế gọn gàng dạng "Player Pass" ở góc hoặc mở modal riêng biệt, không chiếm nửa màn hình hero.

2. **Section Danh Sách Cụm Sân (Pitch Showcase)**:
   - Thẻ sân bóng hiển thị như "Thẻ Thông Tin Trận Đấu" (Match Card):
     - Hình ảnh thực tế của mặt sân cỏ với tỷ lệ 16:9 sắc nét.
     - Badge kỹ thuật: Loại cỏ nhân tạo, hệ thống đèn chiếu sáng, kích thước tiêu chuẩn.
     - Nút *"Xem Bảng Giờ Trống"* bấm là mở ngay xem trực tiếp trạng thái realtime.

3. **Section Dịch Vụ Đi Kèm (Locker & Refreshments)**:
   - Thiết kế dạng bảng danh mục phòng thay đồ (Locker Room Gear): Nước giải khát thể thao, áo pitch tập, thuê bóng thi đấu chuẩn FIFA, trọng tài.

---

## 2. Trang Đặt Sân & Chọn Khung Giờ (CustomerBookingPage.jsx)

### Hiện trạng cũ:
- Chọn ngày qua thanh WeekStrip thông thường.
- Lưới giờ (slots) hiển thị dày đặc, các nút bấm tròn nhỏ khó nhìn trên điện thoại khi đang ở sân.
- Giữ chỗ và checkout chuyển trang lộn xộn.

### Thiết kế mới (Interactive Pitch & Slot Matrix):
1. **Thanh Chọn Lịch Đá (Interactive Match Calendar)**:
   - Dải ngày thiết kế dạng bảng số áo thi đấu: Thứ, ngày, tháng hiển thị to bản, ngày hôm nay có đèn LED xanh báo hiệu.
2. **Sa Bàn Sân Bóng Trực Quan (2D Tactical Pitch Selector)**:
   - Hiển thị trực quan: Sân 7 Số 1, Sân 7 Số 2, Sân 7 Số 3 cạnh nhau.
   - Màu sắc trên sa bàn thể hiện ngay sân nào đang kín lịch, sân nào đang trống nhiều slot.
3. **Ma Trận Giờ Đá Realtime (Live Time Slots)**:
   - Mỗi slot là một ô thẻ kỹ thuật số:
     - Giờ bắt đầu - Giờ kết thúc (Font `JetBrains Mono`).
     - Giá tiền rõ ràng theo từng khung giờ (Giờ vàng / Giờ thường).
     - Trạng thái đếm ngược: Nếu có người đang giữ chỗ 5 phút, thanh viền chạy hiệu ứng countdown màu vàng cam.
4. **Hộp Đơn Đặt Sân Dạng Phiếu Thi Đấu (Match Order Drawer)**:
   - Khi chọn slot, thanh trượt dưới màn hình (hoặc sidebar bên phải trên Desktop) hiện thông tin tổng kết:
     - Sân được chọn + Khung giờ.
     - Dịch vụ gọi thêm (nước uống, áo pitch).
     - Nút xác nhận giữ chỗ `[ GIỮ CHỖ 5 PHÚT & THANH TOÁN QR ]`.

---

## 3. Trang Lịch Sử & Thẻ Vé Của Khách (CustomerHistoryPage.jsx)

### Hiện trạng cũ:
- Bảng danh sách đơn hàng bình thường kiểu hóa đơn kế toán, thiếu tính ứng dụng khi ra sân.

### Thiết kế mới (Matchday Digital Passes & Check-in QR):
1. **Thẻ Vé Sân Bóng Điện Tử (Digital Match Ticket)**:
   - Mỗi đơn đặt thành công được hiển thị như một **Tấm Vé Vào Sân**:
     - Phía trên: Tên Sân, Sân số mấy, Giờ thi đấu (in cực to để cầu thủ nhìn lướt là biết).
     - Ở giữa: Đường kẻ răng cưa (Perforated line) đục lỗ 2 bên.
     - Phía dưới: Mã QR check-in cỡ lớn. Khách đến sân chỉ cần mở màn hình này đưa cho nhân viên quét là xong thủ tục trong 2 giây.
2. **Bộ Lọc Đơn Thông Minh (Smart Match Filter)**:
   - Tab "Trận Sắp Tới" (Upcoming Matches) được ghim ưu tiên trên cùng với đồng hồ đếm ngược: *"Còn 3 giờ 15 phút nữa bóng lăn"*.
   - Tab "Lịch Sử Trận Đấu" (Past Matches) lưu trữ để đặt lại nhanh với 1 chạm (`Đặt Lại Khung Giờ Này`).

---

## 4. Bảng Điều Khiển Nhân Viên (StaffDashboard.jsx) & POS Tại Quầy

### Hiện trạng cũ:
- Giao diện nhiều bảng biểu, thao tác nhận sân, bán nước, gia hạn giờ bị phân mảnh.

### Thiết kế mới (Stadium Control Room & Quick POS):
1. **Chế độ Timeline Toàn Bộ Sân (Multi-Pitch Schedule Timeline)**:
   - Bố cục Gantt Chart trực quan theo chiều ngang:
     - Cột dọc: Sân 1, Sân 2, Sân 3...
     - Cột ngang: Trục thời gian từ 06:00 đến 23:00.
   - Nhân viên chỉ cần nhìn màn hình là biết sân nào đang đá (thanh màu xanh lá chuyển động), sân nào sắp hết giờ (nhấp nháy đỏ), sân nào chưa đến (màu vàng).
2. **Thao Tác Quầy 1-Chạm (Quick POS Bar)**:
   - Tích hợp máy quét QR camera trực tiếp góc trên để check-in cho khách đến sân.
   - Thêm nhanh nước tăng lực, nước suối, bóng thi đấu vào hóa đơn của sân đang đá chỉ với 1 click.
   - Nút Gia Hạn Giờ (Extend Slot) cảnh báo ngay lập tức nếu slot kế tiếp đã có người đặt trước.

---

## 5. Bảng Quản Trị Trọng Tâm (AdminDashboard.jsx)

### Hiện trạng cũ:
- Dashboard quản trị theo template thông thường, thống kê số liệu rời rạc.

### Thiết kế mới (Executive Stadium Analytics):
1. **Chỉ Số Hoạt Động Cốt Lõi (Key Metrics HUD)**:
   - Tỷ lệ lấp đầy sân (Occupancy Rate %) theo từng ngày trong tuần.
   - Doanh thu theo giờ vàng vs giờ thấp điểm.
   - Sân nào mang lại doanh thu cao nhất.
2. **Ma Trận Cấu Hình Giá & Khung Giờ (Dynamic Pricing Grid)**:
   - Giao diện tinh gọn giúp chỉnh giá giờ cao điểm (17h30 - 20h30), ngày cuối tuần nhanh chóng, không cần nhập form phức tạp.

---

## 6. Màn Hình Tìm Đối Thủ / Ghép Kèo (MatchmakingPage.jsx)

### Hiện trạng cũ:
- Danh sách bài đăng tìm đối dạng feed diễn đàn thô sơ.

### Thiết kế mới (Tactical Matchmaking & Radar Board):
1. **Radar Tìm Kèo Sân Bóng**:
   - Thẻ đội bóng được thiết kế như Thẻ Cầu Thủ (Player/Team Card FIFA):
     - Logo đội bóng, tên đội.
     - Trình độ (Kèo nhẹ nhàng / Kèo giao lưu dưỡng sinh / Kèo máu lửa sân 7).
     - Quy chuẩn chia tiền sân: Chia 5-5, hoặc Đội thua trả toàn bộ.
2. **Bản Đồ Ghép Kèo (Map Integration)**:
   - Tích hợp Leaflet Map với style bản đồ Dark Turf, hiển thị các cụm sân đang có đội tìm kèo trong bán kính 5km - 10km.
