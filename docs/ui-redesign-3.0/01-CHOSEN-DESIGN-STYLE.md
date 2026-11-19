# PHONG CÁCH CHÍNH THỨC: SWISS ATHLETIC MINIMALIST
## TRIẾT LÝ THIẾT KẾ LƯỚI THỤY SĨ & TÍNH CHÍNH XÁC THỂ THAO

> **Quyết định phê duyệt cuối cùng**: Áp dụng phong cách **Swiss Athletic Minimalist (Tối Giản Lưới Thụy Sĩ)** cho toàn bộ hệ thống Web & Mobile App của dự án **Sân Bóng Xanh**.

---

## 1. Nguồn Cảm Hứng & Triết Lý Cốt Lõi (The Swiss Legacy)

Phong cách này được truyền cảm hứng từ:
- **Kiến trúc sân vận động Olympic & Hệ thống bảng chỉ dẫn Thụy Sĩ**: Tinh giản tuyệt đối, trật tự, sạch sẽ, không có bất kỳ một chi tiết thừa thãi nào.
- **Sự chuẩn xác của đồng hồ bấm giờ thể thao**: Đồng hồ tính giờ của các giải vô địch thế giới do các hãng Thụy Sĩ chế tác (TAG Heuer, Tissot, Omega) — chuẩn xác đến từng mili-giây.
- **Sản phẩm công nghệ thế hệ mới**: Lấy cảm hứng từ giao diện công năng đẳng cấp như *Linear.app*, *Vercel*, *Raycast* nhưng mang đậm chất thể thao sân cỏ.

---

## 2. Bốn Đặc Điểm "Đặc Trị Vibe AI"

### 📐 1. Hệ Thống Lưới Liền Kề Tự Nhiên (1px Grid Lines)
- Thay vì mỗi thẻ là một hình hộp tròn lอย bồng bềnh với bóng đổ mờ ảo, phong cách Thụy Sĩ xếp các ô khung giờ liền kề nhau, ngăn cách bởi đường viền `1px solid #E5E7EB` (hoặc `#D1D5DB`).
- Mọi thông tin nằm ngay ngắn trên một trục tọa độ thẳng hàng (Alignment), tạo cảm giác kiến trúc vững chãi và chuyên nghiệp.

### ⚪ 2. Nền Sạch & Tương Phản Tuyệt Đối (Clean White & High Contrast)
- **Nền chính**: Trắng tinh (`Canvas White #FFFFFF`) kết hợp xám băng nhẹ (`#F8F9FA`).
- **Màu chữ**: Đen than chì sâu thẳm (`Pitch Black #0F172A`).
- **Màu nhấn thể thao duy nhất**: **Xanh Sân Cỏ Chuẩn Quốc Tế (`Swiss Pitch Emerald #059669`)** — dùng cho slot đang khả dụng, nút xác nhận đặt sân và trạng thái online.

### ⏱️ 3. Typography Dạng Bảng Số (Tabular Mono Numbers)
- Thời gian đá bóng (`17:30 - 19:00`), số tiền (`450.000đ`), đồng hồ đếm ngược giữ slot (`4:59...`) sử dụng font **`JetBrains Mono`** hoặc **`Chivo Mono`**.
- Chiều rộng của các chữ số bằng nhau tuyệt đối, giúp giao diện không bị giật hay nhảy khung khi đồng hồ đếm lùi thời gian thực qua WebSocket.

### ⚡ 4. Tốc Độ Đặt Sân Tức Thì (Sub-second Interaction)
- Không có popup che khuất màn hình lộn xộn.
- Bấm vào slot là giỏ hàng tự cập nhật bên cạnh.
- Quét mã QR thanh toán hoặc bấm giữ slot trong 1 chạm.
