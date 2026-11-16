# QUY CHUẨN DESIGN SYSTEM & DESIGN TOKENS
## FOOTBALL FIELD DESIGN SYSTEM (FF-DS)

> Tài liệu chuẩn hóa các thông số kỹ thuật (Tokens) cho hệ thống UI mới. Áp dụng nhất quán trên toàn bộ Web & Mobile, thay thế hoàn toàn inline styles rải rác.

---

## 1. Bảng Màu Hệ Thống (Color Palette Tokens)

### 🌿 Bảng màu Chính (Dựa trên Phong cách Tactical Stadium kết hợp Ánh Đèn Sân Vận Động)

| Tên Token | Mã HEX | Vai trò & Ứng dụng |
| :--- | :--- | :--- |
| `--color-pitch-950` | `#080E0B` | Nền chính toàn trang (Màu đêm sân cỏ sâu thẳm) |
| `--color-pitch-900` | `#0E1712` | Nền thẻ (Card), Modal, Thanh điều hướng (Navbar) |
| `--color-pitch-800` | `#16231C` | Nền thẻ cấp 2 (Slot box, Input background, Hover state) |
| `--color-pitch-border` | `rgba(255, 255, 255, 0.1)` | Viền chia khối 1px (Hairline border chống nhòe) |
| `--color-chalk-white` | `#F4F7F5` | Chữ chính (Vạch vôi sân cỏ - sáng rõ, không chói) |
| `--color-chalk-muted` | `#8E9E95` | Chữ phụ, chú thích, nhãn mô tả |
| `--color-volt-lime` | `#CCFF00` | **Accent chính**: Nút hành động chính (CTA), slot đang chọn, chỉ số nổi bật |
| `--color-turf-emerald` | `#10B981` | Trạng thái: Đã xác nhận / Hoàn tất / Khả dụng |
| `--color-match-gold` | `#F59E0B` | Trạng thái: Đang giữ slot (Hold 5 phút) / Chờ duyệt |
| `--color-red-card` | `#EF4444` | Trạng thái: Đã kín sân / Lỗi / Hủy lịch |

---

## 2. Hệ Thống Typography (Font chữ & Phân cấp)

Tránh việc dùng 1 font duy nhất cho mọi thành phần. Sự kết hợp giữa **Display Condensed** (thể thao) và **Tabular Numbers** (giờ giấc kỹ thuật số) sẽ tạo nên sự khác biệt hoàn toàn:

```css
/* Import Google Fonts */
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap');

:root {
  /* Tiêu đề & Điểm nhấn thể thao */
  --font-display: 'Barlow Condensed', sans-serif;
  
  /* Văn bản, Form, Nút bấm */
  --font-body: 'Plus Jakarta Sans', -apple-system, sans-serif;
  
  /* Khung giờ, Giá tiền, Mã vé, Bảng tỉ số */
  --font-mono: 'JetBrains Mono', monospace;
}
```

### Phân cấp Typography
- **Hero Title**: `font-display`, `text-transform: uppercase`, cỡ 48px - 64px, `letter-spacing: -0.02em`.
- **Card Heading**: `font-display`, cỡ 22px - 28px, chữ hoa dứt khoát.
- **Time Slot & Price**: `font-mono`, cỡ 14px - 18px, độ dày 700 (Hiển thị cố định chiều rộng chữ số, không bị nhảy layout khi số thay đổi).
- **Body & Label**: `font-body`, cỡ 14px, dòng cao 1.5, chữ rõ ràng dễ đọc.

---

## 3. Hệ Thống Khối & Độ Sâu (Elevation & Borders)

**NÓI KHÔNG VỚI**: `box-shadow` mờ ảo loang lổ (`0 20px 40px rgba(0,0,0,0.1)`).  
**THAY THẾ BẰNG**: Cấu trúc khối sắc sảo, chắc chắn như khán đài và khung thành:

- **Border Radius**:
  - `radius-sm`: `4px` (Dùng cho Badge trạng thái, slot giờ, thẻ tag)
  - `radius-md`: `8px` (Dùng cho Button, Input, Modal nhỏ)
  - `radius-lg`: `12px` (Dùng cho Thẻ sân bóng, Panel quản lý)
  - Không sử dụng radius quá 14px hoặc pill 999px vô tội vạ.
- **Borders**:
  - Hairline: `1px solid var(--color-pitch-border)`
  - Active/Selected: `1px solid var(--color-volt-lime)`
  - Warning/Hold: `1px dashed var(--color-match-gold)`

---

## 4. Ba Thành Phần UI Đặc Thù (Football Core Components)

### 🎫 Component 1: Thẻ Vé Trận Đấu (The Matchday Ticket)
Thay vì popup xác nhận thông thường, đơn đặt sân sau khi thanh toán/giữ chỗ sẽ hiển thị dưới dạng **Vé bóng đá điện tử**:
- Có phần cuống vé (Stub) đục lỗ 2 bên hình bán nguyệt (`cut-out notches`).
- Mã QR check-in to bản ở góc phải, quét là nhận diện ngay tại quầy lễ tân.
- Mã đặt sân (Booking Ref) in to bằng font Mono.
- Thông tin: Tên sân, Sân số, Ngày thi đấu, Giờ bóng lăn.

### 🏟️ Component 2: Sa Bàn Sân Bóng 2D (Interactive Tactical Pitch)
Thay vì dropdown chọn sân số 1, số 2:
- Vẽ sơ đồ cụm sân dạng mini-pitch nhìn từ trên xuống (Aerial view).
- Có vạch vôi, chấm phạt đền, vòng tròn giữa sân.
- Nhấp trực tiếp vào từng ô sân (Sân A, Sân B, Sân C) trên sa bàn để mở lịch đá tương ứng.

### ⏱️ Component 3: Ma Trận Giờ Đá (Live Slot Time Grid)
- Hiển thị theo thanh trượt thời gian liên tục từ `06:00` đến `23:00`.
- Màu sắc trực quan theo chuẩn bảng điện tử:
  - **Màu tối xám**: Slot đã có người đá.
  - **Màu vàng nhấp nháy**: Slot đang có người khác giữ chỗ (Countdown 5:00... 4:59...).
  - **Màu viền xanh vạch vôi**: Slot trống, sẵn sàng đặt.
  - **Màu Volt dạ quang**: Slot người dùng đang chọn trong giỏ.
