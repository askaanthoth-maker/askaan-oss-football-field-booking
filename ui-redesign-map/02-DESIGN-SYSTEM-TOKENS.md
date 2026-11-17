# QUY CHUẨN DESIGN SYSTEM & DESIGN TOKENS
## EDITORIAL FOOTBALL CLUB DESIGN SYSTEM (EFC-DS)

> Hệ thống Design Tokens chuẩn hóa cho giao diện mới của dự án **Sân Bóng Xanh**.  
> Phong cách: **Editorial Football Club** (Tạp Chí Thể Thao & Câu Lạc Bộ Cổ Điển).

---

## 1. Bảng Màu Hệ Thống (Color Palette Tokens)

### 🌿 Bảng Màu Cốt Lõi (Core Heritage Palette)

| Token Name | Hex Code | Tên màu | Mục đích sử dụng |
| :--- | :--- | :--- | :--- |
| `--color-paper-base` | `#F6F4EE` | Warm Parchment | Nền trang tổng thể (Màu giấy báo ngả kem tự nhiên) |
| `--color-paper-card` | `#FFFFFF` | Pure Paper | Nền của các thẻ (Card), Modal, Hộp nội dung |
| `--color-paper-subtle` | `#FAFAF7` | Soft Cream | Nền của các ô slot giờ, nền bảng phụ |
| `--color-ink-primary` | `#141716` | Carbon Ink | Màu chữ chính, đường kẻ viền khung, nút hành động |
| `--color-ink-muted` | `#636664` | Muted Ink | Màu chữ phụ, mô tả, chú thích kích thước sân |
| `--color-racing-green`| `#073822` | British Racing Green | **Màu Thương Hiệu Chủ Đạo**: Header, Nút Đặt sân, Slot được chọn |
| `--color-green-light` | `#E8F2EC` | Turf Tint | Nền của badge thành công, trạng thái xác nhận |
| `--color-trophy-gold` | `#C28E25` | Trophy Gold | **Màu Điểm Nhấn (Accent)**: Giờ vàng, Huy hiệu VIP, Viền nổi bật |
| `--color-gold-light`  | `#FEF3C7` | Warm Gold Tint | Nền của slot đang có người giữ chỗ 5 phút |
| `--color-crimson-red` | `#9E1B32` | Vintage Crimson | Trạng thái: Hết sân, Thẻ phạt, Cảnh báo hủy sân |

---

## 2. Hệ Thống Typography (Font Chữ & Phân Cấp)

Dự án sử dụng bộ 3 font chữ phối hợp hoàn hảo giữa **Chất Cổ Điển - Tính Dễ Đọc - Số Hóa Thể Thao**:

```html
<!-- Nhúng vào frontend/index.html -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,600;0,6..72,700;1,6..72,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Chivo+Mono:wght@500;700&display=swap" rel="stylesheet">
```

### Các biến Font trong CSS:
```css
:root {
  /* Font Tiêu đề Tạp chí (Serif có chân sang trọng) */
  --font-editorial: 'Newsreader', Georgia, serif;

  /* Font Nội dung, Thao tác, Form (Sans sạch sẽ, hiện đại) */
  --font-body: 'Plus Jakarta Sans', -apple-system, sans-serif;

  /* Font Giờ đá, Giá tiền, Mã phiếu vé (Mono máy đánh chữ) */
  --font-mono: 'Chivo Mono', 'JetBrains Mono', monospace;
}
```

### Phân cấp ứng dụng:
- **Tên thương hiệu & Masthead**: `font-editorial`, cỡ `34px - 44px`, in hoa, `letter-spacing: -0.5px`, màu `--color-racing-green`.
- **Tiêu đề trang (Headlines)**: `font-editorial`, cỡ `28px - 36px`, dòng cao `1.15`, nét chữ cổ điển.
- **Tên sân & Khối chức năng**: `font-editorial`, cỡ `20px - 24px`, in đậm (`font-weight: 700`).
- **Khung giờ & Tiền thuê**: `font-mono`, cỡ `13px - 16px`, in đậm (`font-weight: 700`), cố định khoảng cách chữ số không bị nhảy khung.
- **Văn bản thông thường (Body)**: `font-body`, cỡ `14px - 15px`, dòng cao `1.6`, dễ đọc.

---

## 3. Hệ Thống Viền, Khối & Đổ Bóng (Borders & Shadows)

Không sử dụng các bóng mờ vô hình, toàn bộ cấu trúc dựa trên **Kỹ thuật in ấn & đóng khung giấy**:

```css
:root {
  /* Viền nét đơn chuẩn báo giấy */
  --border-rule: 1px solid var(--color-ink-primary);
  
  /* Viền mờ cho các đường chia phụ */
  --border-rule-subtle: 1px solid rgba(20, 23, 22, 0.15);
  
  /* Viền kẻ đôi kinh điển ở các đầu mục tạp chí */
  --border-double: 3px double var(--color-ink-primary);
  
  /* Bo góc cổ điển: Gần như vuông vức */
  --radius-xs: 2px;
  --radius-sm: 4px;
  --radius-md: 6px;

  /* Bóng cơ học (Offset Shadow) sắc nét */
  --shadow-flat: 4px 4px 0px rgba(20, 23, 22, 0.08);
  --shadow-card: 6px 6px 0px rgba(20, 23, 22, 0.12);
  --shadow-ticket: 8px 8px 0px var(--color-ink-primary);
}
```

---

## 4. Ba Thành Phần UI Bóng Đá Cổ Điển (Key Components)

### 🎫 Component 1: Phiếu Ra Sân Cổ Điển (The Classic Matchday Paper Ticket)
```text
┌──────────────────────────────────────────────────────────┐
│ SÂN BÓNG XANH FOOTBALL CLUB • OFFICIAL MATCH TICKET      │
│ NO. 2026-SBX-0822                          ISSUE: 16/11  │
│ ──────────────────────────────────────────────────────── │
│ ĐỊA ĐIỂM: SÂN TRUNG TÂM KHÁN ĐÀI A (SÂN 7 VIP)           │
│ THỜI GIAN: 17:30 - 19:00 • THỨ BA, 17 THÁNG 11           │
│ TIỀN CỌC: 150.000 VNĐ                                    │
│ - - - - - - - - - - - - - - - - - - - - - - - - - - - - -│ (Rãnh xé vé đục lỗ)
│ [ MÃ QR CHECK-IN ]   [ DẤU MỘC TRÒN ]                    │
│ XUẤT TRÌNH TẠI QUẦY THỦ TỪ TRƯỚC GIỜ BÓNG LĂN 15 PHÚT     │
└──────────────────────────────────────────────────────────┘
```
- Sử dụng viền đôi trên đầu, đường đục lỗ răng cưa bán nguyệt 2 bên mép (`perforated notches`).
- Con dấu tròn câu lạc bộ mờ phong cách vintage (`Club Seal Stamp`).

### 🏟️ Component 2: Bảng Danh Sách Sân Ấn Bản (Gazette Pitch Sheet)
- Bố cục kẻ bảng như trang phóng sự thể thao.
- Mỗi sân bóng đi kèm ký hiệu số La Mã: `I. Sân Khán Đài A (Mặt Cỏ FIFA)`, `II. Sân Khán Đài B`.
- Có thông tin chất lượng mặt cỏ, hệ thống đèn và kích thước theo mét chuẩn quốc tế.

### ⏱️ Component 3: Ma Trận Slot Giờ In Mực (Ink Time Slot)
- Ô slot giờ màu kem nhạt viền đen mực.
- Khi chọn: Chuyển sang màu **Xanh Lục Bảo (`#073822`)**, chữ trắng tinh tương phản cao.
- Khi đang có người giữ 5 phút: Viền màu Vàng Cúp (`#C28E25`), nhấp nháy êm dịu, có đồng hồ đếm ngược.
