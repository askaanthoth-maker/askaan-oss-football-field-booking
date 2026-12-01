# 03. LỘ TRÌNH THỰC HIỆN & BẢNG PHÂN RÃ CÔNG VIỆC (ROADMAP TASKS)
> **Dự án:** Hệ Thống Quản Lý & Đặt Sân Bóng Đá Đa Nền Tảng (Football Field Booking System)  
> **Phiên bản:** 1.0.0 | **Ngày ban hành:** 16/11/2026  
> **Phương pháp quản lý:** Agile / Scrum (Task kích thước tiêu chuẩn 2 - 4 giờ)  

---

## I. TỔNG QUAN LỘ TRÌNH ĐẾN NGÀY PHÁT HÀNH (RELEASE ROADMAP)

Lộ trình hoàn thiện và đóng gói sản phẩm được chia thành **5 Sprint thực thi**, sắp xếp tuần tự theo mức độ ưu tiên nghiệp vụ từ cao đến thấp:

```mermaid
gantt
    title KẾ HOẠCH BÀN GIAO SẢN PHẨM (SPRINT 1 -> RELEASE)
    dateFormat  YYYY-MM-DD
    section Sprint 1: Payment & UX Refinement
    TASK-S1-01 Tích hợp VietQR động trên Web & Mobile      :done, s1_1, 2026-11-17, 1d
    TASK-S1-02 Chuẩn hóa phân luồng Staff trên Mobile App   :done, s1_2, after s1_1, 1d
    TASK-S1-03 Tinh chỉnh Mock OTP & Trải nghiệm Demo       :done, s1_3, after s1_2, 1d
    section Sprint 2: Profile & Account Security
    TASK-S2-01 API Đổi mật khẩu trong phiên đăng nhập      :done, s2_1, after s1_3, 1d
    TASK-S2-02 Giao diện Đổi mật khẩu Web & Mobile          :done, s2_2, after s2_1, 1d
    section Sprint 3: Mobile Camera QR Scanner
    TASK-S3-01 Camera QR Scanner trên Mobile Admin          :done, s3_1, after s2_2, 1d
    TASK-S3-02 Tối ưu hóa UI/UX & Bộ lọc đồng bộ            :done, s3_2, after s3_1, 1d
    section Sprint 4: Automated Testing & E2E Audit
    TASK-S4-01 Kiểm thử tự động E2E & Concurrency           :done, s4_1, after s3_2, 1d
    TASK-S4-02 Đối soát kiểm thử E2E 68 kịch bản            :done, s4_2, after s4_1, 1d
    section Sprint 4B: Matchmaking Map & CMS
    TASK-S4B-01 Bản đồ Ghép trận Leaflet & Marker ghim      :done, s4b_1, after s4_2, 1d
    TASK-S4B-02 Luồng đăng kèo tự do (5/7/11, Google Maps)  :done, s4b_2, after s4b_1, 1d
    TASK-S4B-03 Tab quản trị Ghép trận trên Admin Dashboard :done, s4b_3, after s4b_2, 1d
    TASK-S4B-04 Sửa lỗi nút Xóa Bài & Phân quyền chủ bài   :done, s4b_4, after s4b_3, 1d
    section Sprint 5: Packaging & Handover Release
    TASK-S5-01 Đóng gói Docker Compose Backend & Web        :        s5_1, after s4b_4, 1d
    TASK-S5-02 Đóng gói Android APK Release                 :        s5_2, after s5_1, 1d
    TASK-S5-03 Soạn kịch bản Demo Bàn Giao                  :        s5_3, after s5_2, 1d
```

---

## II. BẢNG PHÂN RÃ CHI TIẾT CÁC ĐẦU VIỆC (TASK BREAKDOWN: 2 - 4 GIỜ)

### 🚀 SPRINT 1: NÂNG CẤP THANH TOÁN VIETQR & CHUẨN HÓA PHÂN QUYỀN (ƯU TIÊN P0)

#### `TASK-S1-01`: Tích hợp Mã VietQR Động Trên Web & Mobile App
- **Thời lượng dự kiến:** 3 giờ.
- **Mục tiêu nghiệp vụ:** Khi khách hàng hoặc lễ tân xem chi tiết đơn đặt sân, hệ thống tự động sinh mã VietQR chuẩn ngân hàng (VietinBank / MB / Vietcombank) có sẵn STK chủ sân, đúng số tiền cần thanh toán và nội dung `BOOKING <ID>`.
- **Các file cần can thiệp:**
  - Web: [`frontend/src/pages/CustomerHistoryPage.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/CustomerHistoryPage.jsx), [`frontend/src/pages/StaffDashboard.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/StaffDashboard.jsx).
  - Mobile: [`mobile_app/lib/screens/ticket_detail_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/ticket_detail_screen.dart).
  - Backend/Config: Bổ sung biến môi trường cấu hình ngân hàng vào `.env` (`VIETQR_BANK_ID`, `VIETQR_ACCOUNT_NO`, `VIETQR_ACCOUNT_NAME`).
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Vé có trạng thái `unpaid` hoặc `deposited` hiển thị nút bấm/hộp "Chuyển khoản".
  - [x] Quét mã bằng ứng dụng ngân hàng bất kỳ (App MB, Vietcombank, Momo...) tự động điền đúng STK, Tên chủ sân, Số tiền và cú pháp `BOOKING <ID>`.

---

#### `TASK-S1-02`: Chuẩn Hóa Phân Luồng Vai Trò Nhân Viên (Staff) Trên Mobile App
- **Thời lượng dự kiến:** 2 giờ.
- **Mục tiêu nghiệp vụ:** Khắc phục triệt để lỗi xung đột tab khi tài khoản nhân viên lễ tân đăng nhập vào Mobile App. Định vị rõ ràng: Nhân viên trực quầy chuyên trách sử dụng Web Staff Dashboard trên máy tính.
- **Các file cần can thiệp:**
  - Mobile: [`mobile_app/lib/screens/login_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/login_screen.dart), [`mobile_app/lib/screens/main_tab_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/main_tab_screen.dart).
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Khi tài khoản role `staff` đăng nhập trên Mobile, hiển thị màn hình thông báo chuyên nghiệp: *"Tài khoản Nhân viên Lễ tân chuyên trách vận hành trên Bàn Lễ Tân Web Staff Dashboard. Vui lòng mở trình duyệt máy tính để thao tác."* kèm nút Đăng xuất.
  - [x] Tài khoản role `admin` tiếp tục mở khóa tab Quản trị và Quản lý đơn trên Mobile bình thường.
  - [x] Tài khoản role `customer` sử dụng đầy đủ các tab Khách hàng.

---

#### `TASK-S1-03`: Tinh Chỉnh Giao Diện Mock OTP & Trải Nghiệm Demo Quên Mật Khẩu
- **Thời lượng dự kiến:** 2 giờ.
- **Mục tiêu nghiệp vụ:** Hoàn thiện giao diện Modal Quên mật khẩu trên Web và màn hình Flutter để việc trình chiếu kịch bản quên mật khẩu - nhận OTP demo diễn ra mượt mà nhất.
- **Các file cần can thiệp:**
  - Web: [`frontend/src/components/ForgotPasswordModal.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/components/ForgotPasswordModal.jsx).
  - Mobile: [`mobile_app/lib/screens/forgot_password_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/forgot_password_screen.dart).
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Khi bấm "Gửi mã OTP", hộp thông báo xuất hiện rõ ràng với mã 6 số kèm nút bấm 1-chạm "Điền Nhanh Mã Demo".
  - [x] Nhập mật khẩu mới thành công, tự động quay về form đăng nhập và thông báo toast thành công.

---

### 🔐 SPRINT 2: BẢO MẬT TÀI KHOẢN & QUẢN LÝ HỒ SƠ (ƯU TIÊN P1)

#### `TASK-S2-01`: Xây Dựng API Đổi Mật Khẩu Chủ Động Trong Phiên Đăng Nhập
- **Thời lượng dự kiến:** 2 giờ.
- **Mục tiêu nghiệp vụ:** Cho phép người dùng đã đăng nhập (cả Customer lẫn Admin/Staff) tự đổi mật khẩu mới bằng cách cung cấp mật khẩu cũ và mật khẩu mới.
- **Các file cần can thiệp:**
  - Backend: [`backend/controllers/authController.js`](file:///d:/vsXanh/football-field-booking/backend/controllers/authController.js), [`backend/routes/authRoutes.js`](file:///d:/vsXanh/football-field-booking/backend/routes/authRoutes.js).
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] API `POST /api/auth/change-password` xác thực `verifyToken`.
  - [x] Kiểm tra mật khẩu cũ khớp với mã hash `bcrypt` trong CSDL.
  - [x] Băm mật khẩu mới và lưu vào bảng tương ứng (`users` hoặc `customers`).
  - [x] Trả về mã lỗi 400 nếu mật khẩu cũ không chính xác hoặc mật khẩu mới quá ngắn (< 6 ký tự).

---

#### `TASK-S2-02`: Giao Diện Đổi Mật Khẩu Trên Web & Mobile Profile Tab
- **Thời lượng dự kiến:** 3 giờ.
- **Mục tiêu nghiệp vụ:** Tích hợp nút bấm và modal/màn hình "Đổi mật khẩu" vào trang Hồ sơ cá nhân trên cả Web và Mobile.
- **Các file cần can thiệp:**
  - Web: [`frontend/src/components/Navbar.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/components/Navbar.jsx) hoặc Modal đổi mật khẩu.
  - Mobile: [`mobile_app/lib/screens/main_tab_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/main_tab_screen.dart) (Widget `ProfileTab`).
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Form nhập: Mật khẩu hiện tại, Mật khẩu mới, Xác nhận mật khẩu mới.
  - [x] Bắt lỗi mật khẩu xác nhận không khớp ngay tại client.
  - [x] Đổi mật khẩu thành công hiện SnackBar thông báo và giữ nguyên phiên đăng nhập.

---

### 📷 SPRINT 3: CAMERA QR SCANNER TRÊN MOBILE ADMIN & TỐI ƯU HÓA (ƯU TIÊN P1)

#### `TASK-S3-01`: Tích Hợp Camera Quét Mã QR Check-in Cho Admin Trên Mobile App
- **Thời lượng dự kiến:** 4 giờ.
- **Mục tiêu nghiệp vụ:** Trang bị cho Chủ sân/Quản lý tính năng mở Camera điện thoại để quét trực tiếp mã QR trên vé của khách khi đi dạo quanh sân cỏ.
- **Các file cần can thiệp:**
  - Mobile: [`mobile_app/pubspec.yaml`](file:///d:/vsXanh/football-field-booking/mobile_app/pubspec.yaml), [`mobile_app/lib/screens/admin_qr_scanner_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/admin_qr_scanner_screen.dart), [`mobile_app/lib/screens/admin_bookings_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/admin_bookings_screen.dart), [`mobile_app/lib/screens/admin_dashboard_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/admin_dashboard_screen.dart).
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Trên thanh AppBar của màn hình Quản lý đơn Mobile, bổ sung nút icon Camera `Icons.qr_code_scanner`.
  - [x] Có màn hình `admin_qr_scanner_screen.dart` nhập mã `BOOKING_<ID>` và chọn đơn `confirmed` check-in đổi trạng thái sang "Đang đá" tức thì.
  - [ ] *(Cần chốt — `[PARTIAL]`)* Tích hợp package camera phần cứng `mobile_scanner` vào `mobile_app/pubspec.yaml` (hiện đang dùng khung laser mô phỏng + nhập mã/chọn đơn).

---

#### `TASK-S3-02`: Tinh Chỉnh Giao Diện, Bổ Sung Bộ Lọc Nhanh & Polish UI
- **Thời lượng dự kiến:** 2 giờ.
- **Mục tiêu nghiệp vụ:** Rà soát lại khoảng cách (padding), màu sắc đồng bộ Light Theme, xử lý triệt để các cảnh báo overflow hoặc layout nhỏ trên các kích cỡ màn hình di động khác nhau.
- **Các file cần can thiệp:**
  - Mobile: [`mobile_app/lib/screens/ticket_detail_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/ticket_detail_screen.dart), [`mobile_app/lib/screens/admin_bookings_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/admin_bookings_screen.dart).
  - Web: [`frontend/src/pages/CustomerHistoryPage.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/CustomerHistoryPage.jsx), [`frontend/src/pages/StaffDashboard.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/StaffDashboard.jsx).
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Không có thông báo lỗi RenderFlex overflow màu vàng đen trên máy ảo Android.
  - [x] Bộ lọc trạng thái đơn trên Mobile và Web đồng bộ màu sắc.

---

### 🧪 SPRINT 4: KIỂM THỬ TOÀN DIỆN, RACE CONDITION & E2E VERIFICATION (ƯU TIÊN P0)

#### `TASK-S4-01`: Thực Thi Bộ Kịch Bản Kiểm Thử Tự Động & Concurrency Test
- **Thời lượng dự kiến:** 2 giờ.
- **Mục tiêu nghiệp vụ:** Chạy toàn bộ các kịch bản kiểm thử trong thư mục `scripts/` để đảm bảo hệ thống không bị hồi quy (regression) trước khi đóng gói.
- **Các file thực thi:**
  - [`scripts/test_automated_verification_suite.js`](file:///d:/vsXanh/football-field-booking/scripts/test_automated_verification_suite.js) (Bộ kiểm thử 42 kịch bản tự động).
  - [`scripts/test_booking_rules.js`](file:///d:/vsXanh/football-field-booking/scripts/test_booking_rules.js) (5 Business Rules).
  - [`scripts/test_concurrency_race_condition.js`](file:///d:/vsXanh/football-field-booking/scripts/test_concurrency_race_condition.js) (Khóa bi quan chống đặt trùng giờ).
  - [`scripts/test_cross_platform_flow.js`](file:///d:/vsXanh/football-field-booking/scripts/test_cross_platform_flow.js) (Luồng đồng bộ chéo Web & Mobile).
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] 100% các bài test báo `[PASS]`, không phát sinh lỗi HTTP 500 hay deadlock.

---

#### `TASK-S4-02`: Đối Soát Kiểm Thử Giao Diện E2E & Lập Báo Cáo Nghiệm Thu
- **Thời lượng dự kiến:** 2 giờ.
- **Mục tiêu nghiệp vụ:** Kiểm tra chéo toàn bộ 68 kịch bản trong tài liệu chuẩn [`docs/04-web-e2e-testing-checklist.md`](file:///d:/vsXanh/football-field-booking/docs/04-web-e2e-testing-checklist.md) trên các giao diện Web và Mobile, đảm bảo tính nhất quán dữ liệu vòng đời đơn và xác nhận biên bản kiểm định.
- **Các file đối soát:**
  - [`docs/04-web-e2e-testing-checklist.md`](file:///d:/vsXanh/football-field-booking/docs/04-web-e2e-testing-checklist.md)
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Kiểm tra 8 test suites: Auth, 5 Business Rules, Pricing math, Socket.io race condition, Booking lifecycle, Staff desk & webcam QR, Admin dashboard, Matchmaking.
  - [x] Lập biên bản kiểm định hệ thống sẵn sàng đóng gói xuất xưởng.

---

### 🗺️ SPRINT 4B: BẢN ĐỒ GHÉP TRẬN (LEAFLET MAP), ADMIN CMS & QUYỀN QUẢN LÝ KÈO (ƯU TIÊN P0)

#### `TASK-S4B-01`: Bản Đồ Ghép Trận Tương Tác OpenStreetMap & Leaflet
- **Thời lượng dự kiến:** 3 giờ.
- **Mục tiêu nghiệp vụ:** Tích hợp Bản đồ địa lý tương tác (Leaflet) cho trang Sàn Ghép Trận. Hiển thị ghim Marker 🟢 Xanh lá (Tìm đối thủ) và 🟠 Vàng cam (Tuyển quân) trực quan. Popup ghim đầy đủ nút gọi điện thoại và nhắn Zalo 1-chạm.
- **Các file can thiệp:**
  - [`frontend/src/components/MatchmakingMap.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/components/MatchmakingMap.jsx)
  - [`frontend/src/pages/MatchmakingPage.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/MatchmakingPage.jsx)
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Bản đồ OpenStreetMap hiển thị mượt mà, ghim đúng tọa độ GPS của bài đăng.
  - [x] Cho phép chuyển đổi linh hoạt giữa chế độ xem Bản đồ (`map`) và Danh sách thẻ (`list`).
  - [x] Click vào ghim bật popup chi tiết kèm link dẫn đường Google Maps.

---

#### `TASK-S4B-02`: Đơn Giản Hóa Luồng Đăng Kèo: Bỏ Ngày/Giờ Đá, Chọn Loại Sân & Tọa Độ Google Maps
- **Thời lượng dự kiến:** 2 giờ.
- **Mục tiêu nghiệp vụ:** Cho phép người chơi tự do đăng bài tìm đối thủ/tuyển quân mà không cần đặt cọc trước hay chọn giờ cố định. Chỉ cần chọn loại sân (Sân 5 / 7 / 11 / Futsal) và gửi link Google Maps.
- **Các file can thiệp:**
  - [`backend/config/db.js`](file:///d:/vsXanh/football-field-booking/backend/config/db.js)
  - [`backend/controllers/matchmakingController.js`](file:///d:/vsXanh/football-field-booking/backend/controllers/matchmakingController.js)
  - [`frontend/src/pages/MatchmakingPage.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/MatchmakingPage.jsx)
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] CSDL `match_posts` hỗ trợ `pitch_type`, `google_maps_url`, `latitude`, `longitude`, `match_date` NULL.
  - [x] Form đăng bài bỏ hoàn toàn ngày/giờ bắt buộc; hỗ trợ nút "📍 Lấy GPS hiện tại" tự động trích xuất tọa độ.
  - [x] Giữ nguyên đầy đủ: Kèo cưa tiền, trình độ, liên hệ SĐT, Zalo, Facebook, lời nhắn.

---

#### `TASK-S4B-03`: Xây Dựng Tab Quản Trị Ghép Trận Tập Trung Cho Admin
- **Thời lượng dự kiến:** 2 giờ.
- **Mục tiêu nghiệp vụ:** Giúp Admin kiểm duyệt toàn diện các bài đăng ghép trận từ một màn hình tập trung trên Admin Dashboard, chống tin rác/spam.
- **Các file can thiệp:**
  - [`frontend/src/pages/AdminDashboard.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/AdminDashboard.jsx)
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Tab 7 `🤝 Quản Lý Ghép Trận` trên Admin Dashboard hiển thị 4 thẻ KPI thống kê.
  - [x] Bảng dữ liệu quản trị đầy đủ cột, bộ lọc trạng thái và ô tìm kiếm tức thì.
  - [x] Admin có nút "🔒 Khóa Kèo" và "🗑️ Xóa Bài" thao tác trực tiếp.

---

#### `TASK-S4B-04`: Sửa Lỗi Nút "Xóa Bài" & Phân Quyền Chủ Bài Đăng
- **Thời lượng dự kiến:** 2 giờ.
- **Mục tiêu nghiệp vụ:** Khắc phục lỗi nút Xóa Bài unclickable do lỗi hàm confirm; đảm bảo người đăng bài luôn xóa hoặc khóa được bài của mình ngay cả khi đã tìm thấy đối thủ.
- **Các file can thiệp:**
  - [`frontend/src/context/ConfirmContext.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/context/ConfirmContext.jsx)
  - [`frontend/src/pages/MatchmakingPage.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/MatchmakingPage.jsx)
  - [`backend/controllers/matchmakingController.js`](file:///d:/vsXanh/football-field-booking/backend/controllers/matchmakingController.js)
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] `ConfirmContext` hỗ trợ alias `showConfirm: confirm` và nhận cả Object lẫn chuỗi tham số, xóa bỏ hoàn toàn lỗi `TypeError: showConfirm is not a function`.
  - [x] Backend chấp nhận quyền chủ bài qua `customer_id` HOẶC số điện thoại `contact_phone`.
  - [x] Thêm khu vực "⭐ KÈO DO BẠN ĐÃ ĐĂNG" ở đầu trang; nút "🗑️ Xóa Bài Đăng" luôn sẵn sàng để chủ bài dọn dẹp bài viết.

---
 
#### `TASK-S4B-05`: Chuẩn Hóa Liên Hệ Ghép Kèo: Sao Chép SĐT Zalo & Bỏ Facebook
- **Thời lượng dự kiến:** 1.5 giờ.
- **Mục tiêu nghiệp vụ:**
  1. Loại bỏ toàn bộ trường và giao diện liên quan đến Facebook (do thực tế người chơi phong trào không dùng link FB cá nhân trên web bóng đá).
  2. Không dùng link điều hướng Zalo (`https://zalo.me/...`) do cơ chế bảo mật của Zalo chặn dẫn link ngoài; thay bằng tính năng hiển thị SĐT Zalo kèm nút **[📋 Copy SĐT Zalo]** tiện lợi để người dùng dán vào app Zalo tìm bạn.
- **Các file can thiệp:**
  - [`frontend/src/pages/MatchmakingPage.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/MatchmakingPage.jsx)
  - [`frontend/src/components/MatchmakingMap.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/components/MatchmakingMap.jsx)
  - [`frontend/src/pages/AdminDashboard.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/AdminDashboard.jsx)
  - [`mobile_app/lib/screens/matchmaking_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/matchmaking_screen.dart)
  - [`docs/00-system-features-catalog.md`](file:///d:/vsXanh/football-field-booking/docs/00-system-features-catalog.md)
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Form tạo bài: Bỏ ô nhập Facebook, đổi ô Zalo thành "Số Zalo (tùy chọn, mặc định lấy SĐT liên hệ)".
  - [x] Thẻ bài đăng & Popup Bản đồ: Hiển thị SĐT Zalo kèm nút `[📋 Copy SĐT Zalo]`, bấm vào sao chép vào Clipboard và báo Toast "Đã chép SĐT Zalo", không chứa thẻ `<a>` link điều hướng Zalo.
  - [x] Xóa sạch giao diện và nút Facebook trên Web và Mobile App.
  - [x] Build Frontend và kiểm thử E2E vượt qua 100%.

---

#### `TASK-S4B-06`: Ẩn Tên Ngân Hàng Thụ Hưởng & Xây Dựng Tab Cấu Hình Thanh Toán / QR Cho Admin
- **Thời lượng dự kiến:** 2 giờ.
- **Mục tiêu nghiệp vụ:**
  1. Loại bỏ tên ngân hàng cụ thể (không ghi MB, MBBank, VietinBank...) trên giao diện thanh toán khách hàng của Web và Mobile App. Chỉ giữ lại Số tài khoản, Tên chủ tài khoản, Số tiền, Cú pháp chuyển khoản và Mã QR.
  2. Tạo Tab 8 `💳 Cấu Hình Thanh Toán` trên Web Admin Dashboard cho phép Quản trị viên cập nhật linh hoạt: Tên người thụ hưởng, Số tài khoản, Mã ngân hàng backend (dùng sinh VietQR tự động), Tùy chọn ảnh mã QR tĩnh (nếu chủ sân muốn dùng ảnh QR riêng), và Lời dặn thanh toán.
- **Các file can thiệp:**
  - [`backend/config/db.js`](file:///d:/vsXanh/football-field-booking/backend/config/db.js) (Khởi tạo bảng `payment_settings`)
  - [`backend/controllers/paymentSettingsController.js`](file:///d:/vsXanh/football-field-booking/backend/controllers/paymentSettingsController.js) & [`backend/routes/paymentSettingsRoutes.js`](file:///d:/vsXanh/football-field-booking/backend/routes/paymentSettingsRoutes.js)
  - [`backend/server.js`](file:///d:/vsXanh/football-field-booking/backend/server.js)
  - [`frontend/src/components/VietQRModal.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/components/VietQRModal.jsx)
  - [`frontend/src/pages/AdminDashboard.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/AdminDashboard.jsx)
  - [`mobile_app/lib/screens/ticket_detail_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/ticket_detail_screen.dart)
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Khách hàng thanh toán trên Web & Mobile không thấy bất kỳ tên ngân hàng cụ thể nào.
  - [x] Admin có Tab 8 cấu hình đầy đủ thông tin tài khoản và ảnh QR, có khung Preview trực quan.
  - [x] Lưu cấu hình thành công vào cơ sở dữ liệu và đồng bộ tức thì ra modal thanh toán của khách hàng.
  - [x] Frontend build 0 errors, toàn bộ test suite PASS.

---

#### `TASK-S4B-07`: Bổ Sung Tải Ảnh Mã QR Từ Máy Tính Cho Admin
- **Thời lượng dự kiến:** 1 giờ.
- **Mục tiêu nghiệp vụ:** Cho phép Quản trị viên tải trực tiếp file ảnh mã QR từ máy tính cá nhân (PNG, JPG, SVG) lên hệ thống, tự động hiển thị bản xem trước và lưu trữ Base64 an toàn vào CSDL; hỗ trợ nút xóa ảnh nhanh để quay về dùng mã VietQR tự sinh.
- **Các file can thiệp:**
  - [`frontend/src/pages/AdminDashboard.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/AdminDashboard.jsx)
  - [`backend/config/db.js`](file:///d:/vsXanh/football-field-booking/backend/config/db.js)
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Tab 8 Admin có nút chọn file ảnh từ máy tính.
  - [x] Chọn file xong hiển thị Preview ngay lập tức.
  - [x] Nút xóa ảnh tùy chỉnh hoạt động tốt, quay về mã QR tự động.
  - [x] CSDL `payment_settings` lưu trữ cột `qr_image_url` dưới dạng `LONGTEXT`.

---

#### `TASK-S4B-08`: Khắc Phục Lỗi Không Lưu Được Ảnh QR Tải Lên
- **Thời lượng dự kiến:** 1 giờ.
- **Mục tiêu nghiệp vụ:** Sửa lỗi từ chối payload của Express khi tải ảnh từ máy tính lên (mặc định Express chỉ cho phép 100KB dẫn đến lỗi HTTP 413). Nâng giới hạn Express body limit lên 50MB và bổ sung cơ chế tối ưu kích thước ảnh QR tự động trên trình duyệt.
- **Các file can thiệp:**
  - [`backend/server.js`](file:///d:/vsXanh/football-field-booking/backend/server.js)
  - [`frontend/src/pages/AdminDashboard.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/AdminDashboard.jsx)
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Nâng `express.json({ limit: '50mb' })` và `express.urlencoded({ limit: '50mb' })`.
  - [x] Chọn ảnh QR dung lượng lớn từ máy tính (ảnh chụp từ điện thoại) vẫn bấm Lưu thành công 100%.
  - [x] Lưu xong F5 tải lại trang thông tin tài khoản và ảnh QR vẫn được giữ nguyên vẹn.

---

#### `TASK-S4B-09`: Tự Động Ghi Nội Dung & Số Tiền Từng Đơn Vào Mã QR
- **Thời lượng dự kiến:** 1.5 giờ.
- **Mục tiêu nghiệp vụ:** Đảm bảo khi khách hàng mở App ngân hàng quét mã QR, ứng dụng ngân hàng tự động điền sẵn 100% cả Số tiền lẫn Cú pháp chuyển khoản của chính đơn đó (VD: `BOOKING 105`); Admin có thể cấu hình mẫu cú pháp (Template) theo ý muốn.
- **Các file can thiệp:**
  - [`backend/config/db.js`](file:///d:/vsXanh/football-field-booking/backend/config/db.js)
  - [`backend/controllers/paymentSettingsController.js`](file:///d:/vsXanh/football-field-booking/backend/controllers/paymentSettingsController.js)
  - [`frontend/src/components/VietQRModal.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/components/VietQRModal.jsx)
  - [`frontend/src/pages/AdminDashboard.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/AdminDashboard.jsx)
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Khách quét mã QR bằng App ngân hàng bất kỳ: Số tiền và Nội dung đơn tự động hiển thị đầy đủ, không cần gõ tay.
  - [x] Tab 8 Admin có ô cấu hình "Mẫu Cú Pháp Nội Dung Chuyển Khoản" (mặc định: `BOOKING {id}`).
  - [x] Làm rõ sự khác biệt giữa Chế độ QR Động (tự điền nội dung từng đơn) và Chế độ Ảnh Tĩnh Tải Lên.

---

#### `TASK-S4B-10`: Chuẩn Hóa Nhãn Thanh Toán Khách Hàng: Chỉ Hiển Thị "Chuyển Khoản"
- **Thời lượng dự kiến:** 0.5 giờ.
- **Mục tiêu nghiệp vụ:** Loại bỏ hoàn toàn nhãn thương hiệu "VietQR" khỏi tầm nhìn của khách hàng, chuyển sang hiển thị thuần túy "Chuyển Khoản" trên cả Web và Mobile App.
- **Các file can thiệp:**
  - [`frontend/src/pages/CustomerHistoryPage.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/CustomerHistoryPage.jsx)
  - [`mobile_app/lib/screens/ticket_detail_screen.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/screens/ticket_detail_screen.dart)
  - [`frontend/src/pages/StaffDashboard.jsx`](file:///d:/vsXanh/football-field-booking/frontend/src/pages/StaffDashboard.jsx)
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [x] Khách hàng xem lịch sử đơn đặt sân: Nút hiển thị là `💳 Chuyển Khoản`.
  - [x] Khách hàng mở modal chi tiết đơn: Nút thanh toán hiển thị là `💳 Chuyển Khoản`.
  - [x] Khách hàng trên Mobile App: Nút mở mã QR trên vé đổi thành `CHUYỂN KHOẢN`.
  - [x] Bàn lễ tân nhân viên: Nút mở mã thu tiền đổi thành `💳 Mã QR Chuyển Khoản`.
  - [x] Kiểm thử: Frontend build 0 lỗi, 42/42 tests tự động PASS 100%.

---

### 📊 HẠNG MỤC MỞ RỘNG (PLANNED — CHỜ TRIỂN KHAI)

#### `TASK-CUST-STATS-01` (`ST-30`): Khu Vực Thống Kê Cá Nhân Khách Hàng (Số Trận Đã Đá, Tổng Tiền Đã Tiêu & Bộ Lọc Thời Gian — Web & Mobile App)
- **Trạng thái:** `[x] IMPLEMENTED (Web build PASS, Mobile chờ test máy thật)` (triển khai ngày 30/11/2026).
- **Mục tiêu nghiệp vụ:** Giúp khách hàng theo dõi số trận đã đá, tổng chi tiêu (tách tiền sân & dịch vụ), tổng giờ thi đấu theo từng mốc thời gian và đối chiếu với tiến trình thăng hạng hội viên 4 bậc.
- **Phạm vi triển khai:**
  - **Web Khách Hàng (`frontend/src/pages/CustomerHistoryPage.jsx`):** Bổ sung thanh bộ lọc thời gian (`Tất cả`, `Tuần này`, `Tháng này`, `Tháng trước`, `Năm nay`, `Tùy chọn Từ ngày – Đến ngày`) và cụm thẻ KPI (*Số trận đã đá*, *Tổng tiền đã tiêu* kèm tách *Tiền sân / Dịch vụ*, *Tổng giờ thi đấu*) đồng bộ với danh sách đơn bên dưới.
  - **Mobile App (`mobile_app/lib/screens/my_bookings_screen.dart` & `main_tab_screen.dart`):** Bổ sung khối Thống Kê Cá Nhân kèm thanh chip lọc thời gian & `DateRangePicker` ngay đầu tab *Vé Của Tôi* (kèm lối tắt xem nhanh từ tab *Tài Khoản*).
  - **Quy tắc tính toán:** Chỉ đếm trận `checked_in` / `completed` vào *Số trận đã đá* (khớp quy tắc thăng hạng hội viên); không tính đơn `cancelled` vào *Tổng tiền đã tiêu*.
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [ ] Đổi bộ lọc thời gian trên cả Web và Mobile App: các thẻ KPI và danh sách đơn bên dưới cập nhật tức thì, khớp 100% dữ liệu thực tế.
  - [ ] Hiển thị rõ chi tiết `Tiền sân` + `Dịch vụ` trong *Tổng tiền đã tiêu*, và không tính đơn đã hủy.

---

### 📦 SPRINT 5: DOCKER HÓA, ĐÓNG GÓI RELEASE & KỊCH BẢN BÀN GIAO (ƯU TIÊN P0)

#### `TASK-S5-01`: Xây Dựng Cấu Hình Docker Compose Cho Web & Backend
- **Thời lượng dự kiến:** 3 giờ.
- **Mục tiêu nghiệp vụ:** Cung cấp giải pháp triển khai 1-chạm (One-click deployment) bằng Docker cho người tiếp nhận dự án mà không cần cài đặt lẻ tẻ XAMPP hay Node.js.
- **Các file cần tạo mới:**
  - `docker-compose.yml` (kết nối MySQL 8.0, Backend Express, Frontend Nginx).
  - `backend/Dockerfile` & `frontend/Dockerfile`.
  - `frontend/nginx.conf`.
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [ ] Lệnh `docker-compose up -d` khởi chạy thành công cả 3 container.
  - [ ] Truy cập web tại cổng `80` và API tại cổng `5000` thông suốt.

---

#### `TASK-S5-02`: Đóng Gói Ứng Dụng Di Động Android Release APK
- **Thời lượng dự kiến:** 2 giờ.
- **Mục tiêu nghiệp vụ:** Biên dịch ứng dụng Flutter thành file cài đặt độc lập `app-release.apk` có thể copy và cài đặt trực tiếp lên điện thoại thật hoặc máy ảo để thuyết trình.
- **Lệnh thực thi & hướng dẫn:**
  - `mobile_app/android/app/build.gradle` tối ưu release.
  - Hướng dẫn lệnh build APK và cài đặt qua ADB.
- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  - [ ] Cấu hình Gradle và asset release hoàn chỉnh.
  - [ ] Ứng dụng kết nối thông suốt với Backend qua IP mạng LAN.

---

#### `TASK-S5-03`: Soạn Thảo Kịch Bản Thuyết Trình & Hướng Dẫn Bàn Giao (Demo Script) — ✅ HOÀN TẤT (30/11/2026)
- **Thời lượng dự kiến:** 2 giờ.
- **Mục tiêu nghiệp vụ:** Lập tài liệu kịch bản demo 4 màn hình song song giúp người bảo vệ đồ án/chủ nhiệm dự án trình diễn ấn tượng nhất.
- **File tạo mới:**
  - [`docs/05-demo-and-handover-script.md`](file:///d:/vsXanh/football-field-booking/docs/05-demo-and-handover-script.md).
- **Nội dung kịch bản:**
  1. *Khách hàng (Mobile App):* Đặt sân ca tối Thứ 7 kèm nước uống $\rightarrow$ Hệ thống tính tiền có hệ số giờ vàng $\rightarrow$ Nhận vé QR & quét VietQR.
  2. *Lễ tân (Web Staff):* Nhận event real-time đổi màu slot $\rightarrow$ Duyệt đơn $\rightarrow$ Dùng webcam quét mã QR check-in $\rightarrow$ Thêm nước giải khát vào hóa đơn $\rightarrow$ Bấm Gia hạn hiệp phụ +30p thành công.
  3. *Chủ bài (Sàn Ghép Trận):* Tạo kèo tìm đối thủ cưa tiền 50/50 $\rightarrow$ Khách đội bạn bấm 1-chạm gọi điện và chat Zalo chốt kèo.
  4. *Chủ sân (Admin Web & Mobile):* Xem biểu đồ doanh thu tự động nhảy số theo thời gian thực.
  5. *Ma trận tài khoản mẫu & Checklist bàn giao source code.*
