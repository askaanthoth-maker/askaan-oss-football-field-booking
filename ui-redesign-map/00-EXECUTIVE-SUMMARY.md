# BẢN ĐỒ CẢI TỔ TOÀN DIỆN GIAO DIỆN (UI/UX REDESIGN MAP)
## HỆ THỐNG ĐẶT SÂN BÓNG ĐÁ - THOÁT KHỎI "VIBE AI"

> **Dự án**: Sân Bóng Xanh (Football Field Booking System)  
> **Mục tiêu**: Xóa bỏ hoàn toàn diện mạo generic do AI sinh ra; định hình phong cách thị giác đậm chất thể thao, chân thực, đẳng cấp và tối ưu trải nghiệm thực chiến cho cầu thủ & ban quản lý sân.

---

## 1. Bối cảnh & Vấn đề giao diện hiện tại: Vì sao trông bị "AI-hóa"?

Giao diện hiện tại của dự án (và phần lớn các ứng dụng do AI tạo tự động) đang mắc phải những "triệu chứng" nhận diện sau:

| Yếu tố | Thực trạng hiện tại (AI Vibe) | Vấn đề tâm lý & người dùng |
| :--- | :--- | :--- |
| **Bảng màu** | Nền Slate (`#f8fafc`), xanh ngọc lặp lại (`#10b981`), các mảng xám trung tính nhạt nhòa. | Cảm giác giống template SaaS quản lý kho hoặc CRM bán hàng, không hề có không khí thể thao hay sân cỏ. |
| **Hình khối** | Bo góc tròn lẳn vô tội vạ (`16px` - `24px` - `999px pill`). | Mất đi tính dứt khoát, mạnh mẽ, góc cạnh đặc trưng của tinh thần thể thao. |
| **Độ sâu (Elevation)** | Lạm dụng Drop-shadow mờ ảo (`0 10px 25px rgba(0,0,0,0.1)`). | Các thẻ (card) trôi nổi vô định trên màn hình, thiếu cấu trúc grid vững chãi. |
| **Typography** | Dùng font hệ thống / Inter mỏng, thiếu độ tương phản độ dày, cỡ chữ đều đều. | Khó lướt nhanh giờ trống, không có các con số đậm nét như bảng tỉ số (scoreboard). |
| **Icon & Chi tiết** | Rải rác emoji (⚽, ⚡, 🏆, 🔥) thay cho layout được thiết kế có chủ đích. | Khiến giao diện trông tạm bợ, thiếu tính chuyên nghiệp của một sản phẩm thương mại cao cấp. |
| **Trải nghiệm đặt sân** | Dạng danh sách lồng ghép form truyền thống. | Chưa trực quan hóa sơ đồ sân bóng, thiếu cảm giác "chọn chỗ, giữ slot, nhận vé trận đấu". |

---

## 2. Triết lý Thiết kế Mới: "Authentic Athletic Craft" (Chất Thể Thao Đích Thực)

1. **Physicality (Cảm giác vật lý & Chân thực)**:
   - Thẻ đặt sân được mô phỏng như **Vé Xem Trận Đấu (Match Ticket)** có mã QR, rãnh xé vé, thông tin vạch sân.
   - Sơ đồ sân bóng được minh họa như **Sa bàn chiến thuật 2D (Tactical Pitch Board)** rõ đường biên, khu 16m50, chấm phạt đền.
2. **High-Contrast Hierarchy (Tương phản cao & Rõ ràng)**:
   - Giờ đá và giá tiền sử dụng Typography dạng số điện tử/kỹ thuật số (Tabular/Mono numbers), dễ nhìn ngay cả khi đang dùng điện thoại ngoài sân bóng dưới trời nắng.
3. **Structured Grid (Cấu trúc lưới vững chãi)**:
   - Thay thế các shadow trôi nổi bằng hệ thống đường kẻ hairline (`1px border`) sắc sảo, phân tách các khu vực mạch lạc, rõ ràng.
4. **Sports Rhythm (Nhịp điệu thể thao)**:
   - Các badge trạng thái (Trống / Đang giữ / Đã cọc / Đang đá) mang ngôn ngữ của bảng điện tử sân vận động (Stadium Scoreboard).

---

## 3. Cấu trúc Tài liệu trong Thư mục `ui-redesign-map/`

Thư mục này được chia thành các phần tài liệu chi tiết, sẵn sàng cho việc triển khai code:

- 📄 [00-EXECUTIVE-SUMMARY.md](./00-EXECUTIVE-SUMMARY.md): Tầm nhìn, định hướng và nguyên tắc cốt lõi (Tài liệu này).
- 📄 [01-DESIGN-STYLES-SHOWCASE.md](./01-DESIGN-STYLES-SHOWCASE.md): Phân tích chi tiết 4 phong cách thiết kế độc đáo "chống AI hóa" để lựa chọn.
- 📄 [02-DESIGN-SYSTEM-TOKENS.md](./02-DESIGN-SYSTEM-TOKENS.md): Bảng mã màu, quy chuẩn Typography, Iconography, và các UI Component đặc thù ngành bóng đá.
- 📄 [03-PAGE-BY-PAGE-BLUEPRINT.md](./03-PAGE-BY-PAGE-BLUEPRINT.md): Bản thiết kế chi tiết từng màn hình (Trang chủ, Đặt sân, Lịch sử khách hàng, Staff POS, Admin Dashboard, Ghép kèo).
- 📄 [04-IMPLEMENTATION-ROADMAP.md](./04-IMPLEMENTATION-ROADMAP.md): Kế hoạch chuyển đổi từng bước trong mã nguồn Frontend (React + Vite), không gây ảnh hưởng đến API hay logic nghiệp vụ hiện có.
