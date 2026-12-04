# Báo Cáo Kỹ Thuật Toàn Diện — Hệ Thống Quản Lý & Đặt Sân Bóng Mini (Football Field Booking System)

> **Phạm vi phân tích:** Toàn bộ mã nguồn workspace `football-field-booking` (`backend/`, `frontend/`, `mobile_app/`, `scripts/`, `docs/`, `project-knowledge/`).  
> **Phương pháp:** Trích xuất dựa trên bằng chứng trực tiếp từ cấu trúc thư mục, tệp khai báo phụ thuộc (`package.json`, `pubspec.yaml`), lược đồ cơ sở dữ liệu (`football_booking_db.sql`, `config/db.js`) và mã nguồn thực thi.

---

## 1. Tổng Quan Dự Án & Cấu Trúc Monorepo Đa Nền Tảng

Dự án là một **hệ sinh thái quản lý và đặt sân bóng đá mini đa nền tảng (Full-Stack Cross-Platform)** gồm 3 ứng dụng chính dùng chung một lõi Backend API & Realtime Server:

```text
football-field-booking/
├── backend/              # RESTful API + WebSocket Server (Node.js / Express / Socket.IO / MySQL)
│   ├── config/           # Connection Pool + Auto-Migration DDL & Seed mặc định
│   ├── controllers/      # 6 Controller xử lý nghiệp vụ chính
│   ├── database/         # SQL Dump khởi tạo lược đồ MySQL/MariaDB
│   ├── middlewares/      # Xác thực JWT, phân quyền RBAC, upload ảnh Multer
│   ├── routes/           # 6 nhóm định tuyến REST API
│   ├── services/         # Membership Engine (4 bậc), Pitch Link Service (Sân gộp 2 chiều)
│   └── uploads/          # Lưu trữ tệp ảnh tĩnh (fallback kết hợp Base64)
├── frontend/             # Web Application SPA (React 18 + Vite 5) cho Khách hàng, Staff & Admin
│   └── src/
│       ├── api/          # Axios Client với Dual-Token Request Interceptor
│       ├── components/   # Modals (VietQR, QR Camera, Reschedule, Extend), Leaflet Map, Swiss UI
│       ├── context/      # SocketContext (Realtime), ConfirmContext (Modal/Toast Promise)
│       └── pages/        # 8 trang (Home, Booking, Matchmaking, History, Login, Staff, Admin...)
├── mobile_app/           # Ứng dụng di động đa nền tảng (Flutter / Dart 3) — Android, iOS, Desktop/Web
│   └── lib/
│       ├── core/         # Dio Singleton Client, SocketService, Env Constants, Design Tokens
│       ├── models/       # 4 Data Models (User, Pitch, Booking, MatchPost)
│       ├── providers/    # State Management (Provider / ChangeNotifier) + Offline Ticket Cache
│       ├── screens/      # 16 màn hình (Khách hàng, Ghép trận, Vé điện tử QR, Quản trị/Quét QR)
│       └── widgets/      # Swiss UI Components, DigitalPassCard, AppImage (Base64 + Network)
├── scripts/              # 14 script kiểm thử tự động (Concurrency, E2E CDP Chrome, Socket, Stress) & Seed/Migration
├── docs/                 # Tài liệu kiến trúc, hợp đồng API, Design System UI 3.0 & Spec
└── project-knowledge/    # Cơ sở tri thức dự án (Inventory, Backlog, Progress)
```

---

## 2. Bảng Phân Loại Công Nghệ & Thư Viện (Tech Stack Inventory)

| Tầng / Lĩnh Vực (Layer / Domain) | Công Nghệ / Thư Viện (Phiên Bản) | Vai Trò Thực Tế Trong Dự Án |
| :--- | :--- | :--- |
| **Backend Runtime & Framework** | **Node.js** (CommonJS) & **Express** `^4.19.2` | Xây dựng REST API trung tâm phục vụ đồng thời Web App và Mobile App; quản lý middleware pipeline và static assets (`/uploads`). |
| **Database & Driver** | **MySQL / MariaDB** (InnoDB, `utf8mb4_unicode_ci`) & **mysql2** `^3.10.1` (`mysql2/promise`) | Lưu trữ dữ liệu quan hệ với 17+ bảng; sử dụng Promise-based Connection Pool (`connectionLimit: 10`), transaction ACID và khóa hàng `FOR UPDATE`. |
| **Authentication & Security** | **jsonwebtoken** `^9.0.2`, **bcryptjs** `^2.4.3`, **cors** `^2.8.5`, **dotenv** `^16.4.5` | Xác thực stateless bằng JWT Bearer Token (hạn 7 ngày cho Admin/Staff, 30 ngày cho Customer); băm mật khẩu 1 chiều bằng bcrypt (salt 10 rounds); phân quyền RBAC (`admin`, `staff`, `customer`). |
| **File Upload & Media** | **multer** `^2.4.0` + Express JSON/URL-encoded `50mb` | Tiếp nhận file ảnh (`diskStorage`, lọc `image/*`, giới hạn `5MB/file`) kết hợp hỗ trợ lưu trữ ảnh Base64 (`LONGTEXT`) xuyên suốt DB cho khả năng đồng bộ đa thiết bị. |
| **Realtime Communication** | **socket.io** `^4.8.4` (Server), **socket.io-client** `^4.8.4` (Web & Tests), **socket_io_client** `^3.0.2` (Flutter) | Đồng bộ trạng thái ma trận sân theo thời gian thực: giữ chỗ tạm 5 phút (TTL), khóa sân khi đặt/gia hạn/đổi lịch, đồng bộ check-in, bảo trì sân, kèo ghép trận và cập nhật hạng hội viên tức thì. |
| **Frontend Web Core** | **React** `^18.3.1`, **React DOM** `^18.3.1`, **Vite** `^5.3.1`, **@vitejs/plugin-react** `^4.3.1` | Xây dựng Single Page Application (SPA) với tốc độ HMR nhanh và đóng gói production bundle nhẹ (`frontend/dist`). |
| **Frontend Routing & HTTP** | **react-router-dom** `^6.24.1`, **axios** `^1.7.2` | Điều hướng SPA phía client kèm `ProtectedRoute` phân quyền; gọi API qua `axiosClient` với interceptor tự động chọn token ngữ cảnh (`customer_token` vs `token`). |
| **Frontend State Management** | **React Context API** (`SocketContext`, `ConfirmContext`) & React Hooks | Quản lý vòng đời kết nối WebSocket toàn cục và hệ thống Confirm Dialog / Alert / Toast notification dựa trên `Promise` không dùng `window.alert/confirm`. |
| **Web QR Code & Camera Scan** | **qrcode.react** `^3.1.0`, **html5-qrcode** `^2.3.8` | Render vé điện tử Match Day Pass (`PrecisionDigitalPass`) dưới dạng mã QR cho khách hàng; kích hoạt camera trình duyệt (`facingMode: 'environment'`, 15 FPS) cho nhân viên quét QR check-in tại quầy. |
| **Web Interactive Maps (GIS)** | **leaflet** `^1.9.4` + **OpenStreetMap Tiles** | Bản đồ tương tác cho sàn Ghép Trận (`MatchmakingMap`): hiển thị marker tùy biến (`L.divIcon`) phân loại kèo Tìm Đối / Tuyển Quân, tự động `fitBounds`, popup liên hệ nhanh và chế độ chọn tọa độ (Picker Mode). |
| **Mobile Cross-Platform Core** | **Flutter** (Material 3) & **Dart SDK** `^3.13.3`, **cupertino_icons** `^1.0.8` | Ứng dụng di động biên dịch native cho Android/iOS (và hỗ trợ cấu trúc build Desktop/Web), đồng nhất ngôn ngữ thiết kế Swiss Athletic Minimalist với Web. |
| **Mobile State & Storage** | **provider** `^6.1.5+1` (`ChangeNotifier`), **shared_preferences** `^2.5.6`, **flutter_dotenv** `^5.2.1` | Quản lý trạng thái phản ứng (`AuthProvider`, `PitchProvider`, `BookingProvider`); lưu phiên đăng nhập và bộ nhớ đệm vé ngoại tuyến (Offline Cache); nạp cấu hình `API_BASE_URL` động từ `assets/env/.env`. |
| **Mobile Networking & UI Utils** | **dio** `^5.11.1`, **intl** `^0.20.3`, **qr_flutter** `^4.1.0`, **cached_network_image** `^4.0.4`, **url_launcher** `^6.3.0` | HTTP client Singleton có Interceptor gán JWT & chuẩn hóa thông báo lỗi tiếng Việt; định dạng tiền tệ/ngày giờ `vi_VN`; tạo mã QR vé điện tử ngay trên App; mở link Google Maps / gọi điện ngoài ứng dụng. |
| **Thanh Toán Chuyển Khoản** | **VietQR Image API** (`img.vietqr.io`) + Cấu hình QR động (`payment_settings`) | Tự động sinh mã QR chuyển khoản kèm đúng số tiền và nội dung theo mẫu (`BOOKING {id}`), đồng thời cho phép Admin tải lên ảnh QR tĩnh tùy chỉnh ghi đè. |
| **Styling & Design System** | **Pure CSS3 Custom Properties (Design Tokens)** + **Flutter ThemeData (Material 3)** | Hệ thiết kế **UI 3.0 — Swiss Athletic Minimalist**: bảng màu Pitch Green (`#059669`, `#0A3D24`), đường lưới 1px sắc nét, typography `Plus Jakarta Sans` & `JetBrains Mono`, đồng bộ giữa Web (`index.css`) và Mobile (`app_colors.dart`). |
| **DevOps, Linting & Tooling** | **nodemon** `^3.1.4`, **ESLint** (Flat Config `eslint.config.js`), **flutter_lints** `^6.0.0`, **flutter_launcher_icons** `^0.13.1` | Tự động reload server khi phát triển; kiểm tra chất lượng mã tĩnh cho React Hooks/Refresh và Dart Analyzer; sinh bộ Adaptive App Icon cho Android/iOS. |
| **Testing & QA Automation** | **Custom Node.js Test Suites**, **Chrome DevTools Protocol (CDP)**, **flutter_test** | 12 kịch bản kiểm thử chuyên sâu trong `scripts/` (Race Condition, Stress Test, Business Rules, Realtime Socket, Cross-platform flow, Real Chrome E2E không phụ thuộc Playwright/Puppeteer) + Widget Test mặc định ở Flutter. |

---

## 3. Kiến Trúc Tổng Thể Hệ Thống (System Architecture)

### 3.1. Phong Cách Kiến Trúc (Architectural Style)
Dự án áp dụng mô hình **Client–Server phân lớp (Layered Architecture)** kết hợp **Event-Driven Realtime (Pub/Sub qua WebSocket)**:

```mermaid
flowchart LR
    subgraph Clients["Tầng Client (Đa Nền Tảng)"]
        Web["React 18 + Vite SPA\n(Customer / Staff / Admin)"]
        Mobile["Flutter Mobile App\n(Provider + Dio + Offline Cache)"]
    end

    subgraph Backend["Tầng Backend (Node.js + Express + Socket.IO)"]
        Routes["Routes & Middlewares\n(JWT verifyToken, RBAC, Multer)"]
        Controllers["Controllers\n(Auth, Pitch, Booking, Service, Matchmaking, Payment)"]
        Services["Domain Services\n(membershipService, pitchLinkService)"]
        Socket["Socket.IO Server\n(Room pitch_channel_<date> + In-Memory TTL Hold)"]
    end

    subgraph Data["Tầng Dữ Liệu & Tích Hợp Ngoài"]
        DB[("MySQL / MariaDB (InnoDB)\n17+ Tables + FOR UPDATE Locks")]
        Ext["Dịch Vụ Ngoài\n(VietQR API, OpenStreetMap Tiles)"]
    end

    Web -- "REST JSON (Axios)" --> Routes
    Mobile -- "REST JSON (Dio)" --> Routes
    Web <-- "WebSocket (Socket.IO)" --> Socket
    Mobile <-- "WebSocket (Socket.IO)" --> Socket

    Routes --> Controllers
    Controllers --> Services
    Controllers --> DB
    Services --> DB
    Controllers -- "Broadcast Events" --> Socket
    Services -- "RAM Cache Link / Events" --> Socket
    Web -. "QR Image / Map Tiles" .-> Ext
    Mobile -. "VietQR / Maps Link" .-> Ext
```

### 3.2. Thiết Kế Cơ Sở Dữ Liệu Quan Hệ (MySQL / MariaDB)
Hệ thống kết hợp lược đồ gốc ([football_booking_db.sql](file:///D:/vsXanh/football-field-booking/backend/database/football_booking_db.sql)) và các bảng tự động khởi tạo/nâng cấp lúc chạy ([db.js](file:///D:/vsXanh/football-field-booking/backend/config/db.js)):

- **Nhóm người dùng & phân quyền:** `users` (`admin`, `staff`, ca trực `shift_assigned`), `customers` (tích hợp `membership_tier`, `tier_started_at`, `tier_expires_at`), `membership_tiers` (quy tắc 4 bậc: `standard`, `silver`, `gold`, `vip`).
- **Nhóm sân bóng & cấu hình:** `pitches` (bổ sung thông số kỹ thuật `spec_size`, `spec_grass`, `spec_lighting`, `spec_netting`), `pitch_images`, `pitch_links` (quan hệ cha-con Sân Gộp 2 chiều với khóa ngoại `ON DELETE CASCADE`), `pitch_reviews` / `reviews`, `venue_settings`.
- **Nhóm đặt sân, giá & dịch vụ:** `bookings` (đánh chỉ mục tổng hợp `idx_booking_date_status` và `idx_pitch_date_status` tối ưu truy vấn ma trận & kiểm tra trùng lịch), `booking_services`, `services`, `time_slot_rules`, `time_slots`, `pricing_rules`, `promotions`.
- **Nhóm cộng đồng, thanh toán & thông báo:** `match_posts` (hỗ trợ tọa độ `DECIMAL(10,8)`/`DECIMAL(11,8)`, `google_maps_url`, chỉ mục `idx_match_date` & `idx_status`), `match_requests`, `payment_settings`, `notifications` (đánh chỉ mục `idx_notif_phone_read` & `idx_notif_ref`).

---

## 4. Các Kỹ Thuật Lập Trình & Mẫu Thiết Kế Nổi Bật (Engineering Techniques & Patterns)

### 4.1. Chống Race Condition & Double Booking bằng MySQL Transaction + Pessimistic Locking (`FOR UPDATE`)
- **Bằng chứng mã nguồn:** [bookingController.js](file:///D:/vsXanh/football-field-booking/backend/controllers/bookingController.js#L135-L159), [bookingController.js](file:///D:/vsXanh/football-field-booking/backend/controllers/bookingController.js#L330-L466), [pitchLinkService.js](file:///D:/vsXanh/football-field-booking/backend/services/pitchLinkService.js#L31-L43).
- **Cơ chế kỹ thuật:**
  - Mọi thao tác tạo đơn (`createOnlineBooking`, `createDeskBooking`) đều mở một kết nối chuyên biệt (`pool.getConnection()`) và bao bọc trong `BEGIN TRANSACTION ... COMMIT / ROLLBACK`.
  - Áp dụng khóa bi quan **Pessimistic Row-Level Locking** (`SELECT ... FROM pitches WHERE id IN (?) ORDER BY id ASC FOR UPDATE` và kiểm tra xung đột `bookings ... FOR UPDATE`) để tuần tự hóa các request đồng thời vào cùng khung giờ.
  - **Kỹ thuật chống Deadlock (Deadlock Prevention):** Khi xử lý mô hình **Sân Gộp / Sân Liên Kết 2 chiều** (ví dụ: Sân 7 được gộp từ các sân 5A, 5B, 5C), tập `conflictPitchIds` luôn được sắp xếp tăng dần (`Array.from(set).sort((a, b) => a - b)`) trước khi khóa `FOR UPDATE`, đảm bảo mọi giao dịch khóa tài nguyên theo một thứ tự toàn cục duy nhất.

### 4.2. Kiến Trúc Giữ Chỗ Thời Gian Thực (In-Memory TTL Slot Hold & Room-Based Pub/Sub)
- **Bằng chứng mã nguồn:** [socket.js](file:///D:/vsXanh/football-field-booking/backend/socket.js#L6-L216), [SocketContext.jsx](file:///D:/vsXanh/football-field-booking/frontend/src/context/SocketContext.jsx), [socket_service.dart](file:///D:/vsXanh/football-field-booking/mobile_app/lib/core/socket_service.dart).
- **Cơ chế kỹ thuật:**
  - Phân tách kênh phát sóng theo ngày qua Socket.IO Rooms (`pitch_channel_<YYYY-MM-DD>`), giảm thiểu lưu lượng broadcast thừa tới các client đang xem ngày khác.
  - Quản lý trạng thái giữ slot tạm trong RAM (`Map heldSlots`) với **TTL 5 phút** (`setTimeout` tự hủy), kèm các cơ chế tự bảo vệ:
    1. **Single-Hold Policy:** Mỗi `socket.id` chỉ giữ tối đa 1 slot trên toàn hệ thống; chọn slot mới sẽ tự nhả slot cũ (`replaced_by_new_hold`).
    2. **Partial Release:** Khi người dùng giảm thời lượng (VD: 120p → 60p), hệ thống chỉ phát sự kiện `slot_unlocked` cho phần giờ dôi dư (`duration_reduced`).
    3. **Auto-Cleanup on Disconnect:** Đóng tab hoặc mất mạng sẽ giải phóng ngay slot đang giữ (`socket_disconnected`).
    4. **RAM-Cached Linked Pitch Conflict:** Đọc danh sách sân gộp liên kết từ bộ nhớ đệm (`getCachedConflictPitchIds`) thay vì query DB trên mỗi sự kiện `hold_slot`, giữ độ trễ cực thấp.
  - Phía Flutter tích hợp `reconnectIfNeeded()` để tự nối lại socket và đăng ký lại phòng ngày cũ (`_currentSubscribedDate`) khi ứng dụng thức dậy từ chế độ nền.

### 4.3. Động Cơ Tính Giá Động Theo Block 30 Phút & Bộ 5 Quy Tắc Nghiệp Vụ (Business Rules Engine)
- **Bằng chứng mã nguồn:** [bookingController.js](file:///D:/vsXanh/football-field-booking/backend/controllers/bookingController.js#L22-L162).
- **Cơ chế kỹ thuật:**
  - `calculateBookingPrice()` chia khoảng thời gian đặt thành từng bước **30 phút**, dò hệ số giá theo ca trong `time_slot_rules` và tự động áp dụng `weekend_multiplier` cho Thứ 7 / Chủ Nhật, giải quyết chính xác các ca đặt giao thoa giữa hai khung giá (VD: 17:30–19:00 giao giữa Ca Chiều và Ca Tối Giờ Vàng).
  - Tập trung hóa kiểm định 5 quy tắc nghiệp vụ cốt lõi (`BR-BOOKING-01` → `BR-BOOKING-05`): cấm đặt quá khứ, `start < end`, nằm trong khung giờ mở cửa (05:00–11:00 và 14:00–23:00, bỏ giờ nghỉ trưa 11:00–14:00), chống trùng lịch kể cả sân liên kết (HTTP `409 Conflict`), thời lượng tối thiểu 60 phút và bước nhảy chẵn 30 phút.

### 4.4. Hệ Thống Hội Viên 4 Bậc Tự Động Theo Chu Kỳ Chi Tiêu (Automated Tier & Retention Engine)
- **Bằng chứng mã nguồn:** [membershipService.js](file:///D:/vsXanh/football-field-booking/backend/services/membershipService.js), [server.js](file:///D:/vsXanh/football-field-booking/backend/server.js#L51-L58).
- **Cơ chế kỹ thuật:**
  - Tính tổng chi tiêu thực tế (tiền thuê sân + tiền dịch vụ quầy nước) trong cửa sổ chu kỳ `[tier_started_at, tier_expires_at]`.
  - Hỗ trợ đầy đủ vòng đời hạng hội viên: **thăng hạng tức thì** khi đạt `min_spend`, **tự gia hạn chu kỳ** khi hết hạn mà đạt `retain_spend`, hoặc **hạ 1 bậc liền kề** (VIP → Vàng → Bạc → Thường) nếu chưa đạt chỉ tiêu giữ hạng.
  - Kết hợp đánh giá theo sự kiện (khi lấy profile / hoàn tất thanh toán) và quét định kỳ nền (`setInterval` mỗi 6 giờ + chạy sau khi khởi động server), đồng thời phát sự kiện `customer:membership_updated` qua Socket.IO để Web/App cập nhật ưu đãi giảm giá theo thời gian thực.

### 4.5. Cơ Chế Tự Chữa Lành & Auto-Migration DDL Khi Khởi Động (Self-Healing Schema Bootstrap)
- **Bằng chứng mã nguồn:** [db.js](file:///D:/vsXanh/football-field-booking/backend/config/db.js#L21-L254).
- **Cơ chế kỹ thuật:**
  - Khi Backend khởi động, `checkConnection()` tự động nâng `GLOBAL max_allowed_packet = 64MB` (tránh lỗi `ECONNRESET` khi lưu ảnh Base64), tạo các bảng mở rộng (`CREATE TABLE IF NOT EXISTS`), bổ sung cột mới bằng `ALTER TABLE` an toàn, và seed sẵn dữ liệu cấu hình mặc định (`membership_tiers`, `venue_settings`, `payment_settings`) nếu bảng trống. Điều này giúp môi trường phát triển/demo khởi chạy ổn định mà không cần chạy tay nhiều file migration SQL rời rạc.

### 4.6. Cơ Chế Lưu Trữ Ngoại Tuyến (Offline-First Ticket Cache) & Ảnh Đa Năng Trên Mobile
- **Bằng chứng mã nguồn:** [booking_provider.dart](file:///D:/vsXanh/football-field-booking/mobile_app/lib/providers/booking_provider.dart#L24-L77), [app_image.dart](file:///D:/vsXanh/football-field-booking/mobile_app/lib/widgets/app_image.dart), [constants.dart](file:///D:/vsXanh/football-field-booking/mobile_app/lib/core/constants.dart).
- **Cơ chế kỹ thuật:**
  - **Offline Ticket Cache:** `BookingProvider` tự động tuần tự hóa danh sách vé vào `SharedPreferences` sau mỗi lần gọi API thành công; khi người dùng ra sân bị mất sóng 4G/Wi-Fi, ứng dụng tự fallback về dữ liệu đệm (`isOfflineMode = true`) để vẫn xuất trình được vé Match Day Pass QR cho nhân viên check-in.
  - **Hybrid Image Renderer (`AppImage`):** Tự động nhận diện chuỗi `data:image` / Base64 để giải mã và vẽ trực tiếp từ bộ nhớ (`Image.memory` kèm `gaplessPlayback: true`), hoặc tự động ánh xạ `localhost`/`127.0.0.1` sang `ApiConstants.hostUrl` (như `10.0.2.2` trên Android Emulator) khi tải ảnh qua mạng.
  - **Singleton + Lazy Initialization:** `ApiClient` (Dio) dùng Singleton kết hợp Lazy Getter để đảm bảo `flutter_dotenv` đã nạp xong trước khi cố định `baseUrl`, tránh lỗi race condition lúc khởi tạo app.

### 4.7. Các Mẫu Thiết Kế Thực Dụng Ở Frontend Web
- **Context-Aware Dual-Token Interceptor** ([axiosClient.js](file:///D:/vsXanh/football-field-booking/frontend/src/api/axiosClient.js)): Tự động phân biệt endpoint của Khách hàng (`/bookings/my`, `/bookings/online`, `/matchmaking`...) với endpoint Quản trị để chọn đúng `customer_token` hoặc `token`, cho phép kiểm thử đồng thời hai vai trò trên cùng một trình duyệt mà không ghi đè phiên nhau.
- **Promise-Based Imperative Modal & Toast** ([ConfirmContext.jsx](file:///D:/vsXanh/football-field-booking/frontend/src/context/ConfirmContext.jsx)): Lưu `resolve` của `Promise` trong `useRef` để gọi `await confirm({...})` gọn gàng như hàm đồng bộ nhưng hiển thị UI chuẩn Swiss Athletic Minimalist có hỗ trợ accessibility (`role="dialog"`, `aria-modal="true"`, `role="status"`).
- **Trích Xuất Tọa Độ Đa Định Dạng** ([matchmakingController.js](file:///D:/vsXanh/football-field-booking/backend/controllers/matchmakingController.js#L5-L27)): Dùng chuỗi Regex bóc tách `latitude`/`longitude` tự động từ các biến thể link Google Maps (`@lat,lng`, `?q=lat,lng`, `/lat,lng`, chuỗi `lat, lng`) kết hợp chọn điểm trực tiếp trên bản đồ Leaflet.

### 4.8. Bộ Kiểm Thử Tự Động Không Phụ Thuộc Framework Nặng (Zero-Overhead QA Automation)
- **Bằng chứng mã nguồn:** Thư mục `scripts/` gồm 12 script kiểm thử (`test_concurrency_race_condition.js`, `test_real_web_ui_e2e.js`, `test_automated_verification_suite.js`, `test_booking_rules.js`, `test_socket_realtime.js`, `test_stress_check_availability.js`, `test_cross_platform_flow.js`...).
- **Điểm đặc biệt:**
  - **Concurrency Race Condition Test:** Bắn đồng thời **30 HTTP requests** trong cùng một mili-giây vào đúng một khung giờ vàng để chứng minh chỉ duy nhất 1 đơn trả về `201 Created` và 29 đơn còn lại bị chặn bằng `409 Conflict` (`BR-BOOKING-04`).
  - **Real Chrome E2E qua Chrome DevTools Protocol (CDP):** Tự dựng static HTTP server phục vụ bản build `frontend/dist`, khởi chạy Google Chrome ở chế độ `--headless=new` với cổng remote debugging và điều khiển trình duyệt trực tiếp qua giao thức CDP để xác minh tương tác DOM và kiểm soát zero console/runtime errors mà không cần cài đặt thêm các framework nặng như Selenium/Playwright.

---

## 5. Điểm Sáng Kỹ Thuật Phù Hợp Cho Báo Cáo Đồ Án / Portfolio / CV

1. **Giải quyết bài toán tranh chấp tài nguyên thực tế (High-Concurrency Booking):** Kết hợp chặt chẽ giữa tầng **Soft Lock thời gian thực** (Socket.IO In-Memory Hold 5 phút để cải thiện UX) và tầng **Hard Lock nguyên tử** (MySQL Transaction + `FOR UPDATE` theo thứ tự ID chống Deadlock), xử lý luôn bài toán phức tạp là **Sân Gộp / Sân Liên Kết 2 chiều** (đặt sân 7 tự động khóa các sân 5 thành phần và ngược lại).
2. **Đồng bộ đa nền tảng liền mạch (Web React + Mobile Flutter + Node.js):** Dùng chung một hợp đồng API và sự kiện WebSocket cho cả khách hàng đặt sân trên điện thoại, nhân viên trực quầy quét QR check-in và quản trị viên điều chỉnh giá/hạng hội viên.
3. **Tính thực chiến cao cho nghiệp vụ sân bóng tại Việt Nam:** Tích hợp thanh toán **VietQR động**, vé điện tử **QR Match Day Pass** hỗ trợ **Offline Cache** khi mất mạng tại sân, bản đồ **Leaflet/OpenStreetMap** cho sàn ghép trận tìm đối, và **động cơ hội viên 4 bậc** tự động tính chi tiêu/gia hạn/hạ hạng theo chu kỳ.
4. **Kiểm chứng bằng định lượng & tự động hóa:** Sở hữu bộ script tự động kiểm chứng concurrency (30 concurrent requests), stress test, realtime WebSocket và kiểm thử E2E trên trình duyệt Chrome thật qua CDP.
