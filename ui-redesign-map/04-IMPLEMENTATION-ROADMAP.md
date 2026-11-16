# LỘ TRÌNH TRIỂN KHAI CẢI TỔ GIAO DIỆN (IMPLEMENTATION ROADMAP)
## CÁC BƯỚC THỰC THI KHÔNG GÃY LOGIC HỆ THỐNG

> Kế hoạch chuyển đổi từng giai đoạn cho Frontend (React 18 + Vite), đảm bảo hệ thống luôn hoạt động ổn định, toàn bộ test tự động và E2E hiện tại tiếp tục pass 100%.

---

## 🎯 Nguyên Tắc Thực Thi Bất Biến:
1. **Không sửa logic Backend hay Data Contracts**: Giữ nguyên toàn bộ schema API của `backend/controllers/`, `axiosClient.js`, Socket.io events (`slot_locked`, `booking_created`, `extend_booking`).
2. **Tách biệt Styling khỏi Business Logic**: Từng bước chuyển từ inline styles (`style={{ ... }}`) sang CSS biến số có hệ thống (CSS Variables / CSS Modules hoặc Tailwind CSS) để code dễ bảo trì.
3. **Triển khai cuốn chiếu từng trang (Page-by-page Migration)**: Hoàn thiện và nghiệm thu từng màn hình độc lập, trang nào xong trang đó đẹp và mượt mà ngay.

---

## 📅 Lộ Trình 4 Giai Đoạn (4 Phases):

```mermaid
flowchart TD
    P1["Giai đoạn 1: Nền tảng Design Tokens & Reset CSS\n(Fonts, Colors, Global Styles, Shared Components)"]
    P2["Giai đoạn 2: Bộ Mặt Khách Hàng (Customer Experience)\n(HomePage, Booking Matrix, Matchday Ticket History)"]
    P3["Giai đoạn 3: Bảng Điều Khiển Vận Hành (Staff & Admin)\n(Timeline Gantt đa sân, POS quầy 1-chạm, Analytics)"]
    P4["Giai đoạn 4: Tính năng Cộng đồng & Polish\n(Matchmaking Radar, Micro-animations, Test Verification)"]

    P1 --> P2
    P2 --> P3
    P3 --> P4
```

---

### 🟢 Giai đoạn 1: Nền tảng Design Tokens & Thành Phần Dùng Chung (Phase 1)
- **Mục tiêu**: Thiết lập bộ khung giao diện, kiểu chữ thể thao, bảng màu chủ đạo.
- **Các đầu việc cụ thể**:
  1. Nhúng các Google Fonts chuẩn thể thao (`Barlow Condensed`, `Plus Jakarta Sans`, `JetBrains Mono`) vào `index.html`.
  2. Chuẩn hóa file `frontend/src/index.css` với các biến CSS `--color-pitch-*`, `--font-*`, `--radius-*`.
  3. Xây dựng các Component cốt lõi tái sử dụng (Shared Components):
     - `StadiumNavbar`: Thanh điều hướng thể thao hiện đại, responsive.
     - `PitchBadge`: Huy hiệu trạng thái (Trống, Đang đá, Khóa 5p, Kín lịch).
     - `TicketCard`: Khung hiển thị dạng Vé bóng đá đục lỗ.
     - `TacticalButton`: Nút bấm thể thao có tương tác phản hồi xúc giác.

---

### 🟢 Giai đoạn 2: Trải Nghiệm Khách Hàng Đặt Sân (Phase 2 - Core Customer UX)
- **Mục tiêu**: Người dùng vào web là cảm nhận ngay sự khác biệt đẳng cấp, đặt sân trong 30 giây.
- **Các đầu việc cụ thể**:
  1. **Tái thiết kế `HomePage.jsx`**:
     - Thay thế Hero banner cũ bằng Hero "Night Match Atmosphere" với thanh tìm kiếm nhanh khung giờ.
     - Trình bày danh sách sân bóng như thẻ thông tin trận đấu chuyên nghiệp.
     - Tách form đăng nhập/đăng ký thành Modal sang trọng hoặc Player Pass nhỏ gọn.
  2. **Tái thiết kế `CustomerBookingPage.jsx`**:
     - Nâng cấp dải chọn ngày `WeekStrip.jsx` thành dải số áo thi đấu.
     - Xây dựng ma trận giờ đá `SlotTimeMatrix` thời gian thực (hiển thị countdown 5 phút khi bị giữ slot).
     - Hộp tổng kết đơn đặt sân dạng "Match Order Ticket Drawer".
  3. **Tái thiết kế `CustomerHistoryPage.jsx`**:
     - Chuyển đổi danh sách đơn hàng thành bộ sưu tập **Vé Vào Sân Điện Tử** kèm mã QR phóng to.

---

### 🟢 Giai đoạn 3: Vận Hành Sân Trực Quan Cho Nhân Viên & Quản Lý (Phase 3)
- **Mục tiêu**: Giúp chủ sân và nhân viên xử lý nhận sân, thu tiền, bán nước nhanh như chớp.
- **Các đầu việc cụ thể**:
  1. **Nâng cấp `StaffDashboard.jsx`**:
     - Triển khai **Multi-Pitch Timeline (Lịch đa sân dạng thanh ngang trực quan)**. Nhìn lướt là biết sân 1, 2, 3 đang ở trạng thái nào.
     - Nâng cấp chức năng quét QR bằng camera (`QrCameraScannerModal.jsx`) mượt mà, nhận diện vé trong 1 giây.
     - Tối ưu bảng thanh toán dịch vụ (POS) và pop-up gia hạn giờ (`ExtendBookingModal.jsx`).
  2. **Nâng cấp `AdminDashboard.jsx`**:
     - Thiết kế giao diện báo cáo doanh thu & tỷ lệ lấp đầy sân theo phong cách Analytics tối giản, số liệu rõ ràng.

---

### 🟢 Giai đoạn 4: Ghép Kèo Sân Cỏ, Hiệu Ứng Chuyển Động & Kiểm Thử (Phase 4)
- **Mục tiêu**: Hoàn thiện tính năng cộng đồng và nghiệm thu toàn diện.
- **Các đầu việc cụ thể**:
  1. **Nâng cấp `MatchmakingPage.jsx` & `MatchmakingMap.jsx`**:
     - Giao diện thẻ đội bóng thách đấu phong cách thẻ cầu thủ.
     - Bản đồ tìm đối thủ Dark Turf đồng bộ phong cách thể thao.
  2. **Micro-interactions & Responsive Mobile**:
     - Tinh chỉnh trên thiết bị di động (iPhone / Android) để cầu thủ thao tác bằng 1 ngón tay cái ngoài sân.
     - Hiệu ứng chuyển động nhẹ nhàng khi chọn slot giờ hoặc hoàn tất thanh toán.
  3. **Chạy kiểm thử xác minh toàn diện**:
     - Chạy lại toàn bộ test suite hiện có: `scripts/test_automated_verification_suite.js` và `scripts/test_real_web_ui_e2e.js` để đảm bảo không gãy bất kỳ flow nào.
