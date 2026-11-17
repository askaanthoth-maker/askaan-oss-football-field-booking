# BẢN ĐỒ THIẾT KẾ CHI TIẾT TỪNG MÀN HÌNH (PAGE BLUEPRINT)
## PHONG CÁCH: EDITORIAL FOOTBALL CLUB

> Kế hoạch tái thiết kế từng trang trong ứng dụng theo phong cách **Tạp chí Thể thao & Câu lạc bộ Cổ điển**.

---

## 1. Trang Chủ (HomePage.jsx) — "The Football Gazette Cover"

### Ý tưởng chủ đạo:
Trang chủ được bài trí như trang bìa của một ấn phẩm bóng đá danh tiếng phát hành định kỳ.

### Chi tiết các phần:
1. **Masthead & Header (Đầu trang)**:
   - Dòng tiêu đề nhỏ trên cùng: `ANNUAL ISSUE NO. 24 — EST. 2026 — SÂN BÓNG XANH FOOTBALL CLUB`.
   - Tên thương hiệu lớn chính giữa: **`THE GREEN TURF GAZETTE`** (Font `Newsreader` 42px, màu Xanh lục bảo `#073822`).
   - Đường kẻ đôi ấn bản (`border-bottom: 3px double #141716`) chạy dài toàn chiều ngang.
   - Thanh điều hướng (Navbar): [Trang Đầu] • [Đặt Sân Thi Đấu] • [Luật Thi Đấu & Dịch Vụ] • [Hội Cổ Động Viên / Đăng Nhập].

2. **Hero Feature Story (Bài viết trang bìa & Đặt sân nhanh)**:
   - Cột trái (65%): Headline báo chí cổ điển:
     > *"Khung Giờ Vàng Chiều Tối: Nơi Khởi Nguồn Những Trận Derby Sân 7 Bất Hủ"*
   - Đoạn dẫn chứng (Lead paragraph): Chữ nghiêng tinh tế với đường kẻ chỉ vàng đồng bên trái.
   - Nút hành động chính: `[ ĐẶT LỊCH RA SÂN NGAY → ]` màu Xanh Lục Bảo viền mực đen, bóng cứng `4px 4px 0px #141716`.
   - Cột phải (35%): Hộp "Thẻ Thành Viên Câu Lạc Bộ" (Club Member Pass) hoặc Form Đăng nhập nhanh được thiết kế như cuốn sổ đăng ký hội viên của thập niên 90.

3. **Pitch Showcase (Danh mục cụm sân)**:
   - Thay thế các card trắng tròn trịa bằng **Khung danh sách sân in ấn (Gazette Pitch Sheet)**:
     - Đánh số La Mã: `I. SÂN TRUNG TÂM KHÁN ĐÀI A`, `II. SÂN PHỤ KHÁN ĐÀI B`.
     - Thông số kỹ thuật ghi rõ: Mặt cỏ Monofilament 50mm, Dàn đèn 500 Lux, Khán đài gỗ có mái che.
     - Nút xem lịch trực tiếp: `[ Mở Bảng Giờ Đấu ]`.

4. **Locker Room & Refreshments (Dịch vụ sân cỏ)**:
   - Thiết kế như danh mục tiếp tế phòng thay đồ: Nước bù khoáng Revive/Pocari, Áo Bib thi đấu chia đội, Dịch vụ trọng tài và quay video trận đấu.

---

## 2. Trang Đặt Sân & Chọn Khung Giờ (CustomerBookingPage.jsx)

### Ý tưởng chủ đạo:
Trải nghiệm chọn giờ thi đấu trang trọng, minh bạch, giống như đăng ký một trận giao hữu chính thức.

### Chi tiết các phần:
1. **Dải Chọn Ngày Đá (The Fixture Strip)**:
   - Không dùng nút tròn nhạt. Dải ngày thiết kế dạng các ô lịch báo giấy: Thứ Hai, Thứ Ba, Ngày 17 Tháng 11.
   - Ngày đang chọn có nền Xanh Lục Bảo `#073822`, chữ trắng nổi bật.
2. **Ma Trận Giờ Thi Đấu (Match Schedule Matrix)**:
   - Lưới giờ phân chia rõ ràng: Khung giờ chiều (16:00 - 17:30), Giờ vàng (17:30 - 20:30), Giờ muộn (20:30 - 22:00).
   - Mỗi ô slot là một thẻ giấy dán:
     - Giờ bắt đầu - Giờ kết thúc (Font `Chivo Mono` nét mực đen rõ ràng).
     - Giá tiền in đậm kèm ký hiệu `VNĐ`.
     - Trạng thái rõ ràng:
       - **Trống**: Nền trắng ngà viền đen.
       - **Đang chọn**: Nền Xanh Lục Bảo `#073822`, chữ trắng.
       - **Đang có người giữ 5 phút**: Nền Vàng Cúp nhạt `#FEF3C7`, viền vàng đồng `#C28E25`, kèm đồng hồ đếm ngược `4:59...`.
       - **Đã cọc**: Màu xám mờ in chữ *"Đã Có Kèo"*.
3. **Thanh Tóm Tắt Đơn Dạng Phiếu Đăng Ký (Match Order Stub)**:
   - Thiết kế nằm bên phải màn hình (hoặc ghim dưới đáy mobile).
   - Tổng kết sân, giờ, dịch vụ nước uống, số tiền cọc (thường là 30-50% theo quy định).
   - Nút hành động: `[ TIẾN HÀNH GIỮ CHỖ & IN PHIẾU THANH TOÁN QR ]`.

---

## 3. Trang Lịch Sử & Thẻ Vé Của Khách (CustomerHistoryPage.jsx)

### Ý tưởng chủ đạo:
Mỗi trận bóng đã đặt được lưu giữ như một **Kỷ Vật Thi Đấu (Matchday Memorabilia Ticket)**.

### Chi tiết các phần:
1. **Bộ Sưu Tập Vé Vào Sân Điện Tử (Digital Ticket Collection)**:
   - Khách hàng không nhìn vào bảng dữ liệu khô khan. Họ nhìn thấy những **Tấm Vé Trận Đấu Giấy**:
     - Phần đầu: Logo câu lạc bộ dập nổi, Tên sân, Khung giờ, Ngày thi đấu.
     - Phần rãnh xé vé đục lỗ (Perforated cut-out notches) tinh xảo bằng CSS.
     - Phần đuôi vé: Mã QR cỡ lớn in sắc nét để nhân viên quét khi ra sân.
2. **Tab "Trận Đấu Hôm Nay" (Today's Fixture)**:
   - Vé của trận sắp đá hôm nay được dập thêm con dấu màu đỏ: `OFFICIAL FIXTURE - READY FOR KICK-OFF`.
   - Có hướng dẫn vị trí tủ gửi đồ và hướng dẫn nhận bóng tại quầy.

---

## 4. Bảng Điều Khiển Nhân Viên (StaffDashboard.jsx) & POS Quầy

### Ý tưởng chủ đạo:
Phòng thư ký sân vận động (Club Secretary Office) — lịch lãm, kỷ luật, thao tác nhanh như chớp.

### Chi tiết các phần:
1. **Lịch Điều Phối Các Sân (Master Schedule Ledger)**:
   - Trình bày dạng sổ cái điều hành (Ledger Table) cổ điển với các cột giờ từ 06:00 đến 23:00.
   - Các sân 1, sân 2, sân 3 hiển thị trạng thái bằng các nhãn màu mực rõ nét: Đang thi đấu / Sắp vào sân / Trống.
2. **Trạm Check-in QR & Quầy Thu Ngân (Reception Desk)**:
   - Ô quét QR camera (`QrCameraScannerModal.jsx`) được viền khung đen sang trọng, âm thanh xác nhận thanh thoát.
   - Thêm nước ngọt, áo bib vào hóa đơn sân nhanh bằng các nút phím tắt to bản.
   - Nút `[ Gia Hạn Thêm Giờ ]` kiểm tra tức thì lịch trống của slot kế tiếp.

---

## 5. Bảng Quản Trị Trọng Tâm (AdminDashboard.jsx)

### Ý tưởng chủ đạo:
Báo cáo tài chính & vận hành của Ban Lãnh Đạo Câu Lạc Bộ (Board of Directors Report).

### Chi tiết các phần:
1. **Báo Cáo Chỉ Số Trọng Yếu (Club Key Metrics)**:
   - Tổng số trận đã tổ chức, Doanh thu tiền cọc, Doanh thu dịch vụ quầy.
   - Thể hiện bằng font `Newsreader` số to bản, viền khung đen tinh tế.
2. **Quản Lý Bảng Giá & Cấu Hình Sân**:
   - Thiết lập khung giờ cao điểm và giá ngày Lễ/Cuối tuần bằng bảng biểu trang nhã, trực quan.

---

## 6. Trang Ghép Kèo Giao Lưu (MatchmakingPage.jsx)

### Ý tưởng chủ đạo:
Bảng Thông Cáo Thách Đấu (Challenge Notice Board) tại câu lạc bộ.

### Chi tiết các phần:
1. **Thẻ Đội Bóng Thách Đấu (Club Challenge Card)**:
   - Đội bóng phát lời thách đấu với các thông số: Tên đội, Độ tuổi, Trình độ (Bóng đá dưỡng sinh / Vui vẻ / Căng kèo sân 7), Thể thức chia tiền sân.
   - Có con dấu chứng nhận độ uy tín (không bùng kèo).
2. **Bản Đồ Cụm Sân (Matchmaking Map)**:
   - Tông màu bản đồ Leaflet ngả màu giấy cổ điển (Parchment Map Tiles), đánh dấu các sân đang chờ đối thủ.
