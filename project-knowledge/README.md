# Project Knowledge Base (`project-knowledge/`)

> **Tên dự án:** Hệ Thống Quản Lý & Đặt Sân Bóng Đá Đa Nền Tảng (`football-field-booking`)  
> **Loại dự án:** Full-Stack Multi-Platform Software (Node.js/Express + MySQL + Socket.io, React/Vite Web SPA, Flutter Mobile App)  
> **Ngày cập nhật gần nhất:** 2026-12-04  
> **KB Version:** `1.40` (UPDATE SCAN)

---

## 1. Cấu Trúc Thư Mục Tri Thức & Cách Sử Dụng

Thư mục `project-knowledge/` là **Single-Source-of-Truth** (nguồn sự thật duy nhất) dựa trên bằng chứng mã nguồn và tài liệu dự án:

1. **[`PROJECT_INVENTORY.md`](./PROJECT_INVENTORY.md):** Trả lời câu hỏi *"Dự án hiện đang có những gì?"* — liệt kê 22 nhóm thành phần (`INV-001`..`INV-022`) gồm Backend API routes, Database, Socket.io, Frontend Web, Mobile App, QA Scripts và Release Packaging.
2. **[`PROJECT_BACKLOG.md`](./PROJECT_BACKLOG.md):** Trả lời câu hỏi *"Phải làm những gì?"* — hợp nhất 87 đầu việc (`TASK-001`..`TASK-087`) từ `TASKS.md`, `docs/03-roadmap-tasks.md`, `ui-redesign-map/*` và `Guide/todo.md`, giữ nguyên ID gốc và ghi rõ các khoảng trống (`Gaps`).
3. **[`PROJECT_PROGRESS.md`](./PROJECT_PROGRESS.md):** Trả lời câu hỏi *"Dự án đã đi đến đâu?"* — thống kê số lượng đếm trực tiếp từ Backlog, công thức phần trăm, danh sách mâu thuẫn (`Discrepancies`), rủi ro và hành động tiếp theo.
4. **[`README.md`](./README.md):** Tài liệu này — siêu dữ liệu, nguồn đã phân tích, giới hạn phân tích và bảng chú giải mã trạng thái.

---

## 2. Nguồn Dữ Liệu Đã Phân Tích (Analyzed Sources)

| Nhóm nguồn | Tệp / Lệnh đã đọc | Phương pháp đọc | Trạng thái |
| :--- | :--- | :--- | :--- |
| Manifests | `backend/package.json`, `frontend/package.json`, `mobile_app/pubspec.yaml` | Đọc trực tiếp (`read_file`) | Read |
| Backend Core & Routes | `backend/server.js`, `backend/socket.js` (L1–120), `backend/config/db.js`, `backend/routes/*.js` (6 files) | Đọc trực tiếp (`read_file`) | Read |
| Frontend Core | `frontend/src/App.jsx`, `frontend/src/api/axiosClient.js`, `frontend/src/context/SocketContext.jsx`, `frontend/vite.config.js` | Đọc trực tiếp (`read_file`) | Read |
| Mobile Core & Screens | `mobile_app/lib/main.dart`, `mobile_app/lib/screens/admin_qr_scanner_screen.dart` (L1–60) | Đọc trực tiếp (`read_file`) | Read |
| Database Schema | `Guide/football_booking_db.sql` (trích xuất `CREATE TABLE`) | Grep (`Select-String`) | Read |
| Roadmaps & Backlogs | `TASKS.md` (toàn văn), `docs/03-roadmap-tasks.md` (toàn văn), `docs/01-current-state-and-mvp.md`, `ui-redesign-map/04-IMPLEMENTATION-ROADMAP.md`, `ui-redesign-map/07-MOBILE-APP-ROADMAP.md`, `Guide/todo.md` (L1–150) | Đọc trực tiếp (`read_file`) | Read |
| Git & Workspace Tree | `git status --short`, `git log -n 30`, liệt kê cây thư mục `backend/`, `frontend/src/`, `mobile_app/lib/`, `docs/`, `Guide/`, `scripts/`, `ui-redesign-map/` | Read-only shell commands | Read |

---

## 3. Nguồn Không Truy Cập / Không Ghi Nội Dung (Inaccessible & Excluded Sources)

- **Tài liệu tham chiếu của Skill không tồn tại:** `.antigravity/skills/universal-project-knowledge-manager/references/templates.md` và `references/project-types.md` không có trong thư mục skill; cấu trúc 4 file KB được tạo trực tiếp theo đúng quy chuẩn trong `SKILL.md`.
- **Tệp bí mật / môi trường (Excluded by Security Rule):** `backend/.env`, `frontend/.env`, `mobile_app/assets/env/.env` chỉ được xác nhận tồn tại, **tuyệt đối không sao chép giá trị credentials/tokens/URLs** vào KB.
- **Thư mục bỏ qua khi quét:** `node_modules/`, `backend/node_modules/`, `frontend/node_modules/`, `frontend/dist/`, `.git/`, `mobile_app/build/`, `mobile_app/.dart_tool/`, và mã boilerplate native (`android/`, `ios/`, `windows/`, `linux/`, `macos/`).

---

## 4. Nội Dung Chưa Được Kiểm Chứng Trực Tiếp (Unverified Content)

1. **Thực thi bộ test tự động (`scripts/test_*.js`):** Không chạy lại MySQL/Backend server và 12 script test trong phiên INITIAL SCAN này; kết quả `42/42 PASS` và `22/22 E2E PASS` được trích dẫn từ `ui-redesign-map/04-IMPLEMENTATION-ROADMAP.md:84-85` và `TASKS.md:329`.
2. **Runtime Mobile App trên điện thoại thật:** Chưa chạy `flutter analyze` hoặc `flutter build apk` sau 6 file mobile vừa chỉnh sửa cục bộ (chưa commit).
3. **Các tài liệu chưa đọc toàn văn (chỉ xác nhận tồn tại):** `CONTRACT.md`, `HUONG_DAN_CAI_DAT.txt`, `docs/00-system-features-catalog.md`, `docs/02-architecture.md`, `docs/04-web-e2e-testing-checklist.md`, `Guide/Document.md`, `Guide/map.md`, `ui-redesign-map/00..03,05,06*.md`.

---

## 5. Thay Đổi Trong Bản Cập Nhật Này (Changes in v1.40)
- **2026-12-04 (v1.40 — UPDATE SCAN):**
  - Bổ sung `TASK-128` (`ST-41` Full-Stack `NEEDS_VERIFICATION`): nâng cấp **Sàn Ghép Trận Minh Bạch** (số lượng tuyển quân tăng/giảm, bảng `match_participants` lưu thông tin tham gia, Điểm Uy Tín `100`, Cọc tiền tham gia & xác nhận cọc trên Backend, Web & Mobile App).
  - Tổng Backlog: **128** (`100 COMPLETED`, `26 NEEDS_VERIFICATION`, `2 PLANNED`, `0 CONFLICTED`).
- **2026-12-04 (v1.39 — UPDATE SCAN):**
  - Bổ sung `TASK-127` (`ST-40` Web UI `COMPLETED`): nâng cấp đồng bộ toàn bộ Biểu Mẫu (Modal) trên Web với lớp phủ tối + `backdrop-filter: blur(6px)`, đổ bóng 3 lớp tách nền và bố cục 2 cột rộng (`920px`) không thanh kéo.
  - Tổng Backlog: **127** (`100 COMPLETED`, `25 NEEDS_VERIFICATION`, `2 PLANNED`, `0 CONFLICTED`).
- **2026-12-04 (v1.38 — UPDATE SCAN):**
  - Bổ sung `TASK-126` (`ST-39` Full-Stack `NEEDS_VERIFICATION`): cấu hình động **Giờ hoạt động của sân (`open_time` → `close_time`, xuyên suốt không nghỉ trưa)** tại Tab `⏰ Hệ Số Khung Giờ` trên Web Admin, tự đồng bộ Backend, Web Đặt Sân, Lễ Tân và Mobile App.
  - Tổng Backlog: **126** (`99 COMPLETED`, `25 NEEDS_VERIFICATION`, `2 PLANNED`, `0 CONFLICTED`).
- **2026-12-04 (v1.37 — UPDATE SCAN):**
  - Bổ sung `TASK-125` (`ST-38` Full-Stack `NEEDS_VERIFICATION`): tính năng **Admin Thông Báo Sự Kiện Lên Web & Mobile App** (`events` MySQL, `/api/events`, Socket.io `events:updated`, Tab `📢 Sự Kiện` trên Web Admin, Banner + Modal/BottomSheet chi tiết trên Web `HomePage` & Mobile `HomeScreen`).
  - Tổng Backlog: **125** (`99 COMPLETED`, `24 NEEDS_VERIFICATION`, `2 PLANNED`, `0 CONFLICTED`).
- **2026-12-01 (v1.36 — UPDATE SCAN):**
  - Bổ sung `TASK-124` (`ST-37` Backend + Web Admin `COMPLETED`): thêm Tab riêng **`💰 Doanh Thu`** (`AdminRevenueDetailPanel.jsx`) trên Web Admin kèm tách Tiền sân vs Dịch vụ, đối chiếu Đã thu/Cọc/Chưa thu/Hủy, bảng doanh thu theo sân & theo dịch vụ bán ra, tổng hợp Ngày/Tháng và Xuất Excel (CSV).
  - Tổng Backlog: **124** (`99 COMPLETED`, `23 NEEDS_VERIFICATION`, `2 PLANNED`, `0 CONFLICTED`).
- **2026-12-01 (v1.35 — UPDATE SCAN):**
  - Bổ sung `TASK-123` (`ST-36` Backend + Mobile `NEEDS_VERIFICATION`): thêm màn hình **Thống Kê Cá Nhân (`CustomerStatsScreen`)** mở từ trang Vé Của Tôi (Tổng trận, Tổng giờ, Hay đá sân nào, Dịch vụ đã thêm + nâng cấp `GET /api/bookings/my` trả kèm mảng `services`).
  - Tổng Backlog: **123** (`98 COMPLETED`, `23 NEEDS_VERIFICATION`, `2 PLANNED`, `0 CONFLICTED`).
- **2026-12-01 (v1.34 — UPDATE SCAN):**
  - Bổ sung `TASK-122` (`ST-35` Web Staff `COMPLETED`): sửa lỗi không mở được Chi tiết đơn sau khi lọc/xem toàn bộ đơn trên Lịch Trực Ban (`StaffDashboard.jsx` gọi `GET /bookings/:id` thay vì lọc theo `selectedDate`) + gắn thêm nút `🔄 Đổi Giờ` cho Staff.
  - Tổng Backlog: **122** (`98 COMPLETED`, `22 NEEDS_VERIFICATION`, `2 PLANNED`, `0 CONFLICTED`).
- **2026-12-01 (v1.33 — UPDATE SCAN):**
  - Bổ sung `TASK-121` (`ST-34` Full-Stack `NEEDS_VERIFICATION`): triển khai tính năng **Admin/Staff Chuyển Đổi Giờ/Sân Đã Đặt Kèm Ưu Đãi Đền Bù & Thông Báo Khách Hàng** (`PATCH /api/bookings/:id/reschedule`, `GET/PATCH /api/bookings/notifications/*`, `RescheduleBookingModal.jsx`, Banner thông báo real-time `booking:rescheduled` trên Web Khách & Mobile App).
  - Tổng Backlog: **121** (`97 COMPLETED`, `22 NEEDS_VERIFICATION`, `2 PLANNED`, `0 CONFLICTED`).
- **2026-12-01 (v1.32 — UPDATE SCAN):**
  - Bổ sung `TASK-120` (`ST-33` Backend + Web `COMPLETED`): khắc phục triệt để lỗi `read ECONNRESET` khi tạo/sửa sân kèm ảnh lớn (`db.js` KeepAlive + `max_allowed_packet=64MB`, `pitchController.js` giới hạn Base64 `<= 500KB` + rollback an toàn, `AdminDashboard.jsx` nén ảnh Canvas).
  - Tổng Backlog: **120** (`97 COMPLETED`, `21 NEEDS_VERIFICATION`, `2 PLANNED`, `0 CONFLICTED`).
- **2026-12-01 (v1.31 — UPDATE SCAN):**
  - Bổ sung `TASK-119` (`ST-32` Full-Stack `NEEDS_VERIFICATION`): triển khai mô hình **Sân Gộp / Sân Liên Kết 2 chiều** (`pitch_links` MySQL, `pitchLinkService.js`, khóa trùng lịch & giữ chỗ Real-time Socket.io 2 chiều, lan truyền bảo trì sân con $\rightarrow$ sân gộp, giao diện tích chọn sân con khi Thêm/Sửa sân trên Web Admin & hiển thị badge liên kết trên Web/Mobile).
  - Tổng Backlog: **119** (`96 COMPLETED`, `21 NEEDS_VERIFICATION`, `2 PLANNED`, `0 CONFLICTED`).
- **2026-11-30 (v1.30 — UPDATE SCAN):**
  - Hoàn tất `TASK-074` (`PLANNED → COMPLETED`): xuất tài liệu kịch bản Demo nghiệm thu 6 màn & hướng dẫn bàn giao tại `docs/05-demo-and-handover-script.md`.
  - Tổng Backlog: **118** (`96 COMPLETED`, `20 NEEDS_VERIFICATION`, `2 PLANNED`, `0 CONFLICTED`).
- **2026-11-30 (v1.29 — UPDATE SCAN):**
  - Bổ sung `TASK-118` (`ST-31` Full-Stack `NEEDS_VERIFICATION`): nâng cấp hệ thống Hội viên 4 bậc sang tích lũy theo **Tổng chi tiêu (Sân + Dịch vụ VNĐ)**, **Thời hạn hiệu lực (`duration_days`)** và **Chỉ tiêu giữ hạng (`retain_spend`)** kèm tự gia hạn / tự hạ 1 bậc khi hết hạn (`membershipService.js`), đồng bộ trên Web Admin, Web Khách và Mobile App.
  - Tổng Backlog: **118** (`95 COMPLETED`, `20 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-30 (v1.28 — UPDATE SCAN):**
  - Triển khai hoàn tất `TASK-117` (`ST-30` / `TASK-CUST-STATS-01` $\rightarrow$ `NEEDS_VERIFICATION`): khu vực *Thống Kê Cá Nhân Khách Hàng* kèm bộ lọc thời gian (`Tất cả`, `Tuần này`, `Tháng này`, `Tháng trước`, `Năm nay`, `Tùy chọn khoảng ngày`) và chỉ số *Số trận đã đá*, *Tổng tiền đã tiêu* (tách tiền sân & dịch vụ), *Tổng giờ ra sân* trên cả Web (`CustomerHistoryPage.jsx`, `vite build` PASS) và Mobile App (`my_bookings_screen.dart`, `booking_model.dart`).
  - Tổng Backlog: **117** (`95 COMPLETED`, `19 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-30 (v1.27 — UPDATE SCAN):**
  - Bổ sung `TASK-117` (`ST-30` / `TASK-CUST-STATS-01`, `PLANNED`): thêm tính năng *Thống Kê Cá Nhân Khách Hàng (Số trận đã đá, Tổng tiền đã tiêu & Bộ lọc thời gian trên Web & Mobile App)* vào `docs/03-roadmap-tasks.md` và đặc tả `FR-21`/`ST-30`.
  - Tổng Backlog: **117** (`95 COMPLETED`, `18 NEEDS_VERIFICATION`, `4 PLANNED`, `0 CONFLICTED`).
- **2026-11-23 (v1.26 — UPDATE SCAN):**
  - Bổ sung `TASK-116` (`ST-29` Mobile `NEEDS_VERIFICATION`): đổi tên hiển thị ứng dụng Flutter sang **"Uniland Booking"** (Android `AndroidManifest.xml`, iOS `Info.plist`, `main.dart`, giữ nguyên package `name: mobile_app`), tạo ảnh icon vuông `assets/images/app_icon.png` và cấu hình sinh icon tự động qua `flutter_launcher_icons`.
  - Tổng Backlog: **116** (`95 COMPLETED`, `18 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-23 (v1.25 — UPDATE SCAN):**
  - Bổ sung `TASK-115` (`ST-28` Full-Stack Branding `NEEDS_VERIFICATION`): đồng bộ toàn bộ tên sân, tiêu đề Web/Mobile, Android `android:label`, vé điện tử và giá trị mặc định DB sang **Uniland Sport Park**.
  - Tổng Backlog: **115** (`95 COMPLETED`, `17 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-23 (v1.24 — UPDATE SCAN):**
  - Bổ sung `TASK-114` (`ST-27` Web `COMPLETED`, `vite build` 0 lỗi): thêm lớp lọc `isPostExpired(post)` trên `MatchmakingPage.jsx` ẩn triệt để các kèo đã qua ngày/giờ trên cả danh sách và bản đồ Leaflet.
  - Tổng Backlog: **114** (`95 COMPLETED`, `16 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-23 (v1.23 — UPDATE SCAN):**
  - Bổ sung `TASK-113` (`ST-26` Backend + Mobile `NEEDS_VERIFICATION`): ẩn triệt để các kèo ghép trận đã qua ngày/giờ thi đấu trên cả Backend (`matchmakingController.js` dùng ngày/giờ cục bộ cho luồng công khai) lẫn Mobile App (`_isPostExpired` trên `matchmaking_screen.dart`).
  - Tổng Backlog: **113** (`94 COMPLETED`, `16 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-23 (v1.22 — UPDATE SCAN):**
  - Bổ sung `TASK-112` (`ST-25` Full-Stack `NEEDS_VERIFICATION`): thêm bảng `venue_settings` (địa chỉ text + link Google Maps cụm sân), 4 cột thông số kỹ thuật riêng cho từng sân trên `pitches`, Panel cấu hình + form CRUD tại Tab Quản Lý Sân Web Admin và hiển thị đồng bộ trên Web & Mobile App.
  - Tổng Backlog: **112** (`94 COMPLETED`, `15 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-23 (v1.21 — UPDATE SCAN):**
  - Bổ sung `TASK-111` (`ST-24` Mobile `NEEDS_VERIFICATION`): sửa lỗi tràn viền ngang ở bảng *Thông Số Kỹ Thuật Sân* (`_buildSpecRow`) và dòng tên người đánh giá (`_buildReviewItem`) trên `pitch_detail_screen.dart`.
  - Tổng Backlog: **111** (`94 COMPLETED`, `14 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-23 (v1.20 — UPDATE SCAN):**
  - Bổ sung `TASK-110` (`ST-23` QA/Data `COMPLETED`): nâng cấp và chạy thành công `scripts/seed_demo_data.js --clean` bơm dữ liệu quy mô lớn vào MySQL (20 khách đủ 4 bậc hội viên + 2 tài khoản khóa + 2 khách sát ngưỡng tự thăng hạng, 94 đơn 30 ngày, 64 dịch vụ, 16 đánh giá, 12 kèo ghép trận GPS).
  - Tổng Backlog: **110** (`94 COMPLETED`, `13 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-23 (v1.19 — UPDATE SCAN):**
  - Bổ sung `TASK-109` (`ST-22` Full-Stack `NEEDS_VERIFICATION`): nâng cấp hệ thống Hội viên 4 bậc tự cấu hình (`membership_tiers` MySQL) cho phép Admin chỉnh sửa trực tiếp tên hạng, số trận tối thiểu & % giảm giá trên Web Admin + đồng bộ thăng hạng tự động; áp dụng giảm giá tiền sân tự động khi đặt online (Web & Mobile) và hiển thị thẻ quyền lợi + tiến trình thăng hạng real-time trên Mobile App.
  - Tổng Backlog: **109** (`93 COMPLETED`, `13 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.18 — UPDATE SCAN):**
  - Bổ sung `TASK-108` (`ST-21` Full-Stack Real-Time `NEEDS_VERIFICATION`): phát sự kiện Socket.io `customer:membership_updated` khi Admin đổi hạng hội viên trên Web Admin để Mobile App & Web Navbar tự động cập nhật tức thì + tự gọi `refreshProfile()` mỗi khi mở tab Tài khoản.
  - Tổng Backlog: **108** (`93 COMPLETED`, `12 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.17 — UPDATE SCAN):**
  - Bổ sung `TASK-107` (`ST-20` Mobile `NEEDS_VERIFICATION`): chuyển `UserModel.membershipTier` sang nullable (`String?`) + getter `normalizedMembershipTier` để sửa triệt để lỗi `type 'Null' is not a subtype of type 'String'` trên màn hình Tài khoản khi Hot Reload.
  - Tổng Backlog: **107** (`93 COMPLETED`, `11 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.16 — UPDATE SCAN):**
  - Bổ sung `TASK-106` (`ST-19` Backend + Web + Mobile `NEEDS_VERIFICATION`): trả về `membership_tier` từ `/api/auth/me`, `/api/auth/customer/login`, `/api/auth/customer/register`; thay nhãn cứng `"HỘI VIÊN THÂN THIẾT"` trên Mobile `ProfileTab` và đồng bộ Web `Navbar` theo đúng 4 hạng hội viên Web Admin (`Thường` / `🥈 Bạc` / `🥇 Vàng` / `👑 VIP`), hỗ trợ kéo xuống làm mới trên App.
  - Tổng Backlog: **106** (`93 COMPLETED`, `10 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.15 — UPDATE SCAN):**
  - Bổ sung `TASK-104` (`ST-17` Mobile `NEEDS_VERIFICATION`): khắc phục lỗi tràn giao diện ở tiêu đề Hiệu suất + badge ngày, biểu đồ 7 ngày và phần đuôi đơn chờ duyệt trên `admin_dashboard_screen.dart`.
  - Bổ sung `TASK-105` (`ST-18` Backend + Web Admin `COMPLETED`): thêm cột `membership_tier`, 4 API `/api/auth/customers/*` và Tab `👥 Khách Hàng` (Khóa/Mở khóa, Xóa an toàn, Loại hội viên Thường/Bạc/Vàng/VIP).
  - Tổng Backlog: **105** (`93 COMPLETED`, `9 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.14 — UPDATE SCAN):**
  - Bổ sung `TASK-103` (`ST-16` Mobile `NEEDS_VERIFICATION`): thay `Row` bằng `Wrap` chống tràn nút `Hủy Sân` trên `digital_pass_card.dart`, và bỏ nút `Tạo Kèo Tìm Đối` khỏi dialog đặt sân thành công trên `booking_screen.dart`.
  - Tổng Backlog: **103** (`92 COMPLETED`, `8 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.13 — UPDATE SCAN):**
  - Bổ sung `TASK-102` (`ST-15` Backend + Web Admin `COMPLETED`): cho phép Admin cấp tài khoản quyền `admin` hoặc `staff` tại mục Cấp Tài Khoản Mới (`authController.js`, `AdminDashboard.jsx`), hiển thị badge vai trò và chặn xóa `admin` gốc / chính mình.
  - Tổng Backlog: **102** (`92 COMPLETED`, `7 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.12 — UPDATE SCAN):**
  - Bổ sung `TASK-101` (`ST-14` Mobile `NEEDS_VERIFICATION`): bấm vào icon lịch trên màn hình Đặt Sân (`booking_screen.dart`) mở `DatePicker` chọn ngày (tới 90 ngày), tự động nhả slot cũ, đổi phòng Socket.io và tải lại ma trận giờ trống.
  - Tổng Backlog: **101** (`91 COMPLETED`, `7 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.11 — UPDATE SCAN):**
  - Bổ sung `TASK-100` (`ST-13` Web `COMPLETED`, `vite build` 0 lỗi): hiệu ứng micro-interaction nhẹ chuẩn Swiss cho thanh Navigation Bar (`Navbar.jsx` & `App.css`).
  - Ghi nhận script bơm dữ liệu mẫu 1-click `scripts/seed_demo_data.js` (`INV-020`, đã chạy thành công vào MySQL).
  - Tổng Backlog: **100** (`91 COMPLETED`, `6 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.10 — UPDATE SCAN):**
  - Bổ sung `TASK-099` (`ST-12` Mobile `NEEDS_VERIFICATION`): thêm `<queries>` (`https`/`http`/`geo`/`tel`) vào `AndroidManifest.xml`, nâng cấp `_openGoogleMaps` mở link Google Maps mượt trên Android 11+, và đổi nhãn dưới mã QR chi tiết đơn thành `"Mã QR check-in vào sân"`.
  - Tổng Backlog: **99** (`90 COMPLETED`, `6 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.9 — UPDATE SCAN):**
  - Bổ sung `TASK-097` (`ST-10` Web `COMPLETED`, `vite build` 0 lỗi) & `TASK-098` (`ST-11` Mobile `NEEDS_VERIFICATION`): đồng bộ Form Đăng Kèo Ghép Trận giữa Web (thêm chọn Lịch & Khung giờ) và Mobile App (chọn 4 Loại sân, DatePicker/TimePicker, Link Google Maps sân & mở bản đồ trên card).
  - Tổng Backlog: **98** (`90 COMPLETED`, `5 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.8 — UPDATE SCAN):**
  - Bổ sung `TASK-096` (`ST-09`): tối ưu UI & logic Match Card trên Mobile App (`matchmaking_screen.dart`, `match_post_model.dart`) — ngày `DD/MM/YYYY` ẩn Calendar icon khi ngày rỗng, khử trùng lặp tiêu đề, chuẩn hóa định dạng văn bản & nhãn tiếng Việt.
  - Tổng Backlog: **96** (`89 COMPLETED`, `4 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.7 — UPDATE SCAN):**
  - Ghi nhận tinh gọn triệt để kết nối Backend trên Mobile App (`mobile_app/lib/core/constants.dart`, `mobile_app/lib/widgets/app_image.dart`, `mobile_app/assets/env/.env` — chỉ giữ 1 biến `API_BASE_URL` duy nhất, đồng bộ mô hình với Frontend Web).
  - Tổng Backlog giữ ổn định: **95** (`89 COMPLETED`, `3 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.6 — UPDATE SCAN):**
  - Bổ sung `TASK-095` (`ST-08`): nâng cấp `ApiConstants` (`mobile_app/lib/core/constants.dart`) xác thực URL bằng `Uri.tryParse` (phải có `host` không rỗng), xử lý chuỗi rỗng cho `LAN_IP`/`BACKEND_PORT` và gỡ dòng `API_BASE_URL` thiếu host trong `mobile_app/assets/env/.env`.
  - Tổng Backlog: **95** (`89 COMPLETED`, `3 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.5 — UPDATE SCAN):**
  - Bổ sung `TASK-094` (`ST-07`): sửa lỗi biên dịch `flutter run` (undefined getter `_booking` tại `ticket_detail_screen.dart:1157-1158`) sang dùng `_detailData` / `widget.initialBooking`.
  - Chuẩn hóa 2 nút thanh toán còn lại trên `CustomerHistoryPage.jsx` thành `💳 Chuyển Khoản` (`vite build` PASS).
  - Tổng Backlog: **94** (`89 COMPLETED`, `2 NEEDS_VERIFICATION`, `3 PLANNED`, `0 CONFLICTED`).
- **2026-11-19 (v1.4 — UPDATE SCAN):**
  - Bổ sung 6 đầu việc mới (`TASK-088`..`TASK-093`) từ đặc tả `docs/specs/FEATURE_SPEC_pre-release-ui-and-sync-fixes.md` (tổng Backlog: `87 → 93`).
  - Xác nhận 5 đầu việc Web (`TASK-088`..`TASK-091`, `TASK-093`) đạt `COMPLETED` (`vite build` 0 lỗi, 3.59s), bao gồm sửa triệt để cột Phân Loại trên cả `AdminDashboard.jsx` và `HomePage.jsx`.
  - Ghi nhận `TASK-092` (`ST-05` — đồng bộ Cấu hình Thanh toán & QR trên Mobile App) ở trạng thái `NEEDS_VERIFICATION` chờ test trực tiếp trên máy thật.
- **2026-11-19 (v1.3 — UPDATE SCAN):**
  - Chốt phạm vi `TASK-058` (`INV-018`): không cài `mobile_scanner`, chuyển từ `PARTIAL` $\rightarrow$ `COMPLETED` (`84/87 = 96.6%`).
  - Tạm hoãn Phase 22 (`TASK-072..074`, `INV-022`) sang trạng thái `PLANNED` chờ người dùng kiểm thử ổn định.
  - Lưu 2 commit mốc an toàn trên nhánh `main` (không push, loại trừ `mobile_app/assets/env/.env`).
- **2026-11-19 (v1.2 — UPDATE SCAN):**
  - Tổ chức lại thư mục dự án theo Phương án 1: chuyển `CONTRACT.md`, `TASKS.md`, `HUONG_DAN_CAI_DAT.txt` và `ui-redesign-map/` (đổi tên `ui-redesign-3.0/`) vào `docs/`; chuyển `football_booking_db.sql` vào `backend/database/`; xóa thư mục `Guide/` và `ui-redesign-map/` ở root.
  - Cập nhật đường dẫn tham chiếu trong `docs/01-current-state-and-mvp.md` và toàn bộ 4 file `project-knowledge/`.
- **2026-11-19 (v1.1 — UPDATE SCAN):**
  - Đã xóa 7 file tài liệu nháp cũ trong `Guide/` (`todo.md`, `Document.md`, `map.md`, `t_i_li_u_c_u_tr_c_roles_screens.md`, `huongdancau.txt`, `kịch bản chức năng ghép trận.txt`, `vị trí chức năng.txt`), giữ nguyên `Guide/football_booking_db.sql`.
  - Đồng bộ `CONTRACT.md` (v2.1.0), `TASKS.md`, `docs/01-current-state-and-mvp.md` và `docs/03-roadmap-tasks.md`.
  - Giảm số mục `CONFLICTED` trong `PROJECT_BACKLOG.md` từ 9 xuống **0** (`87/87 CONFIRMED`).
- **2026-11-19 (v1.0 — INITIAL SCAN):** Khởi tạo toàn bộ 4 tệp Knowledge Base lần đầu (`PROJECT_INVENTORY.md`, `PROJECT_BACKLOG.md`, `PROJECT_PROGRESS.md`, `README.md`) với 22 mục kiểm kê, 87 đầu việc hợp nhất và 5 sai lệch tài liệu/mã nguồn được phát hiện.

---

## 6. Giới Hạn Phân Tích (Limits of Analysis)
- Phân tích tập trung vào cấu trúc tổng thể, manifests, toàn bộ backend API routes, lược đồ DB, các tệp roadmap/backlog chính và mẫu kiểm tra điểm nóng (`admin_qr_scanner_screen.dart`). Không đọc từng dòng toàn bộ các trang React/Flutter lớn (ví dụ `AdminDashboard.jsx` > 3600 dòng, `StaffDashboard.jsx` > 2700 dòng).

---

## 7. Bảng Chú Giải Trạng Thái & Độ Tin Cậy (Status & Confidence Legend)

### Status Codes
- `COMPLETED`: Hoàn thành và có bằng chứng rõ ràng (tài liệu chính thức đánh dấu xong kèm mã nguồn/kết quả test).
- `IN_PROGRESS`: Đang triển khai dở dang.
- `PARTIAL`: Có một phần chức năng/giao diện nhưng thiếu thành phần cốt lõi so với đặc tả.
- `PLANNED`: Đã có kế hoạch nhưng chưa bắt đầu.
- `NOT_STARTED`: Đầu việc trong backlog chưa thực hiện.
- `BLOCKED`: Đang bị chặn bởi yếu tố kỹ thuật hoặc phụ thuộc ngoài.
- `NEEDS_VERIFICATION`: Mã nguồn tồn tại nhưng chưa có bằng chứng chạy kiểm thử sau lần sửa mới nhất.
- `UNKNOWN`: Không đủ thông tin xác định.
- `CANCELLED`: Đã hủy theo xác nhận từ nguồn chính thức.

### Confidence Codes
- `CONFIRMED`: Có bằng chứng trực tiếp từ mã nguồn, git commit hoặc tài liệu nhất quán.
- `INFERRED`: Suy luận hợp lý từ ngữ cảnh nhưng chưa xác nhận chính thức.
- `PROPOSED`: Đề xuất/nhận định thêm của AI (không phải dữ liệu gốc của dự án).
- `CONFLICTED`: Các nguồn dữ liệu (hoặc tài liệu vs mã nguồn) mâu thuẫn nhau — cần người phụ trách quyết định.
- `UNKNOWN`: Chưa đủ căn cứ đánh giá.
