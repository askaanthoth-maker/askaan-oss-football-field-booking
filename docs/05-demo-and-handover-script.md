# KỊCH BẢN DEMO NGHIỆM THU & TÀI LIỆU BÀN GIAO HỆ THỐNG
> **Dự án:** Uniland Sport Park — Hệ Thống Quản Lý & Đặt Sân Bóng Đá Đa Nền Tảng (`football-field-booking`)  
> **Ứng dụng di động:** Uniland Booking (Flutter Android / iOS)  
> **Ngày phát hành tài liệu:** 30/11/2026  
> **Liên kết Roadmap:** `TASK-074` (`TASK-P22-03` / `TASK-S5-03`)

---

## 1. Tổng Quan Kiến Trúc & Thành Phần Bàn Giao

Hệ thống được tổ chức theo mô hình Monorepo 3 tầng kết nối thời gian thực:

| Tầng hệ thống | Công nghệ chính | Thư mục nguồn | Cổng mặc định |
| :--- | :--- | :--- | :---: |
| **Backend API & Real-time Hub** | Node.js, Express 4, MySQL2, Socket.io 4, JWT, Bcryptjs, Multer | `backend/` | `5000` |
| **Frontend Web SPA** | React 18, Vite 5, React Router v6, Axios, Socket.io-client, Leaflet, `html5-qrcode`, `qrcode.react` | `frontend/` | `5173` |
| **Mobile App (`Uniland Booking`)** | Flutter (Dart 3.13+), Provider, Dio, `socket_io_client`, `qr_flutter`, `url_launcher`, `flutter_dotenv` | `mobile_app/` | Thiết bị thật / Emulator |
| **Database Schema & Seeder** | MySQL 8 / MariaDB (XAMPP) + Auto-migration tại `backend/config/db.js` | `backend/database/football_booking_db.sql`, `scripts/seed_demo_data.js` | `3306` |
| **Tài liệu & Kho Tri Thức** | Đặc tả tính năng, Contract API, Roadmap & Knowledge Base (`v1.30`) | `docs/`, `project-knowledge/` | — |

---

## 2. Ma Trận Tài Khoản Mẫu Kiểm Thử (Test Accounts)

> **Lưu ý:** Mật khẩu mặc định cho toàn bộ tài khoản mẫu sau khi khởi động Backend & chạy `scripts/seed_demo_data.js` là **`123456`**.

| Vai trò | Tên đăng nhập / SĐT | Mật khẩu | Hạng / Trạng thái | Mục đích sử dụng khi Demo |
| :--- | :--- | :---: | :--- | :--- |
| **Chủ sân (Admin)** | `admin` | `123456` | Quản trị viên gốc | Demo Web Admin (`/admin`) & Bảng Điều Hành Chủ Sân trên App |
| **Nhân viên Lễ tân (Staff)** | `staff1` | `123456` | Nhân viên trực ban | Demo Web Staff (`/staff`), duyệt đơn, QR Check-in, POS, Đặt tại quầy |
| **Khách hàng VIP** | `0905111222` | `123456` | 👑 Hội viên VIP (Giảm 15%) | Demo đặt sân được giảm giá tự động, xem ngày hết hạn & tiến độ giữ hạng |
| **Khách hàng Vàng** | `0905333444` | `123456` | 🥇 Hội viên Vàng (Giảm 10%) | Demo thống kê cá nhân & tiến trình lên VIP |
| **Khách hàng Bạc** | `0905666777` | `123456` | 🥈 Hội viên Bạc (Giảm 5%) | Demo tiến độ giữ hạng & thăng hạng |
| **Khách hàng Thường** | `0905100003` | `123456` | 🟢 Thành viên Thường (0%) | Demo đăng nhập App, đặt sân, ghép trận |
| **Khách hàng bị khóa** | `0905100009` | `123456` | 🔒 Đang bị khóa (`is_active=0`) | Demo cơ chế chặn đăng nhập & mở khóa tài khoản từ Web Admin |

---

## 3. Quy Trình Khởi Động Trước Giờ Demo (5 Phút)

### Bước 1: Bật MySQL & Bơm dữ liệu mẫu sạch
1. Khởi động **MySQL** trên XAMPP Control Panel (cổng `3306`, DB `football_booking_db`).
2. Bơm bộ dữ liệu mẫu 1-click (tự động dọn bản ghi `[DEMO]` cũ, không ảnh hưởng dữ liệu thật):
   ```powershell
   node scripts/seed_demo_data.js --clean
   ```
   *Kết quả kỳ vọng:* 20 khách hàng đủ 4 hạng (gồm 2 tài khoản khóa), 94 đơn đặt sân trong 30 ngày, 64 dòng dịch vụ, 16 đánh giá sân, 12 kèo ghép trận GPS Đà Nẵng.

### Bước 2: Khởi động Backend & Frontend Web
- **Terminal 1 (Backend):**
  ```powershell
  cd backend
  npm start
  ```
  *Xác nhận log:* `Server Backend (Express + WebSocket Socket.io) đang lắng nghe tại http://0.0.0.0:5000` và `Kết nối thành công tới MySQL Server`.
- **Terminal 2 (Frontend Web):**
  ```powershell
  cd frontend
  npm run dev
  ```
  *Truy cập:* `http://localhost:5173`.

### Bước 3: Kết nối Mobile App (`Uniland Booking`)
1. Đảm bảo Laptop và Điện thoại dùng chung mạng Wi-Fi (hoặc phát **4G Hotspot** từ điện thoại cho Laptop nếu Wi-Fi hội trường bật *Client Isolation*).
2. Cập nhật đúng 1 biến duy nhất `API_BASE_URL=http://<IP_LAN_HOAC_TUNNEL>:5000/api` trong `mobile_app/assets/env/.env`.
3. Chạy trên điện thoại thật:
   ```powershell
   cd mobile_app
   flutter run
   ```

### Bước 4: Bố trí 3 màn hình trình diễn song song
- **Màn hình 1 (Điện thoại thật):** App `Uniland Booking` (đăng nhập khách `0905111222` / `123456`).
- **Màn hình 2 (Cửa sổ Web A):** Web Lễ tân `/staff` (đăng nhập `staff1` / `123456`).
- **Màn hình 3 (Cửa sổ Web B):** Web Chủ sân `/admin` (đăng nhập `admin` / `123456`).

---

## 4. Kịch Bản Trình Diễn 6 Màn (10–15 Phút)

### Màn 1 — Trải Nghiệm Khách Hàng & Giữ Chỗ Real-Time (App ↔ Web) (~3 phút)
1. **Trang chủ & Thông tin cụm sân (Web + App):**
   - Giới thiệu thương hiệu **Uniland Sport Park**, thanh **📍 Địa chỉ sân** và bấm nút **Chỉ đường Google Maps**.
   - Mở **Chi tiết sân**: xem ảnh thực tế, đánh giá sao và bảng **4 thông số kỹ thuật động** (Kích thước, Mặt cỏ, Đèn LED, Lưới chắn bóng).
2. **Đặt sân & Hold-Slot Real-Time:**
   - Trên **App**, mở màn hình Đặt sân, bấm vào **icon Lịch** chọn ngày hôm nay/ngày mai, chọn khung giờ (VD: `19:00`).
   - **Chỉ ngay sang Web** (màn hình đặt sân hoặc `/staff`): khung giờ vừa chạm trên App **lập tức chuyển màu Vàng (đang giữ chỗ 5 phút)** qua Socket.io không cần tải lại trang.
   - Chọn thêm đồ uống/bóng $\rightarrow$ chỉ rõ dòng **Ưu đãi Hội viên VIP (-15%)** tự động trừ vào tiền sân.
   - Bấm **Xác Nhận Đặt Sân** $\rightarrow$ mở **Vé Điện Tử QR** (`Mã QR check-in vào sân`) và bấm **`💳 Chuyển Khoản`** để xem mã QR đồng bộ trực tiếp từ cấu hình Web Admin.

### Màn 2 — Quy Trình Quầy Lễ Tân & POS (Web Staff `/staff`) (~2.5 phút)
1. Trên `/staff`, đơn mới từ App tự động xuất hiện $\rightarrow$ bấm **Duyệt đơn** (`confirmed`).
2. Bấm **Quét QR Check-in (Webcam)**, đưa mã QR trên màn hình điện thoại vào camera (hoặc nhập `BOOKING_<ID>`) $\rightarrow$ xác nhận check-in thành công, trạng thái vé trên App tự đổi sang **Đang đá**.
3. Demo **POS gọi thêm nước tại sân** vào đúng đơn đang đá, bấm **Gia hạn hiệp phụ +30p** (chống trùng ca sau), và mở modal **Đặt sân tại quầy** cho thấy bộ chọn **4 nhóm dịch vụ** tự cộng tổng tiền.

### Màn 3 — Hội Viên 4 Bậc Theo Chi Tiêu, Chu Kỳ Giữ Hạng & Thống Kê Cá Nhân (~3 phút)
1. Trên **Web Admin (`/admin` → Tab `👥 Khách Hàng`)**:
   - Giới thiệu khung **⚙️ Cấu Hình Quy Tắc Hội Viên 4 Bậc**: Admin tự cấu hình *Chi tiêu lên hạng (VNĐ)*, *Chỉ tiêu giữ hạng (VNĐ)*, *Thời hạn hiệu lực (90 ngày)* và *% Giảm giá sân* — lưu MySQL và đồng bộ real-time.
   - Giải thích cơ chế công bằng: tính theo **Tổng chi tiêu (Tiền sân + Dịch vụ)** và khi đến ngày hết hạn sẽ tự kiểm tra thanh tiến độ giữ hạng (đủ 100% $\rightarrow$ tự gia hạn chu kỳ mới; chưa đủ $\rightarrow$ tự hạ 1 bậc liền kề).
   - Thử đổi hạng 1 khách trên Web Admin $\rightarrow$ **chỉ ngay sang App Tab Tài Khoản**: badge hạng, **Ngày hết hạn** và **Thanh tiến độ giữ hạng** tự đổi tức thì qua Socket.io.
2. **Thống Kê Cá Nhân Khách Hàng (Web & App):**
   - Mở **Web (`Đơn Của Tôi`)** và **App (`Vé Của Tôi`)**: chuyển qua lại các mốc **Tuần này / Tháng này / Tháng trước / Tùy chọn khoảng ngày** để xem **Số trận đã đá**, **Tổng tiền đã tiêu (tách Tiền sân & Dịch vụ)** và **Tổng giờ ra sân**.

### Màn 4 — Sàn Ghép Trận & Bản Đồ GPS (`Matchmaking`) (~2 phút)
1. Trên **App (Tab Ghép Trận)**, bấm tạo kèo mới: chọn 4 **Loại sân** (`Sân 5/7/11/Futsal`), chọn **Ngày & Giờ** bằng DatePicker/TimePicker, dán **Link Google Maps**.
2. Chỉ sang **Web trang Ghép Trận**: kèo mới xuất hiện real-time trên cả danh sách lẫn **Bản đồ Leaflet**.
3. Thử các nút 1-chạm: **Gọi điện**, **Copy Zalo**, **Mở Google Maps**; nhấn mạnh cơ chế tự ẩn kèo đã qua ngày/giờ đá trên cả Web và App.

### Màn 5 — Quản Trị Toàn Diện Chủ Sân (Web Admin & App Admin) (~2.5 phút)
- **Web Admin (`/admin`):**
  - Tab **Doanh thu**: biểu đồ doanh thu 7 ngày/tháng, tỷ lệ lấp đầy sân.
  - Tab **Quản lý sân**: sửa **Địa chỉ cụm sân + Link Google Maps** và **4 Thông số kỹ thuật** riêng từng sân.
  - Tab **Nhân sự**: cấp tài khoản quyền **Nhân viên (`staff`)** hoặc **Quản trị viên (`admin`)** (có cơ chế bảo vệ tài khoản `admin` gốc).
  - Tab **Cấu hình thanh toán**: đổi STK / lời dặn / tải ảnh QR tĩnh Base64 $\rightarrow$ đồng bộ tức thì xuống Mobile App.
- **App Mobile (Chế độ Chủ sân):** Đăng xuất tài khoản khách, đăng nhập `admin` / `123456` $\rightarrow$ mở **Bảng Điều Hành Chủ Sân** xem doanh thu, duyệt đơn và bật/tắt bảo trì sân ngay trên điện thoại.

### Màn 6 — Điểm Nhấn Kỹ Thuật & An Toàn Hệ Thống (~2 phút)
- **Chống đặt trùng 2 lớp (Race-Condition Proof):** Socket.io Hold-Slot TTL 5 phút ở tầng giao diện + MySQL Transaction với khóa bi quan `SELECT ... FOR UPDATE` ở tầng CSDL.
- **Offline Match Pass:** Tắt Wi-Fi/4G trên điện thoại, mở lại tab *Vé của tôi* $\rightarrow$ vẫn hiển thị banner ngoại tuyến và mở được mã QR check-in từ cache cục bộ.
- **Phân quyền chặt chẽ (RBAC):** Bảo vệ API bằng JWT `verifyToken` & `requireRole(['admin', 'staff'])`, tài khoản bị khóa bị chặn ngay khi đăng nhập.

---

## 5. Checklist Bàn Giao Source Code & Kiểm Thử

- [x] Mã nguồn sạch, không đưa tệp bí mật (`.env`) vào Git repository (chỉ bàn giao `.env.example`).
- [x] Bộ tài liệu tập trung trong `docs/`:
  - `docs/CONTRACT.md` (API Contract v2.1.0)
  - `docs/00-system-features-catalog.md`, `docs/01-current-state-and-mvp.md`, `docs/02-architecture.md`, `docs/03-roadmap-tasks.md`, `docs/04-web-e2e-testing-checklist.md`
  - `docs/05-demo-and-handover-script.md` *(tài liệu này)*
  - `docs/specs/FEATURE_SPEC_pre-release-ui-and-sync-fixes.md` (`FR-01..FR-22`, `ST-01..ST-31`)
- [x] Kho tri thức dự án `project-knowledge/` (`PROJECT_INVENTORY.md`, `PROJECT_BACKLOG.md`, `PROJECT_PROGRESS.md`, `README.md`).
- [x] Script bơm dữ liệu mẫu 1-click (`scripts/seed_demo_data.js`) và 12 script kiểm thử tự động (`scripts/test_*.js`).
- [x] Cấu hình tên hiển thị **`Uniland Booking`** & App Icon chuẩn thương hiệu (`mobile_app/assets/images/app_icon.png`, `flutter_launcher_icons`).
- [ ] *(Tùy chọn khi đóng gói cuối)* `docker-compose.yml` (`TASK-072`) và file biên dịch `app-release.apk` (`TASK-073`).

---

## 6. Xử Lý Nhanh Các Sự Cố Thường Gặp Khi Demo

| Sự cố | Nguyên nhân phổ biến | Cách khắc phục nhanh (30 giây) |
| :--- | :--- | :--- |
| App không kết nối được Backend | Đổi mạng Wi-Fi làm đổi IP LAN của Laptop hoặc Wi-Fi chặn giao tiếp nội bộ | Chạy `ipconfig` lấy IP mới cập nhật `API_BASE_URL` trong `mobile_app/assets/env/.env`, hoặc phát **4G Hotspot** từ điện thoại cho Laptop |
| Không thấy hiệu ứng real-time giữa Web & App | Backend chưa chạy hoặc sai URL Socket | Kiểm tra terminal Backend có log `[SOCKET.IO]` kết nối hay chưa; F5 Web & bấm `R` trên Flutter |
| Quên mật khẩu hoặc dữ liệu demo bị rối sau khi test | Thao tác hủy/xóa quá nhiều trong lúc thử nghiệm | Chạy lại `node scripts/seed_demo_data.js --clean` (mất ~3 giây để khôi phục dữ liệu đẹp như mới) |
| Tên/Icon App trên điện thoại chưa đổi | Cache launcher của Android giữ bản cũ | Gỡ app cũ trên điện thoại $\rightarrow$ chạy `flutter clean && flutter pub get && flutter run` |
