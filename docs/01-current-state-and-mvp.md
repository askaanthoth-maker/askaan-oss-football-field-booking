# 01. HIỆN TRẠNG HỆ THỐNG & PHẠM VI BÀN GIAO MVP
> **Dự án:** Hệ Thống Quản Lý & Đặt Sân Bóng Đá Đa Nền Tảng (Football Field Booking System)  
> **Phiên bản tài liệu:** 1.0.0 | **Ngày ban hành:** 16/11/2026  
> **Chủ trì kỹ thuật:** System Architect & Agile Project Manager  

---

## I. TỔNG QUAN HIỆN TRẠNG MÃ NGUỒN (SYSTEM CURRENT STATE)

Dự án được triển khai theo mô hình Client - Server tập trung, đa nền tảng gồm 3 tầng kiến trúc chính:
1. **Backend Engine:** Node.js/Express.js, kết nối MySQL qua connection pool `mysql2/promise`, tích hợp Socket.io thời gian thực.
2. **Frontend Web:** React 18, Vite, React Router v6, Socket.io-client, thư viện quét camera `html5-qrcode` và hiển thị mã `qrcode.react`.
3. **Mobile Client:** Flutter (Dart), mô hình quản lý trạng thái `Provider`, kết nối mạng qua `Dio`, `socket_io_client`, `shared_preferences` và `url_launcher`.

---

## II. MA TRẬN ĐÁNH GIÁ CÁC TÍNH NĂNG (AUDIT MATRIX)

### 1. Phân hệ đã hoàn chỉnh (DONE - 100%)

| Phân hệ / Module | Chi tiết kỹ thuật đã hiện thực | Vị trí mã nguồn |
| :--- | :--- | :--- |
| **Cơ sở dữ liệu (MySQL)** | 11 bảng quan hệ hoạt động (`users`, `customers`, `pitches`, `pitch_images`, `pitch_reviews`, `bookings`, `booking_services`, `services`, `time_slot_rules`, `match_posts`, `payment_settings`). Composite indexes chống full table scan. Tự động seed tài khoản mặc định băm `bcrypt`. | [`backend/config/db.js`](file:///d:/vsXanh/football-field-booking/backend/config/db.js)<br>[`backend/database/football_booking_db.sql`](file:///d:/vsXanh/football-field-booking/backend/database/football_booking_db.sql) |
| **Xác thực đa vai trò (RBAC)** | Đăng nhập hợp nhất (Universal Login) bằng SĐT hoặc Username. Phân quyền chặt chẽ 3 vai trò: Admin, Staff, Customer. Cấp JWT token 7 ngày / 30 ngày. | [`backend/controllers/authController.js`](file:///d:/vsXanh/football-field-booking/backend/controllers/authController.js)<br>[`backend/middlewares/authMiddleware.js`](file:///d:/vsXanh/football-field-booking/backend/middlewares/authMiddleware.js) |
| **Engine Đặt Sân & Khóa chống trùng** | Đảm bảo tuyệt đối 5 Business Rules (`BR-BOOKING-01` -> `05`). Chống Race Condition bằng MySQL Transaction + Pessimistic Lock (`FOR UPDATE`). | [`backend/controllers/bookingController.js`](file:///d:/vsXanh/football-field-booking/backend/controllers/bookingController.js) |
| **Thuật toán tính giá động** | Tự động chia nhỏ khung giờ theo từng block 30 phút, áp hệ số 4 ca trong ngày và hệ số ngày cuối tuần Thứ 7, Chủ Nhật (`weekend_multiplier`). | [`backend/controllers/bookingController.js`](file:///d:/vsXanh/football-field-booking/backend/controllers/bookingController.js#L11-L56) |
| **Real-time Hub & Hold Slot** | Kênh Socket.io chia theo ngày (`pitch_channel_{date}`). Giữ slot tạm 5 phút (TTL), chống kẹt màu vàng bằng cơ chế debounce và auto-release khi đổi thời lượng/hủy form. | [`backend/socket.js`](file:///d:/vsXanh/football-field-booking/backend/socket.js) |
| **Gia hạn trận đấu (Extend Match)** | Cho phép gia hạn +30p, +60p hoặc tùy chọn số phút. Tự động kiểm tra xung đột khung giờ kế tiếp và đề xuất sân thay thế nếu kín lịch. | [`backend/controllers/bookingController.js`](file:///d:/vsXanh/football-field-booking/backend/controllers/bookingController.js#L862-L1050) |
| **Quản lý Tiện ích (F&B/Dịch vụ)** | 4 phân loại danh mục: Thuê dụng cụ, Nước giải khát, Y tế, Sự kiện/Trọng tài. Hỗ trợ đính kèm khi đặt online và quầy POS lễ tân. | [`backend/controllers/serviceController.js`](file:///d:/vsXanh/football-field-booking/backend/controllers/serviceController.js) |
| **Sàn Ghép Trận (Matchmaking)** | Bộ API đăng tin tìm đối (`team_vs_team`) và tuyển quân (`need_players`), liên kết mã vé đặt sân, 1-touch gọi điện thoại và nhắn tin Zalo/Messenger. | [`backend/controllers/matchmakingController.js`](file:///d:/vsXanh/football-field-booking/backend/controllers/matchmakingController.js)<br>[`frontend/src/pages/MatchmakingPage.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/MatchmakingPage.jsx)<br>[`mobile_app/lib/screens/matchmaking_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/matchmaking_screen.dart) |
| **Giao diện Web Lễ Tân (Staff)** | Timeline trực quan ma trận sân 30 phút, đặt sân tại quầy (Desk Booking), quét mã QR qua Webcam máy tính (`html5-qrcode`), POS xuất dịch vụ. | [`frontend/src/pages/StaffDashboard.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/StaffDashboard.jsx) |
| **Giao diện Web Quản Trị (Admin)** | Thẻ doanh thu linh hoạt (Hôm nay, Ngày, Tháng, Năm, Tất cả), biểu đồ doanh thu 7 ngày, CRUD sân & bảo trì, xếp ca trực nhân viên, biểu giá ca. | [`frontend/src/pages/AdminDashboard.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/AdminDashboard.jsx) |
| **Mobile App (Flutter Customer & Admin)** | Tra cứu sân bóng, đặt sân real-time, lưu vé ngoại tuyến (`SharedPreferences`), đồng bộ trạng thái khi mở lại app (`didChangeAppLifecycleState`), Admin Mobile điều hành từ xa. | [`mobile_app/lib/`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/) |

---

### 2. Các điểm đã hoàn tất xử lý (Phase 18 – 21B) & Hạng mục còn lại (Phase 22)

1. **Phân quyền Nhân viên trên Mobile (`[DONE]` — Phase 18):** Đã bổ sung màn hình [`staff_notice_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/staff_notice_screen.dart) hướng dẫn tài khoản `staff` dùng Web Staff Dashboard.
2. **Cơ chế OTP Quên Mật Khẩu (`[DONE]` — Phase 18):** Đã hoàn thiện hộp Mock OTP 6 số kèm nút điền nhanh trên Web & Mobile.
3. **Thanh toán chuyển khoản & Cấu hình QR (`[DONE]` — Phase 18 & 21B):** Đã tích hợp `VietQRModal.jsx`, bảng `payment_settings`, Tab 8 Admin cấu hình tài khoản/upload QR Base64 và chuẩn hóa nhãn "Chuyển Khoản".
4. **Đổi mật khẩu chủ động (`[DONE]` — Phase 19):** Đã có `POST /api/auth/change-password` và giao diện đổi mật khẩu trên Web & Mobile.
5. **Hạng mục còn lại trước bàn giao (Phase 22):**
   - Đóng gói Docker Compose (`docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`).
   - Biên dịch Android Release APK (`app-release.apk`) và xác nhận có cần cài thêm package camera phần cứng `mobile_scanner` cho `admin_qr_scanner_screen.dart` hay không.
   - Soạn kịch bản demo bàn giao `docs/05-demo-and-handover-script.md`.

---

## III. CHỐT PHẠM VI SẢN PHẨM BÀN GIAO (FINALIZED MVP SCOPE)

Dựa trên phản hồi thống nhất phương án kiến trúc, phạm vi MVP bàn giao được chốt như sau:

### 1. Module Thanh Toán (Payment Scope - Phương án 1)
- **Quy trình chuẩn hóa:** Giữ nguyên quy trình xác nhận tại quầy: Đơn đặt ban đầu ở trạng thái `unpaid`. Nhân viên quầy/Admin xác nhận thu tiền mặt hoặc kiểm tra sao kê chuyển khoản để chuyển trạng thái thành `paid` hoặc `deposited`.
- **Nâng cấp VietQR động:** 
  - Tích hợp chuẩn **VietQR** tạo mã QR ngân hàng động hiển thị trên:
    - Màn hình Vé của khách trên Web ([`CustomerHistoryPage.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/CustomerHistoryPage.jsx)).
    - Màn hình Chi tiết vé trên Mobile ([`ticket_detail_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/ticket_detail_screen.dart)).
    - Modal Desk Booking tại quầy lễ tân ([`StaffDashboard.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/StaffDashboard.jsx)).
  - Mã QR tự động điền: Số tài khoản chủ sân, Tên ngân hàng, Đúng số tiền cần thanh toán, và Cú pháp chuyển khoản định dạng `BOOKING <ID>`.

### 2. Module Quên Mật Khẩu & OTP (OTP Scope - Phương án 1)
- Giữ nguyên cơ chế **Mock OTP thông minh** phục vụ môi trường nội bộ/bảo vệ đồ án:
  - Sinh mã OTP 6 chữ số ngẫu nhiên có hiệu lực trong 5 phút.
  - Hiển thị trực quan hộp gợi ý mã OTP kèm nút **"Điền Nhanh"** trên cả Web Modal ([`ForgotPasswordModal.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/components/ForgotPasswordModal.jsx)) và Mobile ([`forgot_password_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/forgot_password_screen.dart)).
  - Đảm bảo 100% tính độc lập, không phụ thuộc vào bên thứ ba và không phát sinh chi phí SMS Brandname.

### 3. Chuẩn Hóa Phân Quyền & Thiết Bị (Role & Device Alignment - Phương án 1)
- **Định vị rõ ràng phân hệ thiết bị:**
  - **Mobile App (Flutter):** Chuyên trách phục vụ **Khách hàng** (đặt sân, xem vé, ghép trận) và **Chủ sân (Admin)** (giám sát doanh thu tức thì, duyệt đơn, bảo trì sân từ xa).
  - **Web Staff Dashboard:** Là công cụ tác nghiệp cố định tại quầy của **Nhân viên trực sân (Staff)** với đầy đủ bàn lễ tân, ma trận timeline, và webcam quét QR.
- **Xử lý tài khoản Staff trên Mobile:** Khi nhân viên quầy đăng nhập trên Mobile App, hệ thống sẽ hiển thị màn hình thông báo thân thiện: *"Tài khoản Nhân viên Lễ tân chuyên trách vận hành trên Bàn Lễ Tân Web Staff Dashboard máy tính. Vui lòng đăng nhập trên trình duyệt để điều hành sân."* kèm nút Đăng xuất an toàn.

### 4. Sàn Ghép Trận & Tìm Bạn Đá Phủi (Matchmaking Scope - Phương án 1)
- Giữ vững kiến trúc **Kết nối 1-chạm tốc độ cao**:
  - Hỗ trợ 2 luồng: `team_vs_team` (tìm đối thủ, phân loại 4 hình thức cưa tiền sân) và `need_players` (tuyển quân cá nhân theo vị trí).
  - Kết nối trực tiếp qua 3 kênh ngoài đời: Gọi điện thoại bàn phím số, Nhắn tin Zalo (deep link vào số điện thoại), và Facebook Messenger.
  - Tự động chuyển trạng thái `expired` khi trận đấu quá giờ đá, cho phép chủ bài bấm `Đóng kèo` khi đã tìm đủ người.

---

## IV. TIÊU CHÍ NGHIỆM THU CUỐI CÙNG (DEFINITION OF DONE - DoD)

Hệ thống được coi là hoàn tất và sẵn sàng bàn giao khi đạt đầy đủ các điều kiện:
1. **Toàn vẹn luồng E2E:** Khách đặt online trên App $\rightarrow$ Lưới slot trên Web tự động đổi màu Đỏ $\rightarrow$ Khách quét VietQR chuyển khoản $\rightarrow$ Nhân viên duyệt đơn trên Web Staff $\rightarrow$ Khách đến sân xuất trình mã QR $\rightarrow$ Lễ tân quét QR bằng Webcam máy tính $\rightarrow$ Trận đấu chuyển sang `Đang đá` $\rightarrow$ Vé trên App tự cập nhật tức thì.
2. **Build Production sạch:**
   - Web Frontend: `npm run build` thành công, không phát sinh lỗi bundle.
   - Backend: Khởi động không lỗi, tự động seed data và migration index.
   - Mobile: `flutter analyze` không có lỗi nghiêm trọng, build thành công file APK Release.
3. **Bộ tài liệu bàn giao đầy đủ:** Có tài liệu kiến trúc, lược đồ CSDL, tài liệu API Contract và hướng dẫn cài đặt 1-chạm cho người tiếp nhận.
