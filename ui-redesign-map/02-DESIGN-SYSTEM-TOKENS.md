# QUY CHUẨN DESIGN SYSTEM & DESIGN TOKENS
## SWISS ATHLETIC MINIMALIST DESIGN SYSTEM (SAM-DS)

> Hệ thống Design Tokens chuẩn hóa cho giao diện mới của dự án **Sân Bóng Xanh**.  
> Phong cách: **Swiss Athletic Minimalist (Tối Giản Lưới Thụy Sĩ)**.

---

## 1. Bảng Màu Hệ Thống (Swiss Palette Tokens)

### ⚪ Bảng Màu Cốt Lõi (Core Athletic Minimalist)

| Token Name | Hex Code | Tên màu | Mục đích sử dụng |
| :--- | :--- | :--- | :--- |
| `--color-swiss-canvas` | `#FFFFFF` | Canvas White | Nền chính toàn trang, nền thẻ sân |
| `--color-swiss-surface`| `#F8F9FA` | Ice Surface | Nền header phụ, thanh chọn ngày, input |
| `--color-swiss-subtle` | `#F1F5F9` | Slate Tint | Nền hover, ô slot đã kín sân |
| `--color-swiss-black`  | `#0F172A` | Pitch Black | **Màu Đen Chủ Đạo**: Chữ tiêu đề, nút hành động chính, viền active |
| `--color-swiss-muted`  | `#64748B` | Slate Muted | Màu chữ chú thích, ngày trong tuần, icon phụ |
| `--color-swiss-emerald`| `#059669` | Pitch Emerald | **Màu Điểm Nhấn Sân Cỏ**: Trạng thái còn slot, giá tiền, badge khả dụng |
| `--color-swiss-emerald-bg`| `#ECFDF5` | Emerald Light | Nền badge khả dụng, highlight nhẹ |
| `--color-swiss-amber`  | `#D97706` | Warning Amber | Khung giờ có người đang giữ chỗ 5 phút, cảnh báo |
| `--color-swiss-amber-bg`| `#FFFBEB` | Amber Light | Nền slot đang giữ chỗ 5 phút |
| `--color-swiss-red`    | `#DC2626` | Error Red | Kín sân, hủy lịch, hết hạn giữ chỗ |
| `--color-swiss-border` | `#E2E8F0` | Grid Border | **Đường lưới chuẩn Thụy Sĩ 1px** chia ô slot và khung |
| `--color-swiss-border-strong` | `#CBD5E1` | Strong Border | Viền chia section, viền ô active |

---

## 2. Hệ Thống Typography (Swiss Font Hierarchy)

Bộ 2 font tối ưu cho sự sắc sảo, tốc độ đọc và tính kỹ thuật số:

```html
<!-- Nhúng vào frontend/index.html -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
```

### Các biến Font trong CSS:
```css
:root {
  /* Font Tiêu đề & Nội dung: Hình học chuẩn mực, nét đanh thép */
  --font-sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;

  /* Font Giờ đá, Giá tiền, Countdown, Bảng số đo: Chuẩn tabular mono */
  --font-mono: 'JetBrains Mono', 'Chivo Mono', monospace;
}
```

### Phân cấp ứng dụng:
- **Hero Title**: `font-sans`, cỡ `36px - 48px`, `font-weight: 800`, `letter-spacing: -1px`, màu `--color-swiss-black`.
- **Section Heading**: `font-sans`, cỡ `20px - 24px`, `font-weight: 700`, `letter-spacing: -0.5px`.
- **Slot Time & Price**: `font-mono`, cỡ `13px - 15px`, `font-weight: 700`, cố định chiều rộng chữ số.
- **Body & Form**: `font-sans`, cỡ `14px`, dòng cao `1.5`, chữ rõ ràng.

---

## 3. Hệ Thống Lưới & Viền (Grid Rules & Borders)

**TRIẾT LÝ: BỎ BÓNG MỜ — DÙNG ĐƯỜNG KẺ TINH XẢO**:

```css
:root {
  /* Đường lưới phân cách chuẩn Thụy Sĩ */
  --border-swiss: 1px solid var(--color-swiss-border);
  --border-swiss-dark: 1px solid var(--color-swiss-black);
  
  /* Bo góc tối giản (Functional Radius) */
  --radius-xs: 2px;
  --radius-sm: 4px;
  --radius-md: 6px;

  /* Không dùng shadow mờ, chỉ dùng subtle border hoặc flat offset siêu nhẹ */
  --shadow-none: none;
  --shadow-subtle: 0 1px 2px rgba(15, 23, 42, 0.05);
}
```

---

## 4. Ba Thành Phần UI Cốt Lõi (Core Swiss Components)

### ⏱️ Component 1: Ma Trận Slot Giờ Thụy Sĩ (The Swiss Time Matrix)
```text
┌─────────────────────────────────────────────────────────────┐
│ CỤM SÂN 1 (SÂN 7 VIP)                 ● 03 KHUNG GIỜ KHẢ DỤNG│
├──────────────┬──────────────┬──────────────┬────────────────┤
│ 16:00 - 17:30│ 17:30 - 19:00│ 19:00 - 20:30│ 20:30 - 22:00  │
│ [ KÍN SÂN ]  │ 450.000đ     │ GIỮ CHỖ 4:59 │ 400.000đ       │
│ (Đã cọc)     │ [ĐANG CHỌN]  │ (Khóa 5 phút)│ (Khả dụng)     │
└──────────────┴──────────────┴──────────────┴────────────────┘
```
- Sử dụng cơ chế lưới `display: grid; gap: 1px; background: #E2E8F0;`: Từng ô slot tự động cách nhau đúng 1 đường kẻ hairline 1px mà không bị trùng viền (double border).
- Khi chọn: Ô chuyển sang nền màu đen tuyền (`#0F172A`), chữ trắng tinh khôi, giá tiền màu xanh emerald (`#A7F3D0`).

### 🎫 Component 2: Thẻ Vào Sân Kỹ Thuật Số (Precision Digital Pass)
- Thiết kế hình học phẳng, gọn gàng, chia 2 phần: Thông tin trận đấu bên trái/trên và Khung mã QR bên phải/dưới.
- Không rườm rà hình vẽ hay icon trang trí thừa, mã QR in to rõ nét để camera lễ tân quét nhanh nhất.

### 📅 Component 3: Dải Thẻ Ngày Thụy Sĩ (Swiss Date Strip)
- Các tab ngày xếp ngang phẳng phiu, chia đường kẻ 1px.
- Ngày được chọn: Có thanh chỉ báo xanh sân cỏ (`3px solid #059669`) ở cạnh trên hoặc nền màu đen tuyền.
