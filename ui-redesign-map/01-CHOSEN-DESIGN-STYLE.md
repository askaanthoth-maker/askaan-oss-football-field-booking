# PHONG CÁCH CHÍNH THỨC: EDITORIAL FOOTBALL CLUB
## CHI TIẾT NGÔN NGỮ THỊ GIÁC & CẢM HỨNG BÓNG ĐÁ CỔ ĐIỂN

> **Quyết định phê duyệt**: Dự án áp dụng toàn diện phong cách **Editorial Football Club** (Tạp Chí Thể Thao & Câu Lạc Bộ Cổ Điển) trên tất cả các nền tảng Web & Mobile.

---

## 1. Nguồn Cảm Hứng (The Heritage & Narrative)

Phong cách này mang lại linh hồn của một câu lạc bộ bóng đá thực thụ:
- **Tạp chí bóng đá nghệ thuật**: Những ấn phẩm in ấn hàng đầu như *MUNDIAL Magazine*, *France Football*, *These Football Times* – nơi bóng đá được kể qua lăng kính của nghệ thuật, đam mê và sự tôn trọng đối thủ.
- **Văn hóa câu lạc bộ truyền thống**: Phòng truyền thống bằng gỗ sồi, cúp vô địch bằng đồng mạ vàng, những tấm vé vào sân bằng giấy dày có mép răng cưa thời thập niên 80-90.
- **Khác biệt tuyệt đối với AI**: AI luôn tự động sinh ra giao diện "nhựa", phẳng lì, nền xám nhạt bóng bẩy. Editorial Football Club đi ngược lại: **giàu chất liệu (rich textures), đường nét in ấn sắc sảo, độ tương phản cao, nhã nhặn nhưng đầy nội lực**.

---

## 2. Hệ Thống 4 Trụ Cột Thị Giác

### 📜 1. Chất Liệu Giấy In Báo (Parchment & Paper Canvas)
- **Nền chính**: Sử dụng màu kem giấy tự nhiên (`Warm Paper #F6F4EE`), mang lại cảm giác dễ chịu cho mắt, không bị chói như màu trắng tinh `#ffffff` và không lạnh lùng như các giao diện công nghệ xám `#f8fafc`.
- **Thẻ nội dung**: Màu trắng ngà (`#FFFFFF` hoặc `#FAFAF7`) với đường viền mực đen kẻ nét thanh (`1px solid #141716`).

### 🌲 2. Sắc Màu Xanh Lục Bảo & Vàng Đồng Cúp Vô Địch
- **British Racing Green (`#073822`)**: Tượng trưng cho mặt cỏ sân bóng tự nhiên được cắt tỉa hoàn hảo, sự uy nghiêm và bề thế của một câu lạc bộ đẳng cấp.
- **Trophy Gold (`#C28E25` / `#D4A346`)**: Màu của những chiếc cúp, đường chỉ thêu trên áo đấu, tạo điểm nhấn cao cấp cho các giải đấu và slot giờ vàng.
- **Mực Đen In Báo (`Carbon Ink #141716`)**: Dùng cho chữ, đường kẻ khung và các nút bấm chính.

### ✍️ 3. Nghệ Thuật Typography Tạp Chí (Editorial Typography)
- **Headline & Masthead**: Font Serif **`Newsreader`** (hoặc `Playfair Display`) với những đường cong có chân quý phái, tạo dấu ấn thị giác mạnh mẽ ngay từ trang bìa.
- **Nội dung & Form**: Font Sans **`Plus Jakarta Sans`** sạch sẽ, tinh tế, dễ đọc mọi kích thước.
- **Giờ thi đấu, Mã số vé, Bảng tỉ số**: Font Mono **`Chivo Mono`** hoặc **`JetBrains Mono`** mô phỏng chữ đánh máy của các thư ký sân vận động ngày xưa.

### 🎫 4. Chi Tiết "Vé Trận Đấu Giấy" (Classic Matchday Paper Ticket)
- Đơn đặt sân không còn là một cái bảng tẻ nhạt. Nó là **Một Chiếc Vé Giấy**:
  - Tiêu đề: *OFFICIAL MATCH TICKET — ISSUE NO. #SBX-2026*.
  - Đường kẻ rãnh xé vé đục lỗ hình bán nguyệt 2 bên (`Notched cut-outs & dashed perforation`).
  - Dấu mộc tròn chứng thực của sân bóng (`Club Seal stamp`).
  - Mã QR thanh toán & check-in được đóng khung trang trọng ở cuống vé.

---

## 3. Kiến Trúc Khối & Đổ Bóng (Layout & Shadows)

- **Đường kẻ đôi ấn phẩm (Double Borders)**: Thường dùng ở tiêu đề báo hoặc ngăn cách các phần quan trọng (`border-bottom: 3px double #141716`).
- **Đổ bóng cơ học (Hard Offset Shadows)**: Thay vì bóng mờ gradient, sử dụng bóng cứng sắc nét:
  ```css
  /* Thẻ nội dung chính */
  box-shadow: 4px 4px 0px rgba(20, 23, 22, 0.12);

  /* Thẻ vé và nút quan trọng */
  box-shadow: 6px 6px 0px #141716;
  ```
- **Bo góc (Border Radius)**: Tối giản tối đa (`2px - 4px`), giữ các đường nét góc cạnh đĩnh đạc như một trang sách.
