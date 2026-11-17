# BẢN ĐỒ CẢI TỔ TOÀN DIỆN GIAO DIỆN (UI/UX REDESIGN MAP)
## HỆ THỐNG ĐẶT SÂN BÓNG ĐÁ - PHONG CÁCH: EDITORIAL FOOTBALL CLUB

> **Dự án**: Sân Bóng Xanh (Football Field Booking System)  
> **Phong cách chính thức được chọn**: **Phong cách 2 - "Editorial Football Club" (Tạp Chí Thể Thao & Câu Lạc Bộ Cổ Điển)**  
> **Trạng thái**: Đã phê duyệt định hướng & Khóa Design System chuẩn bị triển khai.

---

## 1. Tuyên Ngôn Thiết Kế (Design Manifesto)

Sau khi cân nhắc 4 phong cách, dự án chính thức chọn **Editorial Football Club** làm ngôn ngữ thị giác cốt lõi:
- **Tôn vinh văn hóa bóng đá thuần khiết**: Lấy cảm hứng từ các tạp chí bóng đá danh giá (MUNDIAL, France Football, These Football Times) và lịch sử các câu lạc bộ bóng đá truyền thống.
- **Xóa bỏ hoàn toàn "Vibe AI"**: Thay vì nền tối với đèn neon giả lập hay các khối hộp bóng mờ trôi nổi lặp đi lặp lại của AI, phong cách này sử dụng **chất liệu giấy báo ngả kem ấm áp (Warm Parchment/Cream Paper)**, **mực đen in báo (Carbon Ink)**, **màu xanh lục bảo quý phái (British Racing Green)** và **đường kẻ khung in ấn (Editorial Rules & Hairlines)**.
- **Trải nghiệm đậm chất con người (Crafted & Authentic)**: Mỗi đơn đặt sân là một **Tấm Vé Thi Đấu Cổ Điển (Classic Matchday Paper Ticket)** có rãnh xé răng cưa, số seri độc bản, và mã QR trang nhã.

---

## 2. So Sánh Bước Chuyển Đổi

| Thành phần | Giao diện cũ (AI Generic Vibe) | Giao diện mới (Editorial Football Club) |
| :--- | :--- | :--- |
| **Nền trang** | Nền xám trơn nhạt nhòa (`#f8fafc`). | Màu giấy báo ngả kem tự nhiên (`#F6F4EE` & `#F8F6F0`). |
| **Màu thương hiệu** | Xanh ngọc bích lặp lại (`#10b981`). | **Xanh Lục Bảo Câu Lạc Bộ (`#073822`)** kết hợp **Vàng Đồng Cúp Vô Địch (`#C28E25`)**. |
| **Khối & Đường viền** | Bo góc tròn lỏng lẻo (`16px - 24px`), đổ bóng nhòe (`box-shadow`). | Viền kẻ mực đen sắc cạnh (`1px solid #141716`), đường kẻ đôi ấn bản (`3px double #141716`), bóng khối cứng góc (`4px 4px 0px`). |
| **Typography** | Duy nhất font Inter/Roboto mỏng, thiếu điểm nhấn. | Tiêu đề: **Serif Tân Cổ Điển (`Newsreader`)** sang trọng; Giờ & Giá: **Mono Kỹ Thuật Số (`Chivo Mono`)**; Thân bài: **Sans Hiện Đại (`Plus Jakarta Sans`)**. |
| **Thẻ đặt sân** | Hộp trắng phẳng thông thường. | **Phiếu Ra Sân Cổ Điển (Matchday Ticket Stub)** có cuống vé răng cưa và dấu mộc câu lạc bộ. |

---

## 3. Cấu Trúc Toàn Bộ Bộ Hồ Sơ Thiết Kế (Đã Đồng Bộ)

Toàn bộ hệ thống tài liệu trong thư mục này đã được đồng bộ hoàn toàn theo phong cách Editorial Football Club:

- 📄 [00-EXECUTIVE-SUMMARY.md](./00-EXECUTIVE-SUMMARY.md): Định hướng, tầm nhìn và tuyên ngôn phong cách (Tài liệu này).
- 📄 [01-CHOSEN-DESIGN-STYLE.md](./01-CHOSEN-DESIGN-STYLE.md): Chi tiết văn hóa thị giác của phong cách Editorial Football Club.
- 📄 [02-DESIGN-SYSTEM-TOKENS.md](./02-DESIGN-SYSTEM-TOKENS.md): Bảng mã màu HEX, Bộ ba Typography, Borders, và 3 Component thể thao cổ điển.
- 📄 [03-PAGE-BY-PAGE-BLUEPRINT.md](./03-PAGE-BY-PAGE-BLUEPRINT.md): Bản vẽ chi tiết từng màn hình (Trang chủ, Đặt sân, Vé trận đấu, Bảng điều khiển nhân viên & Admin).
- 📄 [04-IMPLEMENTATION-ROADMAP.md](./04-IMPLEMENTATION-ROADMAP.md): Kế hoạch chuyển đổi từng bước trong mã nguồn Frontend (React + Vite).
- 🌐 [styles-preview.html](./styles-preview.html): File HTML xem trước trực quan (Đã đặt tab Editorial làm mặc định).
