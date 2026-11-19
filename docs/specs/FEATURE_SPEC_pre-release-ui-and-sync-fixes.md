# FEATURE SPEC: Tinh Chỉnh Giao Diện, Đồng Bộ Thanh Toán QR & Dịch Vụ Đặt Sân Tại Quầy (`pre-release-ui-and-sync-fixes`)

> **Tệp đặc tả:** `docs/specs/FEATURE_SPEC_pre-release-ui-and-sync-fixes.md`  
> **Ngày lập:** 2026-11-19 | **Phiên bản:** 1.0  
> **Trạng thái tổng thể:** `PLANNED`  
> **Ghi chú nguồn:** Được tạo bởi skill `feature-spec-architect`. *(Tệp `references/spec-template.md` không tồn tại trong thư mục skill; cấu trúc tuân thủ đầy đủ quy chuẩn trong `SKILL.md`.)*

---

## 1. Problem & Goal
Trước khi bước vào giai đoạn nghiệm thu và đóng gói Release (Phase 22), quá trình kiểm thử thực tế phát hiện **6 nhóm vấn đề** về trải nghiệm người dùng, hiển thị quản trị, đồng bộ dữ liệu thanh toán giữa Web và Mobile App, và thiếu tiện ích khi tạo đơn tại quầy.

**Mục tiêu (`STATED`):**
1. Làm sạch màn hình Đăng nhập (xóa gợi ý tài khoản demo).
2. Chuẩn hóa toàn bộ hệ thống thông báo trên Web (Toast, Alert, Confirm Modal) đồng bộ với Design System Swiss Athletic hiện tại.
3. Việt hóa hoàn toàn cột **Phân Loại** trong mục Bảng Giá Dịch Vụ & Tiện Ích Tại Sân.
4. Sửa lỗi lệch cột và căn lề bảng **Điều Hành Ghép Trận & Kiểm Duyệt Kèo** trên Admin Dashboard.
5. Đảm bảo dữ liệu **Cấu Hình Thanh Toán & Mã QR** khi Admin cập nhật trên Web được đồng bộ chính xác sang ứng dụng Mobile App.
6. Bổ sung giao diện chọn **Dịch vụ & Tiện ích đi kèm** vào luồng **Đặt Sân Tại Quầy**.

---

## 2. Actors
- **Khách hàng (`Customer`):** Sử dụng trang Đăng nhập Web, xem thông báo Web, và xem thông tin chuyển khoản / mã QR trên Mobile App.
- **Nhân viên lễ tân (`Staff`):** Sử dụng Bàn Lễ Tân Web để tạo đơn **Đặt Sân Tại Quầy** kèm dịch vụ và nhận các thông báo thao tác.
- **Quản trị viên (`Admin`):** Sử dụng Web Admin Dashboard để quản lý Bảng giá dịch vụ, kiểm duyệt Bảng điều hành ghép trận, và cập nhật Cấu hình Thanh toán & Mã QR.

---

## 3. Scope

### In Scope (`STATED`)
- Web Frontend (`frontend/src/`):
  - `LoginPage.jsx`: Xóa khu vực "Gợi ý tài khoản demo".
  - Hệ thống thông báo toàn trang Web (`ConfirmContext.jsx`, Toast/Alert/Modal xác nhận/cảnh báo/lỗi/thành công).
  - `AdminDashboard.jsx`: Việt hóa cột Phân Loại của Bảng Giá Dịch Vụ; căn chỉnh layout/cột của Bảng Điều Hành Ghép Trận & Kiểm Duyệt Kèo.
  - `StaffDashboard.jsx`: Bổ sung UI chọn Dịch vụ & Tiện ích đi kèm trong modal Đặt Sân Tại Quầy.
- Mobile App (`mobile_app/lib/`):
  - Luồng fetch & hiển thị Cấu hình Thanh toán & Mã QR mới nhất từ Backend API (`GET /api/payment-settings`) thay vì đọc cứng từ `.env` cục bộ (`ticket_detail_screen.dart` và endpoint client).
- Backend (`backend/`):
  - Kiểm tra xác minh luồng `GET /api/payment-settings` và `POST /api/bookings/desk` (hiện đã có lệnh ghi `booking_services` tại `bookingController.js:545`, chỉ chỉnh sửa nếu phát hiện thiếu trường dữ liệu).

### Out of Scope (`ASSUMED`)
- Không cài đặt thư viện camera phần cứng `mobile_scanner` trên Mobile App (đã chốt ở giai đoạn trước).
- Không thay đổi cấu trúc Docker Compose, build APK hay tài liệu Phase 22.
- Không thiết kế lại toàn bộ giao diện Mobile App ngoài khu vực hiển thị thanh toán QR liên quan đến Mục 5.
- Không thêm cổng thanh toán tự động bên thứ ba (VNPay/MoMo webhook); giữ nguyên cơ chế VietQR / ảnh QR tùy chỉnh từ `payment_settings`.

---

## 4. Functional Requirements

| ID | Requirement | Basis |
| :--- | :--- | :--- |
| `FR-01` | **Ẩn/Xóa Gợi Ý Tài Khoản Demo (Login Page):** Xóa bỏ hoàn toàn khu vực/thành phần hiển thị "Gợi ý tài khoản demo" (gồm thông tin tài khoản/mật khẩu mẫu `0987654321`, `admin`, `staff1`) khỏi giao diện trang Đăng nhập (`LoginPage.jsx`). | `STATED` |
| `FR-02` | **Chuẩn Hóa Hệ Thống Thông Báo Web:** Toàn bộ hộp thoại thông báo trên Web (Toast, Alert, Confirm Modal cho 4 trạng thái: Thành công / Lỗi / Cảnh báo / Xác nhận) phải dùng chung một bộ thiết kế thống nhất (màu sắc, bo góc, typography, đường viền 1px, vị trí hiển thị) đồng bộ với Design System Swiss Athletic của trang Web. | `STATED` |
| `FR-03` | **Việt Hóa Trường "Phân Loại" Dịch Vụ:** Trong mục *Bảng Giá Dịch Vụ & Tiện Ích Tại Sân* (giao diện quản trị), toàn bộ giá trị ở cột/trường **Phân Loại** phải hiển thị bằng tiếng Việt chuẩn xác, dễ hiểu thay cho mã tiếng Anh thô (ví dụ: `fnb`, `rental`, `medical`, `event`, `drink`, `equipment`). | `STATED` |
| `FR-04` | **Căn Chỉnh Layout Bảng Điều Hành Ghép Trận & Kiểm Duyệt Kèo:** Cột tiêu đề (`<thead>`) và nội dung (`<tbody>`) phải thẳng hàng tuyệt đối; áp dụng `table-layout`, độ rộng cột và căn lề đồng nhất (text căn trái, số/badge trạng thái căn giữa hoặc thống nhất quy tắc, nút thao tác căn phải/giữa gọn gàng) không vỡ khung trên các kích thước màn hình desktop/tablet phổ biến. | `STATED` |
| `FR-05` | **Đồng Bộ Cấu Hình Thanh Toán & Mã QR (Web $\leftrightarrow$ App):** Ngay sau khi Admin cập nhật thông tin tài khoản thụ hưởng, mã ngân hàng, mẫu cú pháp nội dung (`content_template`), lời dặn hoặc ảnh QR tùy chỉnh (Base64/URL) trên Web Admin và lưu vào CSDL, ứng dụng Mobile App khi mở phần Chuyển Khoản / Mã QR phải fetch dữ liệu mới nhất từ API `GET /api/payment-settings` và hiển thị chính xác thông tin & mã QR mới (hỗ trợ cả chế độ QR động lẫn ảnh QR tĩnh Admin tải lên). | `STATED` |
| `FR-06` | **Chọn Dịch Vụ & Tiện Ích Đi Kèm Khi Đặt Sân Tại Quầy:** Trong modal/luồng *Đặt Sân Tại Quầy* (`StaffDashboard.jsx`), bổ sung giao diện cho phép nhân viên xem danh sách dịch vụ đang mở bán (`is_active = 1`), chọn số lượng từng món (`[-]` / `[+]`), tự động cộng tiền dịch vụ vào tổng hóa đơn tạm tính (`Tiền sân + Tiền dịch vụ = Tổng cộng`) (`ASSUMED`), và gửi kèm danh sách dịch vụ lên `POST /api/bookings/desk` để lưu vào bảng `booking_services` (`ASSUMED`). | `STATED` + `ASSUMED` |
| `FR-07` | **Chống Rỗng Host Trong Base URL Mobile App:** Đảm bảo `ApiConstants.baseUrl` và cấu hình `.env` trên `mobile_app` không bao giờ sinh ra URL thiếu host dạng `http://:5000/api`; tự động kiểm tra tính hợp lệ của `API_BASE_URL` (phải có scheme `http`/`https` và `host` không rỗng) và xử lý chuỗi rỗng cho `LAN_IP`/`BACKEND_PORT` để luôn fallback về host hợp lệ. | `STATED` |
| `FR-08` | **Tối Ưu Match Card Trên Mobile App (`matchmaking_screen.dart`):** (1) Hiển thị ngày thi đấu định dạng `DD/MM/YYYY` cạnh Calendar icon, ẩn luôn Calendar icon + khoảng trống nếu ngày `null`/rỗng; (2) Loại bỏ dữ liệu trùng lặp ở Tiêu đề; (3) Chuẩn hóa định dạng văn bản (viết hoa đầu câu, bỏ khoảng trắng thừa, đồng bộ nhãn tiếng Việt trình độ & cưa tiền); (4) Giữ nguyên bố cục, màu xanh lá chủ đạo và 2 nút `Gọi Điện` / `Copy Zalo`. | `STATED` |
| `FR-09` | **Đồng Bộ Form Đăng Kèo Ghép Trận / Tuyển Quân (Web $\leftrightarrow$ Mobile):** (1) Mobile App đổi từ chọn chi tiết sân sang chọn **Loại sân** (`Sân 5`, `Sân 7`, `Sân 11`, `Futsal`) giống Web, bổ sung **chọn Lịch (`DatePicker`) + Khung giờ (`TimePicker`)** và **ô nhập Link Google Maps sân** (kèm hiển thị nút mở link bản đồ trên Match Card); (2) Web bổ sung chọn **Lịch (Ngày thi đấu) & Khung giờ (`start_time`, `end_time`)** vào Form đăng kèo và hiển thị gọn trên Match Card Web. | `STATED` |
| `FR-10` | **Sửa Lỗi Mở Link Google Maps & Nhãn Mã QR Check-in Trên Mobile App:** (1) Sửa lỗi không bấm mở được link Google Maps trên Android 11+ bằng cách bổ sung `<queries>` (`https`/`http`/`geo`/`tel`) trong `AndroidManifest.xml` và mở trực tiếp bằng `launchUrl` có fallback; (2) Đổi dòng chữ dưới mã QR tại màn hình chi tiết đơn (`ticket_detail_screen.dart`) thành `"Mã QR check-in vào sân"`. | `STATED` |
| `FR-11` | **Hiệu Ứng Nhẹ Cho Thanh Navigation Bar Web (`Navbar.jsx` & `App.css`):** Bổ sung các micro-interaction tinh tế chuẩn Swiss Athletic cho thanh điều hướng Web: (1) Hiệu ứng nền kính mờ + bóng mảnh khi cuộn trang (`scroll > 12px`); (2) Hiệu ứng hover + thanh gạch chân trượt mượt `2px` & highlight trang đang mở (`useLocation`); (3) Hiệu ứng nhún/xoay nhẹ logo `⚽` khi hover & nhịp thở nhẹ cho chấm xanh `LIVE 24/7`; (4) Hover mượt cho các nút hành động chính/phụ. | `STATED` + `PROPOSED` |
| `FR-12` | **Mở Lịch Chọn Ngày Từ Icon Lịch Trên Màn Hình Đặt Sân App (`booking_screen.dart`):** Cho phép bấm vào biểu tượng lịch (Calendar icon / thẻ ngày đang chọn) trên màn hình Đặt Sân Mobile App để mở `DatePicker` chọn bất kỳ ngày nào từ hôm nay trở đi, tự động nhả slot đang giữ của ngày cũ, chuyển phòng Socket.io sang ngày mới và tải lại ma trận giờ trống. | `STATED` |
| `FR-13` | **Cấp Tài Khoản Quyền Admin Trên Web Admin (`AdminDashboard.jsx` & `authController.js`):** Trong mục *Cấp Tài Khoản Nhân Viên Mới* trên Web Admin, cho phép Quản trị viên chọn phân quyền **`staff` (Nhân viên Lễ tân)** hoặc **`admin` (Quản trị viên Admin)**; hiển thị badge vai trò trong bảng danh sách tài khoản nội bộ và chặn tự xóa chính mình / tài khoản `admin` gốc để đảm bảo an toàn hệ thống. | `STATED` + `PROPOSED` |
| `FR-14` | **Sửa Lỗi Tràn Nút Hủy Sân & Bỏ Tạo Kèo Nhanh Sau Đặt Sân Trên App (`digital_pass_card.dart`, `booking_screen.dart`):** (1) Thay `Row` bằng `Wrap` cho thanh nút thao tác (`Chuyển Khoản`, `Chi Tiết Đơn`, `Hủy Sân`) trên `DigitalPassCard` để hết hẳn lỗi tràn `RenderFlex overflow`; (2) Gỡ bỏ nút `"Tạo Kèo Tìm Đối"` khỏi hộp thoại `"Đặt sân thành công!"` trên `booking_screen.dart`. | `STATED` |
| `FR-15` | **Sửa Lỗi Tràn Giao Diện Màn Hình Quản Trị Admin App (`admin_dashboard_screen.dart`):** Khắc phục triệt để các điểm `RenderFlex overflow` ở tiêu đề `TÓM TẮT DOANH SỐ & HIỆU SUẤT` + badge mốc ngày, biểu đồ 7 ngày và phần đuôi danh sách đơn chờ duyệt. | `STATED` |
| `FR-16` | **Quản Lý Tài Khoản Khách Hàng Trên Web Admin (`AdminDashboard.jsx`, `authController.js`, `authRoutes.js`, `db.js`):** Bổ sung Tab **Quản Lý Khách Hàng** trên Web Admin cho phép xem danh sách khách hàng kèm thống kê đơn/chi tiêu, **Khóa / Mở khóa** tài khoản (`is_active`), **Xóa** tài khoản an toàn (gỡ liên kết FK trước khi xóa) và gán **Loại hội viên** (`standard` Thường, `silver` Bạc, `gold` Vàng, `vip` VIP). | `STATED` + `PROPOSED` |
| `FR-17` | **Đồng Bộ Hiển Thị Loại Hội Viên Giữa Mobile App & Web (`authController.js`, `user_model.dart`, `auth_provider.dart`, `main_tab_screen.dart`, `Navbar.jsx`):** Bổ sung `membership_tier` vào phản hồi đăng nhập & hồ sơ (`/api/auth/customer/login`, `/api/auth/customer/register`, `/api/auth/me`); thay nhãn cứng `"HỘI VIÊN THÂN THIẾT"` trên màn hình Tài khoản Mobile App (và đồng bộ badge trên Web Navbar) bằng hạng hội viên thực tế từ CSDL giống Web Admin (`standard` $\rightarrow$ `THÀNH VIÊN THƯỜNG`, `silver` $\rightarrow$ `🥈 HỘI VIÊN BẠC`, `gold` $\rightarrow$ `🥇 HỘI VIÊN VÀNG`, `vip` $\rightarrow$ `👑 HỘI VIÊN VIP`), hỗ trợ kéo xuống làm mới hồ sơ trên App. | `STATED` + `PROPOSED` |

---

## 5. Non-Functional Requirements

| ID | Requirement | Basis |
| :--- | :--- | :--- |
| `NFR-01` | **Tính đồng bộ Design System:** Các hộp thoại thông báo chuẩn hóa (`FR-02`) phải tuân thủ bảng màu Swiss Athletic hiện hành (nền trắng `#FFFFFF`, viền hairline `1px solid #E2E8F0`, chữ `#0F172A`, điểm nhấn `#059669`, bo góc chuẩn `2px–6px`, không dùng bóng đổ nặng mờ ảo). | `PROPOSED` |
| `NFR-02` | **Fallback an toàn khi mất mạng trên Mobile (`FR-05`):** Nếu Mobile App không gọi được `GET /api/payment-settings` do lỗi mạng, ứng dụng không bị crash và fallback an toàn về giá trị dự phòng trong `ApiConstants` (kèm thông báo/trạng thái rõ ràng). | `PROPOSED` |

---

## 6. Business Rules
- **BR-01 (`ASSUMED`):** Khi đặt sân tại quầy (`FR-06`), chỉ hiển thị các dịch vụ có trạng thái đang bán (`is_active = 1`); số lượng mỗi dịch vụ phải là số nguyên $\ge 0$ (nếu $= 0$ thì không gửi lên API).
- **BR-02 (`ASSUMED`):** Khi hiển thị mã QR trên Mobile App (`FR-05`), ưu tiên hiển thị ảnh QR tĩnh tùy chỉnh (`qr_image_url` Base64 hoặc URL) nếu Admin có cấu hình; nếu `qr_image_url` rỗng thì tự động sinh mã VietQR động với `bank_code`, `account_number`, `account_name`, số tiền đơn và nội dung suy ra từ `content_template` (thay thế `{id}`, `{phone}`, `{pitch}`).
- **BR-03 (`STATED`):** Phía khách hàng trên Mobile App giữ đúng quy ước ẩn tên ngân hàng thụ hưởng theo Phase 21B (chỉ hiển thị Số tài khoản, Tên chủ tài khoản, Số tiền, Nội dung chuyển khoản, Lời dặn và Mã QR).

---

## 7. Edge Cases & Errors
- **EC-01 (`FR-03`):** Nếu bản ghi dịch vụ cũ trong DB chứa mã phân loại lạ/chưa map (hoặc `null`/rỗng), hiển thị nhãn tiếng Việt dự phòng (VD: `"Khác"`) thay vì chuỗi rỗng hoặc mã tiếng Anh.
- **EC-02 (`FR-04`):** Nội dung tiêu đề kèo hoặc địa chỉ sân rất dài trong bảng Ghép Trận không được đẩy tràn cột sang các cột kế bên (xử lý wrap hoặc `text-overflow: ellipsis` có kiểm soát).
- **EC-03 (`FR-05`):** Ảnh `qr_image_url` lưu trong DB ở dạng chuỗi Base64 Data URI (`data:image/png;base64,...`) — Mobile App phải giải mã và render được cả Base64 lẫn URL HTTP (tái sử dụng `AppImage` widget sẵn có trong `mobile_app/lib/widgets/app_image.dart`).
- **EC-04 (`FR-06`):** Nếu nhân viên mở modal Đặt Sân Tại Quầy, chọn dịch vụ rồi bấm Hủy/Đóng modal, lần mở tiếp theo số lượng dịch vụ đã chọn phải được reset về `0`.

---

## 8. Dependencies & Assumptions
- **Assumptions (`ASSUMED`):**
  1. Ở Mục 6 (`FR-06`), vì yêu cầu bị ngắt ở dòng `"Bổ sung UI"`, đặc tả giả định nhân viên cần đầy đủ luồng end-to-end: chọn số lượng dịch vụ theo danh mục, tự cộng vào tổng tiền hiển thị và gửi kèm `services: [{ service_id, quantity }]` lên `POST /api/bookings/desk` để lưu vào `booking_services`.
  2. Ở Mục 3 (`FR-03`), ánh xạ nhãn tiếng Việt mặc định: `fnb` / `drink` $\rightarrow$ `"Ăn uống & Giải khát"`, `rental` / `equipment` $\rightarrow$ `"Cho thuê dụng cụ"`, `medical` $\rightarrow$ `"Y tế & Chăm sóc"`, `event` $\rightarrow$ `"Nhân sự & Sự kiện"`, khác $\rightarrow$ `"Khác"`.
  3. Ở Mục 2 (`FR-02`), phạm vi chuẩn hóa bao gồm `ConfirmContext.jsx` (Confirm Modal + Toast) và các hộp thông báo alert/toast trên các trang Web chính (`HomePage`, `CustomerBookingPage`, `CustomerHistoryPage`, `MatchmakingPage`, `StaffDashboard`, `AdminDashboard`, `LoginPage`).
- **Dependencies kỹ thuật hiện có:**
  - `GET /api/payment-settings` và `PUT /api/payment-settings` đã tồn tại tại `backend/routes/paymentSettingsRoutes.js`.
  - `createDeskBooking` tại `backend/controllers/bookingController.js:441-545` đã có logic lưu `booking_services` (cần xác minh định dạng input ở `ST-06`).
  - `AppImage` tại `mobile_app/lib/widgets/app_image.dart` đã hỗ trợ render Base64 & HTTP URL.

---

## 9. Open Questions (`OPEN`)
1. **OQ-01 (`FR-06`):** Khi đặt sân tại quầy, bạn có muốn hiển thị bộ lọc **4 tab danh mục dịch vụ** ngay trong modal Đặt Sân Tại Quầy giống trang đặt sân online, hay chỉ cần danh sách cuộn gọn nhóm theo danh mục?
2. **OQ-02 (`FR-02`):** Vị trí hiển thị Toast thông báo chuẩn trên Web bạn ưu tiên **góc trên bên phải (`top-right`)** hay **góc dưới bên phải (`bottom-right`)**?
3. **OQ-03 (`FR-05`):** Trên Mobile App, ngoài việc đồng bộ cấu hình thanh toán từ API, bạn có muốn đổi luôn nhãn nút `'💳 Trả VietQR'` trên thẻ vé [`digital_pass_card.dart:197`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/widgets/digital_pass_card.dart#L197) thành `'💳 Chuyển Khoản'` cho đồng nhất với Phase 21B không?

---

## 10. Sub-task Contracts

### `ST-01` — Xóa Khu Vực "Gợi Ý Tài Khoản Demo" Trên Trang Đăng Nhập
- **Goal:** Gỡ bỏ hoàn toàn khối hiển thị gợi ý tài khoản demo khỏi giao diện đăng nhập Web.
- **Traces to:** `FR-01`
- **Inputs / Preconditions:** File `frontend/src/pages/LoginPage.jsx` hiện có khối JSX gợi ý tài khoản demo tại dòng 336–352.
- **Outputs / Deliverables:** `LoginPage.jsx` không còn chứa khu vực gợi ý tài khoản demo, bố cục form đăng nhập vẫn cân đối.
- **Acceptance Criteria:**
  - [ ] Truy cập `/login` trên Web: không hiển thị chuỗi `"Gợi ý tài khoản demo"` hay các tài khoản mẫu (`0987654321`, `admin`, `staff1`, `123456`).
  - [ ] Đăng nhập với tài khoản Customer, Staff, Admin vẫn hoạt động bình thường.
  - [ ] `npm --prefix frontend run build` đạt 0 lỗi.
- **Depends on:** None
- **Out of scope:** Không sửa logic xác thực hay màn hình đăng nhập Mobile App.
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-02` — Việt Hóa Cột "Phân Loại" Trong Bảng Giá Dịch Vụ & Tiện Ích Admin
- **Goal:** Chuyển toàn bộ giá trị hiển thị của cột/trường Phân Loại dịch vụ sang nhãn tiếng Việt chuẩn.
- **Traces to:** `FR-03`
- **Inputs / Preconditions:** `frontend/src/pages/AdminDashboard.jsx` (bảng dịch vụ quanh dòng 2490) và dữ liệu `category` trả về từ `GET /api/services`.
- **Outputs / Deliverables:** Hàm ánh xạ chuẩn hóa `category` sang tiếng Việt (hỗ trợ cả mã mới `fnb`, `rental`, `medical`, `event` lẫn mã cũ nếu có `drink`, `equipment` và fallback `"Khác"`), áp dụng nhất quán cho bảng hiển thị và badge/bộ lọc.
- **Acceptance Criteria:**
  - [ ] Mở tab Quản lý Dịch vụ trên Admin Dashboard: 100% dòng trong cột **Phân Loại** hiển thị tiếng Việt, không còn mã tiếng Anh thô (`fnb`, `rental`, `medical`, `event`, `drink`, `equipment`).
  - [ ] Khi tạo mới hoặc sửa dịch vụ, nhãn phân loại hiển thị đúng tiếng Việt tương ứng ngay sau khi lưu.
  - [ ] Bản ghi có `category` lạ/rỗng hiển thị `"Khác"` không gây lỗi.
- **Depends on:** None
- **Out of scope:** Không đổi giá trị mã `category` lưu trong cột DB (tránh ảnh hưởng API/filter hiện có).
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-03` — Căn Chỉnh Layout & Thẳng Hàng Bảng Điều Hành Ghép Trận Admin
- **Goal:** Sửa triệt để lỗi lệch cột giữa Header và Body và thống nhất căn lề bảng *Bảng Điều Hành Ghép Trận & Kiểm Duyệt Kèo*.
- **Traces to:** `FR-04`
- **Inputs / Preconditions:** `frontend/src/pages/AdminDashboard.jsx` (Tab 7 Quản lý Ghép trận, quanh dòng 2978–3120) và CSS bảng liên quan trong `App.css` / `index.css`.
- **Outputs / Deliverables:** Bảng có cấu trúc cột (`colgroup` / width rõ ràng, `table-layout: fixed` hoặc tỷ lệ cột nhất quán), căn lề đồng bộ (text trái, badge/trạng thái giữa, nút thao tác căn phải/giữa, không tràn chữ), bọc `overflow-x: auto` cho màn hình hẹp.
- **Acceptance Criteria:**
  - [ ] Kiểm tra trên màn hình 1440px và 1280px: mọi cột tiêu đề (`<th>`) thẳng hàng tuyệt đối với ô dữ liệu (`<td>`) tương ứng.
  - [ ] Dữ liệu văn bản dài (tiêu đề kèo, địa chỉ sân) xuống dòng gọn hoặc cắt gọn đúng cột, không đẩy lệch cột Trạng thái và Thao tác.
  - [ ] Các nút `Khóa Kèo` và `Xóa Bài` hiển thị gọn, không bị vỡ dòng chồng lấn.
- **Depends on:** None
- **Out of scope:** Không thay đổi logic lọc/tìm kiếm hay API ghép trận.
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-04` — Chuẩn Hóa Hệ Thống Thông Báo Web (Toast, Alert, Confirm Modal)
- **Goal:** Đưa toàn bộ hộp thoại thông báo trên Web về một hệ thống thiết kế thống nhất theo Design System Swiss Athletic.
- **Traces to:** `FR-02`, `NFR-01`
- **Inputs / Preconditions:** `frontend/src/context/ConfirmContext.jsx` và các cơ chế Toast/Alert nội bộ rải rác trong `frontend/src/pages/*` và `frontend/src/components/*`.
- **Outputs / Deliverables:**
  - Nâng cấp `ConfirmContext.jsx` (hoặc bổ sung `NotificationContext` tích hợp) cung cấp chuẩn thống nhất cho `Toast` (4 loại: `success`, `error`, `warning`, `info`) và `ConfirmModal` (xác nhận / cảnh báo nguy hiểm) với token Swiss (nền trắng, viền `1px`, dải màu trái ngữ nghĩa, bo góc chuẩn, typography nhất quán, vị trí cố định).
  - Thay thế các hộp thông báo/toast tự chế lệch style ở các trang chính sang dùng chung chuẩn này.
- **Acceptance Criteria:**
  - [ ] Kích hoạt thông báo Thành công, Lỗi, Cảnh báo và Modal Xác nhận trên các trang (`Login`, `Booking`, `History`, `Matchmaking`, `Staff`, `Admin`): tất cả dùng chung 1 kiểu màu sắc, bo góc, font chữ và vị trí xuất hiện.
  - [ ] Không còn tồn tại hộp thoại lệch phong cách hoặc `window.alert`/`window.confirm` mặc định của trình duyệt.
  - [ ] `npm --prefix frontend run build` đạt 0 lỗi.
- **Depends on:** None *(nên xác nhận `OQ-02` về vị trí Toast trước khi chốt cuối)*
- **Out of scope:** Không thay đổi SnackBar/Dialog trên Mobile App Flutter.
- **Size:** `M` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-05` — Đồng Bộ Cấu Hình Thanh Toán & Mã QR Từ Backend Sang Mobile App
- **Goal:** Đảm bảo Mobile App luôn lấy và hiển thị đúng cấu hình thanh toán & mã QR mới nhất mà Admin đã lưu trên Web.
- **Traces to:** `FR-05`, `NFR-02`, `BR-02`, `BR-03`
- **Inputs / Preconditions:** Backend đã có `GET /api/payment-settings`; Mobile App hiện đang đọc cứng từ `.env` tại `mobile_app/lib/core/constants.dart:100-109` và `mobile_app/lib/screens/ticket_detail_screen.dart:1041-1120`.
- **Outputs / Deliverables:**
  - Khai báo endpoint `paymentSettings = '/payment-settings'` trong `mobile_app/lib/core/api_endpoints.dart`.
  - Cập nhật `ticket_detail_screen.dart`: khi mở BottomSheet chuyển khoản (hoặc tải chi tiết vé), gọi `GET /api/payment-settings` để lấy `account_name`, `account_number`, `bank_code`, `qr_image_url`, `instructions`, `content_template`.
  - Nếu có `qr_image_url` (Base64 hoặc URL) $\rightarrow$ hiển thị qua `AppImage`; nếu trống $\rightarrow$ sinh URL VietQR động theo `bank_code`, `account_number`, `account_name`, số tiền và nội dung nội suy từ `content_template`.
  - Fallback an toàn về `ApiConstants` nếu lỗi mạng (`NFR-02`), ẩn tên ngân hàng thụ hưởng (`BR-03`).
- **Acceptance Criteria:**
  - [ ] **Case 1 (Đổi STK / Tên / Cú pháp):** Admin đổi Số tài khoản, Tên chủ tài khoản, `content_template` trên Web Tab 8 và bấm Lưu $\rightarrow$ Mở vé trên Mobile App bấm Chuyển Khoản: hiển thị ngay STK mới, Tên mới, Nội dung mới và mã QR động mới (không cần build lại App hay sửa `.env`).
  - [ ] **Case 2 (Upload ảnh QR tĩnh):** Admin tải ảnh QR từ máy tính lên Web Tab 8 và bấm Lưu $\rightarrow$ Mở vé trên Mobile App: hiển thị đúng ảnh QR Base64 Admin vừa tải lên.
  - [ ] **Case 3 (Xóa ảnh QR tĩnh):** Admin xóa ảnh QR để quay về QR tự động $\rightarrow$ Mobile App tự quay về hiển thị mã QR động theo tài khoản đã cấu hình.
  - [ ] **Case 4 (Mất mạng):** Khi API lỗi, App không crash và hiển thị giá trị fallback an toàn.
- **Depends on:** None
- **Out of scope:** Không thay đổi luồng xác nhận `paid` tại quầy.
- **Size:** `M` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-06` — Xác Minh Backend API & Bổ Sung UI Chọn Dịch Vụ Trong Đặt Sân Tại Quầy
- **Goal:** Cho phép nhân viên lễ tân chọn Dịch vụ & Tiện ích đi kèm ngay trong luồng Đặt Sân Tại Quầy và lưu đồng bộ vào đơn đặt sân.
- **Traces to:** `FR-06`, `BR-01`
- **Inputs / Preconditions:** `frontend/src/pages/StaffDashboard.jsx` (modal Đặt Sân Tại Quầy), `GET /api/services`, và `POST /api/bookings/desk` (`backend/controllers/bookingController.js:441-545`).
- **Outputs / Deliverables:**
  - Xác minh `createDeskBooking` trong `bookingController.js` nhận mảng `services: [{ service_id, quantity }]`, xác thực dịch vụ đang mở bán và lưu vào `booking_services` + trả về tổng tiền chính xác.
  - Bổ sung UI chọn dịch vụ trong modal Đặt Sân Tại Quầy (`StaffDashboard.jsx`): danh sách dịch vụ `is_active = 1` (nhãn phân loại tiếng Việt), bộ đếm `[-] [SL] [+]`, hiển thị rõ `Tiền sân + Tiền dịch vụ = Tổng cộng`, reset về 0 khi đóng modal (`EC-04`).
- **Acceptance Criteria:**
  - [ ] Mở modal *Đặt Sân Tại Quầy* trên `StaffDashboard`: hiển thị danh sách các dịch vụ đang mở bán (`is_active = 1`), không hiển thị món đang tạm ngưng.
  - [ ] Tăng/giảm số lượng dịch vụ: tổng tiền tạm tính tự động cộng/trừ chính xác theo thời gian thực (`Tiền sân + Tiền dịch vụ`).
  - [ ] Bấm xác nhận đặt sân tại quầy có chọn 2 món dịch vụ $\rightarrow$ Mở chi tiết đơn vừa tạo trên Staff/Admin: hiển thị đầy đủ 2 món dịch vụ với đúng số lượng và tổng tiền hóa đơn đã bao gồm tiền dịch vụ.
  - [ ] Đóng modal và mở lại cho đơn mới: số lượng dịch vụ đã chọn trước đó được reset về 0.
- **Depends on:** `ST-02` *(tái sử dụng ánh xạ nhãn phân loại dịch vụ tiếng Việt cho đồng nhất)*
- **Out of scope:** Không thay đổi luồng gọi thêm dịch vụ phát sinh (POS) cho đơn đã check-in sẵn có.
- **Size:** `M` | **Status:** `PLANNED` | **Basis:** `STATED` + `ASSUMED`

---

### `ST-07` — Khắc Phục Lỗi Biên Dịch `flutter run` Tại `ticket_detail_screen.dart`
- **Goal:** Sửa lỗi undefined getter `_booking` tại `mobile_app/lib/screens/ticket_detail_screen.dart:1157-1158` bằng cách dùng đúng biến trạng thái `_detailData` và `widget.initialBooking` của `_TicketDetailScreenState`.
- **Traces to:** `FR-05`
- **Inputs / Preconditions:** Lỗi biên dịch `assembleDebug` (`The getter '_booking' isn't defined for the type '_TicketDetailScreenState'`).
- **Outputs / Deliverables:** `ticket_detail_screen.dart` nội suy `{phone}` và `{pitch}` từ `_detailData` / `widget.initialBooking`, không còn lỗi biên dịch Dart.
- **Acceptance Criteria:**
  - [ ] Không còn tham chiếu `_booking` trong `mobile_app/lib/screens/ticket_detail_screen.dart`.
  - [ ] Chạy `flutter run` biên dịch và khởi chạy thành công trên thiết bị Android thật (`23049RAD8C`).
- **Depends on:** `ST-05`
- **Out of scope:** Không sửa các màn hình Mobile khác.
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-08` — Xác Thực Base URL & Fallback Host An Toàn Trong `mobile_app`
- **Goal:** Ngăn chặn triệt để lỗi Dio khởi tạo với URL rỗng host (`http://:5000/api`) do biến môi trường trống hoặc `API_BASE_URL` sai định dạng.
- **Traces to:** `FR-07`
- **Inputs / Preconditions:** `mobile_app/lib/core/constants.dart` (chỉ kiểm tra `null` mà không kiểm tra chuỗi rỗng/host hợp lệ) và `mobile_app/assets/env/.env` (dòng 19 đang chứa `API_BASE_URL=http://:5000/api`).
- **Outputs / Deliverables:**
  - Nâng cấp `ApiConstants` (`constants.dart`): thêm helper `_getNonEmptyEnv` và `_isValidHttpUrl` (kiểm tra `Uri.tryParse` có `http`/`https` và `host.isNotEmpty`) cho `baseUrl`, `localLanIp`, `port`.
  - Sửa cấu hình trong `mobile_app/assets/env/.env` bỏ dòng URL thiếu host để sử dụng đúng `LAN_IP` + `BACKEND_PORT` (hoặc URL Tunnel hợp lệ).
- **Acceptance Criteria:**
  - [ ] Khi chạy `flutter run`, log `[API CLIENT] Khởi tạo Dio với Base URL:` hiển thị URL có host hợp lệ (VD: `http://<LAN_IP>:5000/api` hoặc `https://<tunnel>/api`), tuyệt đối không còn `http://:5000/api`.
  - [ ] Ngay cả khi `API_BASE_URL` bị để trống/sai định dạng (`http://:5000/api`) hoặc `LAN_IP=` trống, `ApiConstants.baseUrl` vẫn tự động fallback về host hợp lệ theo thiết bị.
- **Depends on:** None
- **Out of scope:** Không thay đổi logic Interceptor trong `api_client.dart`.
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-09` — Tối Ưu UI & Logic Hiển Thị Match Card Trên Mobile App
- **Goal:** Chuẩn hóa hiển thị Ngày/Giờ (`DD/MM/YYYY`, ẩn icon lịch khi ngày rỗng), khử trùng lặp Tiêu đề và chuẩn hóa định dạng văn bản trên Match Card trong `matchmaking_screen.dart` & `match_post_model.dart`.
- **Traces to:** `FR-08`
- **Inputs / Preconditions:** `mobile_app/lib/screens/matchmaking_screen.dart` và `mobile_app/lib/models/match_post_model.dart`.
- **Outputs / Deliverables:**
  - `_formatDate` trả về `DD/MM/YYYY` hoặc `''`; ẩn icon lịch và khoảng trống khi ngày rỗng; chỉ hiện giờ khi có giờ hợp lệ.
  - `_buildCleanTitle` loại bỏ phân đoạn trùng lặp trong tiêu đề và tránh lặp thừa tên sân.
  - `_normalizeText` chuẩn hóa chữ hoa đầu câu/khoảng trắng; bổ sung đủ map tiếng Việt cho `priceShareLabel` & `skillLevelLabel` (khớp Web).
  - Giữ nguyên bố cục card, màu xanh lá `AppColors.primary` và 2 nút `Gọi Điện` / `Copy Zalo`.
- **Acceptance Criteria:**
  - [ ] Kèo có `match_date` hợp lệ hiển thị `[Calendar Icon] DD/MM/YYYY` ngay cạnh giờ đá.
  - [ ] Kèo có `match_date` `null`/rỗng ẩn hoàn toàn Calendar icon và không có khoảng trống thừa trước giờ đá.
  - [ ] Tiêu đề không còn lặp từ/phân đoạn trùng nhau; toàn bộ nhãn trình độ, cưa tiền và mô tả hiển thị tiếng Việt chuẩn, sạch khoảng trắng.
  - [ ] Bố cục card, màu xanh lá và 2 nút `Gọi Điện` / `Copy Zalo` giữ nguyên.
- **Depends on:** None
- **Out of scope:** Không sửa BottomSheet đăng bài hay bản đồ Web.
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-10` — Web: Bổ Sung Chọn Lịch & Khung Giờ Vào Form Đăng Kèo Và Match Card (`MatchmakingPage.jsx`)
- **Goal:** Cho phép người dùng Web chọn Ngày thi đấu (`match_date`) và Khung giờ (`start_time` – `end_time`) khi đăng kèo ghép trận và hiển thị rõ trên thẻ kèo.
- **Traces to:** `FR-09`
- **Inputs / Preconditions:** `frontend/src/pages/MatchmakingPage.jsx` hiện chưa có input ngày/giờ trong `formData` và modal đăng bài.
- **Outputs / Deliverables:** Input chọn ngày (`date`) và khung giờ (`time` bắt đầu/kết thúc) trong modal đăng bài Web; gửi kèm `match_date`, `start_time`, `end_time` lên `POST /api/matchmaking`; hiển thị `DD/MM/YYYY` + khung giờ trên thẻ kèo Web (ẩn nếu trống).
- **Acceptance Criteria:**
  - [ ] Mở modal Đăng Kèo trên Web: chọn được Ngày đá và Khung giờ bắt đầu/kết thúc.
  - [ ] Sau khi đăng thành công, thẻ kèo trên Web và Mobile đều hiển thị đúng ngày `DD/MM/YYYY` và khung giờ đã chọn.
  - [ ] `npm --prefix frontend run build` đạt 0 lỗi.
- **Depends on:** None
- **Out of scope:** Không thay đổi bản đồ Leaflet.
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-11` — Mobile App: Đồng Bộ Form Đăng Kèo (Chọn Loại Sân, Chọn Lịch & Link Sân Google Maps)
- **Goal:** Đồng bộ BottomSheet Đăng Kèo trên Mobile App giống Web: chọn 4 Loại sân (`Sân 5`, `Sân 7`, `Sân 11`, `Futsal`) thay vì chi tiết sân, hỗ trợ chọn Lịch (`DatePicker`) + Khung giờ (`TimePicker`), ô nhập Link Google Maps sân và mở link bản đồ ngay trên Match Card.
- **Traces to:** `FR-09`
- **Inputs / Preconditions:** `mobile_app/lib/screens/matchmaking_screen.dart` (`_CreatePostSheet` hiện dùng dropdown chọn tên sân cụ thể, nhập tay ngày `YYYY-MM-DD`, chưa có ô `google_maps_url`).
- **Outputs / Deliverables:** Bộ chọn 4 Loại sân, ô Tên sân/Khu vực, ô Link Google Maps sân, DatePicker chọn lịch + TimePicker chọn giờ trong `_CreatePostSheet`; gửi `pitch_type`, `pitch_address`, `google_maps_url`, `match_date`, `start_time`, `end_time`; hiển thị link mở Google Maps trên Match Card khi bài đăng có link/tọa độ.
- **Acceptance Criteria:**
  - [ ] Mở form Đăng Kèo trên App: chỉ chọn 4 Loại sân (`Sân 5`, `Sân 7`, `Sân 11`, `Futsal`), không bắt chọn sân chi tiết.
  - [ ] Bấm vào ô Ngày đá mở lịch (`DatePicker`), bấm ô Giờ mở `TimePicker`, có ô dán Link Google Maps sân.
  - [ ] Kèo đăng từ App có link Google Maps hiển thị nút mở bản đồ trên cả Match Card App và bản đồ Web.
- **Depends on:** `ST-09`
- **Out of scope:** Không thêm bản đồ tương tác vào Mobile App.
- **Size:** `M` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-12` — Mobile App: Sửa Lỗi Mở Link Google Maps (Android 11+) & Cập Nhật Chữ Dưới Mã QR Check-in
- **Goal:** Khắc phục triệt để lỗi bấm link Google Maps không phản hồi trên Android và cập nhật nhãn dưới mã QR chi tiết đơn thành `"Mã QR check-in vào sân"`.
- **Traces to:** `FR-10`
- **Inputs / Preconditions:** `mobile_app/android/app/src/main/AndroidManifest.xml` thiếu `<queries>` cho `https`/`http`/`tel`; `matchmaking_screen.dart` bị chặn bởi `canLaunchUrl`; `ticket_detail_screen.dart:703` đang hiển thị chuỗi dài cũ.
- **Outputs / Deliverables:**
  - Thêm `<intent>` cho `https`, `http`, `geo`, `tel` trong `AndroidManifest.xml`.
  - Bổ sung `_openGoogleMaps` gọi trực tiếp `launchUrl` (`externalApplication` $\rightarrow$ fallback `platformDefault`, tự thêm `https://` nếu thiếu) cùng vùng chạm `InkWell` dễ bấm.
  - Đổi text dòng 703 `ticket_detail_screen.dart` thành `"Mã QR check-in vào sân"`.
- **Acceptance Criteria:**
  - [ ] Bấm `Mở Google Maps →` trên thẻ kèo Mobile App: mở ứng dụng Google Maps hoặc trình duyệt thành công.
  - [ ] Mở chi tiết đơn trên Mobile App: hàng chữ ngay dưới mã QR hiển thị chính xác `"Mã QR check-in vào sân"`.
- **Depends on:** `ST-11`
- **Out of scope:** Không sửa mã QR chuyển khoản trong BottomSheet thanh toán.
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-13` — Web: Bổ Sung Hiệu Ứng Micro-Interaction Nhẹ Cho Thanh Navigation Bar
- **Goal:** Tăng cảm giác mượt mà, hiện đại nhưng vẫn giữ sự tối giản Swiss Athletic cho thanh điều hướng Web (`Navbar.jsx` & `App.css`).
- **Traces to:** `FR-11`
- **Inputs / Preconditions:** `frontend/src/components/Navbar.jsx` hiện dùng style tĩnh không có hover/active transition và chưa đổi trạng thái khi cuộn trang.
- **Outputs / Deliverables:**
  - Bộ class CSS chuẩn `.swiss-navbar`, `.swiss-navbar.scrolled`, `.swiss-nav-brand`, `.swiss-nav-dot`, `.swiss-nav-item`, `.swiss-nav-primary`, `.swiss-nav-outline`, `.swiss-nav-danger` trong `frontend/src/App.css`.
  - Cập nhật `Navbar.jsx` tích hợp `useLocation()` (highlight trang hiện tại), scroll listener (thu gọn nhẹ + glass shadow khi cuộn) và các class hiệu ứng mượt.
- **Acceptance Criteria:**
  - [ ] Di chuột qua từng mục menu: gạch chân `2px` màu xanh trượt mượt, chữ chuyển xanh `#059669`, mục đang mở luôn giữ trạng thái active.
  - [ ] Cuộn trang xuống: thanh Navbar chuyển mượt sang hiệu ứng kính mờ + đổ bóng mảnh.
  - [ ] `npm --prefix frontend run build` đạt 0 lỗi.
- **Depends on:** None
- **Out of scope:** Không thay đổi cấu trúc route hay phân quyền menu.
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED` + `PROPOSED`

---

### `ST-14` — Mobile App: Bấm Icon Lịch Mở `DatePicker` Chọn Ngày Trên Màn Hình Đặt Sân
- **Goal:** Kích hoạt thao tác bấm vào icon lịch (và thẻ ngày đang chọn) tại `booking_screen.dart` để mở lịch chọn ngày linh hoạt đồng bộ real-time Socket.io.
- **Traces to:** `FR-12`
- **Inputs / Preconditions:** `mobile_app/lib/screens/booking_screen.dart` hiện chỉ có dải chọn nhanh 14 ngày và icon `Icons.event_available` tĩnh không bấm được.
- **Outputs / Deliverables:** Hàm `_changeSelectedDate(DateTime)` dùng chung (nhả slot cũ + đổi phòng Socket + tải lại slot) và `_openDatePicker()` gắn vào `InkWell` bọc icon lịch & thẻ ngày đang chọn.
- **Acceptance Criteria:**
  - [ ] Bấm vào icon lịch trên màn hình Đặt Sân Mobile App: mở `DatePicker` chọn được ngày bất kỳ từ hôm nay đến 90 ngày tới.
  - [ ] Sau khi chọn ngày mới: ngày đang chọn cập nhật đúng, slot giữ cũ (nếu có) được nhả, và ma trận giờ trống tải lại theo ngày mới.
- **Depends on:** None
- **Out of scope:** Không bỏ dải chọn nhanh 14 ngày hiện có.
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-15` — Backend & Web Admin: Hỗ Trợ Cấp Tài Khoản Quyền Admin Trong Mục Cấp Tài Khoản Mới
- **Goal:** Mở rộng API `/api/auth/create-staff`, `/api/auth/staff`, `DELETE /api/auth/staff/:id` và form *Cấp Tài Khoản Mới* trên `AdminDashboard.jsx` để Admin có thể cấp tài khoản quyền `admin` hoặc `staff` an toàn.
- **Traces to:** `FR-13`
- **Inputs / Preconditions:** `backend/controllers/authController.js` đang hardcode `role = 'staff'`; `AdminDashboard.jsx` chưa có ô chọn quyền tài khoản.
- **Outputs / Deliverables:**
  - `authController.js`: `createStaff` nhận `role` (`'staff'` | `'admin'`, whitelist); `getAllStaff` trả về cả `admin` & `staff`; `deleteStaff` chặn xóa chính mình và chặn xóa tài khoản gốc `admin`.
  - `AdminDashboard.jsx`: Thêm bộ chọn quyền (`Nhân viên Lễ tân` / `Quản trị viên Admin`) trong form tạo mới, hiển thị badge vai trò trên bảng danh sách và ẩn nút xóa đối với tài khoản đang đăng nhập / `admin` gốc.
- **Acceptance Criteria:**
  - [ ] Admin chọn quyền **Quản trị viên (Admin)** trong form cấp tài khoản và bấm tạo: tài khoản mới được lưu với `role = 'admin'`, hiển thị ngay trên bảng kèm badge `ADMIN`, và đăng nhập vào được `/admin`.
  - [ ] Admin tạo tài khoản quyền **Nhân viên (`staff`)** vẫn hoạt động như cũ.
  - [ ] Không thể xóa tài khoản `admin` gốc hoặc tài khoản đang đăng nhập.
  - [ ] `npm --prefix frontend run build` đạt 0 lỗi và `node -c backend/controllers/authController.js` PASS.
- **Depends on:** None
- **Out of scope:** Không thay đổi luồng đăng ký khách hàng (`/api/auth/register`).
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED` + `PROPOSED`

---

### `ST-16` — Mobile App: Khắc Phục Tràn Giao Diện Nút Hủy Sân & Bỏ Nút Tạo Kèo Nhanh Khi Đặt Sân Thành Công
- **Goal:** Triệt tiêu lỗi tràn màn hình ngang (`RenderFlex overflow`) ở cụm nút chứa nút `Hủy Sân` trên `DigitalPassCard` và bỏ nút tạo kèo nhanh trong popup đặt sân thành công.
- **Traces to:** `FR-14`
- **Inputs / Preconditions:** `mobile_app/lib/widgets/digital_pass_card.dart:192-224` dùng `Row` cho 3 nút; `mobile_app/lib/screens/booking_screen.dart:672-696` có nút `Tạo Kèo Tìm Đối`.
- **Outputs / Deliverables:**
  - `digital_pass_card.dart`: Chuyển cụm nút hành động sang `Wrap(alignment: WrapAlignment.end, spacing: 8, runSpacing: 8)`.
  - `booking_screen.dart`: Xóa nút `Tạo Kèo Tìm Đối` khỏi dialog `"Đặt sân thành công!"`.
- **Acceptance Criteria:**
  - [ ] Xem danh sách vé trên điện thoại màn hình nhỏ: cụm nút `Chuyển Khoản` / `Chi Tiết Đơn` / `Hủy Sân` tự xuống dòng gọn gàng, 0 cảnh báo `RenderFlex overflow`.
  - [ ] Đặt sân thành công trên Mobile App: hộp thoại thông báo không còn nút `"Tạo Kèo Tìm Đối"`.
- **Depends on:** None
- **Out of scope:** Không ảnh hưởng tab Ghép Trận chính.
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-17` — Mobile App: Khắc Phục Lỗi Tràn Giao Diện Màn Hình Quản Trị Admin (`admin_dashboard_screen.dart`)
- **Goal:** Xóa sạch các lỗi `RenderFlex overflow` ở dòng tiêu đề Hiệu suất + badge ngày, biểu đồ 7 ngày và danh sách đơn chờ duyệt phần đuôi trên `admin_dashboard_screen.dart`.
- **Traces to:** `FR-15`
- **Inputs / Preconditions:** `mobile_app/lib/screens/admin_dashboard_screen.dart` dòng 631–648, 1011–1048, 1315–1336.
- **Outputs / Deliverables:** Bọc `Expanded`/`Flexible` cho tiêu đề + badge ngày và dòng đơn chờ duyệt; nâng chiều cao biểu đồ 7 ngày và dùng `FittedBox(fit: BoxFit.scaleDown)` cho nhãn tiền & nhãn ngày.
- **Acceptance Criteria:**
  - [ ] Mở màn hình Quản Trị Admin trên điện thoại thật ở mọi bộ lọc (Hôm nay / Theo Ngày / Theo Tháng / Theo Năm / Tất cả): 0 cảnh báo tràn vàng-đen `RenderFlex overflow`.
- **Depends on:** None
- **Out of scope:** Không đổi logic tính doanh thu.
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-18` — Backend & Web Admin: Tab Quản Lý Tài Khoản Khách Hàng (Khóa, Xóa, Loại Hội Viên)
- **Goal:** Xây dựng đầy đủ API và giao diện Web Admin để quản trị tài khoản khách hàng (Khóa/Mở khóa, Xóa, đổi Loại hội viên).
- **Traces to:** `FR-16`
- **Inputs / Preconditions:** Bảng `customers` chưa có cột `membership_tier`; `authRoutes.js` chưa có nhóm route `/customers`; `AdminDashboard.jsx` chưa có tab Khách hàng.
- **Outputs / Deliverables:**
  - `backend/config/db.js`: tự động `ALTER TABLE customers ADD COLUMN membership_tier VARCHAR(30) DEFAULT 'standard'`.
  - `backend/controllers/authController.js` & `authRoutes.js`: 4 API bảo vệ bởi `requireRole(['admin'])`: `GET /api/auth/customers`, `PATCH /api/auth/customers/:id/toggle-status`, `PATCH /api/auth/customers/:id/membership`, `DELETE /api/auth/customers/:id`.
  - `frontend/src/pages/AdminDashboard.jsx`: Tab `👥 Khách Hàng` kèm 4 thẻ KPI, tìm kiếm, lọc trạng thái/hạng hội viên, chọn Loại hội viên, nút Khóa/Mở khóa và nút Xóa.
- **Acceptance Criteria:**
  - [ ] Mở Tab `👥 Khách Hàng` trên Web Admin: hiển thị danh sách khách hàng thật từ MySQL kèm số đơn và tổng chi tiêu.
  - [ ] Bấm **Khóa** tài khoản: `is_active` chuyển `0`, khách không đăng nhập được nữa; bấm **Mở khóa** hoạt động lại bình thường.
  - [ ] Đổi **Loại hội viên** (`Thường` / `Bạc` / `Vàng` / `VIP`): lưu vào DB và giữ nguyên khi F5.
  - [ ] Bấm **Xóa** khách hàng: gỡ liên kết đơn cũ an toàn và xóa khỏi danh sách không lỗi FK.
  - [ ] `node -c` Backend & `npm --prefix frontend run build` đạt 0 lỗi.
- **Depends on:** None
- **Out of scope:** Không thêm logic tự động giảm giá theo hạng hội viên vào công thức tính tiền sân trong lượt này.
- **Size:** `M` | **Status:** `PLANNED` | **Basis:** `STATED` + `PROPOSED`

---

### `ST-19` — Backend, Mobile App & Web: Đồng Bộ Hiển Thị Loại Hội Viên Trên Màn Hình Tài Khoản Giống Web
- **Goal:** Trả về trường `membership_tier` thật từ CSDL trong API xác thực/hồ sơ và thay thế nhãn cứng `"HỘI VIÊN THÂN THIẾT"` trên Mobile App (`ProfileTab`) cũng như đồng bộ badge Web (`Navbar.jsx`) theo đúng 4 hạng hội viên của Web Admin.
- **Traces to:** `FR-17`
- **Inputs / Preconditions:** `authController.js` (`getProfile`, `customerLogin`, `customerRegister`) chưa trả về `membership_tier`; `UserModel` chưa có field `membershipTier`; `main_tab_screen.dart:350` đang hardcode `'HỘI VIÊN THÂN THIẾT'`; `Navbar.jsx:172` đang hardcode `'HỘI VIÊN'`.
- **Outputs / Deliverables:**
  - `backend/controllers/authController.js`: Trả về `COALESCE(membership_tier, 'standard') AS membership_tier` trong `getProfile`, `customerLogin` và mặc định `'standard'` trong `customerRegister`.
  - `mobile_app/lib/models/user_model.dart`: Thêm trường `membershipTier` (mặc định `'standard'`), getter `membershipTierLabel` (`THÀNH VIÊN THƯỜNG`, `🥈 HỘI VIÊN BẠC`, `🥇 HỘI VIÊN VÀNG`, `👑 HỘI VIÊN VIP`) và `membershipBadgeVariant`.
  - `mobile_app/lib/providers/auth_provider.dart`: Thêm hàm `refreshProfile()` gọi `GET /api/auth/me` và cập nhật `SharedPreferences`.
  - `mobile_app/lib/screens/main_tab_screen.dart`: Thay `'HỘI VIÊN THÂN THIẾT'` bằng `user.membershipTierLabel` + màu badge tương ứng từng hạng, thêm `RefreshIndicator` kéo xuống làm mới hạng hội viên ngay lập tức.
  - `frontend/src/components/Navbar.jsx`: Hiển thị đúng nhãn và màu badge hạng hội viên của khách hàng đang đăng nhập đồng bộ với Web Admin.
- **Acceptance Criteria:**
  - [ ] Admin đổi loại hội viên của khách hàng trên Web Admin (Thường / Bạc / Vàng / VIP) $\rightarrow$ Khách kéo xuống làm mới (hoặc đăng nhập lại) trên Mobile App: badge tài khoản hiển thị đúng hạng hội viên tương ứng, không còn chữ `"HỘI VIÊN THÂN THIẾT"`.
  - [ ] Thanh Navbar trên Web cũng hiển thị đúng hạng hội viên của khách hàng đang đăng nhập.
  - [ ] `node -c backend/controllers/authController.js` và `npm --prefix frontend run build` đạt 0 lỗi.
- **Depends on:** `ST-18`
- **Out of scope:** Không thêm quy tắc tự động thăng hạng hoặc chiết khấu tự động.
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED` + `PROPOSED`

---

### `ST-20` — Mobile App: Sửa Lỗi Null-Safety `UserModel.membershipTier` Trên Màn Hình Tài Khoản (`type 'Null' is not a subtype of type 'String'`)
- **Goal:** Khắc phục triệt để lỗi runtime `type 'Null' is not a subtype of type 'String' of 'function result'` xảy ra trên màn hình Tài khoản (`ProfileTab`) khi Hot Reload hoặc đọc instance `UserModel` cũ chưa có trường `membershipTier`.
- **Traces to:** `FR-17`
- **Inputs / Preconditions:** `mobile_app/lib/models/user_model.dart:8` khai báo `final String membershipTier;` non-nullable; khi Hot Reload (`r`) trên phiên đã đăng nhập, instance `UserModel` trong bộ nhớ giữ giá trị `null` cho trường mới thêm gây crash khi gọi `membershipTierLabel` / `membershipTier`.
- **Outputs / Deliverables:**
  - `mobile_app/lib/models/user_model.dart`: Chuyển `final String? membershipTier;` thành nullable, bổ sung getter an toàn `normalizedMembershipTier => (membershipTier ?? 'standard').toLowerCase()`, dùng `normalizedMembershipTier` trong `membershipTierLabel` và `toJson()`.
  - `mobile_app/lib/screens/main_tab_screen.dart`: Dùng `user?.normalizedMembershipTier` để chọn màu `SwissBadgeVariant` an toàn tuyệt đối.
- **Acceptance Criteria:**
  - [ ] Mở tab Tài khoản trên Mobile App (kể cả khi Hot Reload `r` lẫn Hot Restart `R`): hiển thị mượt không còn lỗi đỏ `type 'Null' is not a subtype of type 'String'`.
  - [ ] Kéo xuống làm mới hoặc đăng nhập lại vẫn hiển thị đúng hạng hội viên (`THÀNH VIÊN THƯỜNG` / `🥈 HỘI VIÊN BẠC` / `🥇 HỘI VIÊN VÀNG` / `👑 HỘI VIÊN VIP`).
- **Depends on:** `ST-19`
- **Out of scope:** Không thay đổi API Backend hay Web.
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED`

---

### `ST-21` — Full-Stack Real-Time: Tự Động Cập Nhật Hạng Hội Viên Tức Thì Trên App & Web Khi Admin Đổi Trên Web Admin
- **Goal:** Khi Admin đổi loại hội viên của một khách hàng trên Web Admin, cả Mobile App lẫn Web của khách hàng đó tự động đổi badge hạng hội viên ngay lập tức (real-time qua Socket.io + tự refresh khi bấm tab Tài khoản) mà không cần đăng xuất hay kéo làm mới thủ công.
- **Traces to:** `FR-17`
- **Inputs / Preconditions:** `updateCustomerMembership` chỉ ghi DB và trả HTTP response, chưa phát sự kiện Socket.io; `MainTabScreen` chưa tự gọi `refreshProfile()` khi chuyển sang tab Tài khoản.
- **Outputs / Deliverables:**
  - `backend/socket.js`: Thêm `broadcastCustomerMembershipUpdated({ customer_id, membership_tier })` phát sự kiện `customer:membership_updated`.
  - `backend/controllers/authController.js`: Gọi `broadcastCustomerMembershipUpdated` ngay sau khi `UPDATE customers SET membership_tier`.
  - `mobile_app/lib/providers/auth_provider.dart`: Thêm `updateMembershipTierLocally(String tier)` cập nhật state + `SharedPreferences`.
  - `mobile_app/lib/screens/main_tab_screen.dart`: Lắng nghe `customer:membership_updated` qua `SocketService` để đổi badge tức thì, đồng thời tự gọi `refreshProfile()` mỗi khi người dùng bấm mở tab Tài khoản.
  - `frontend/src/components/Navbar.jsx`: Lắng nghe `customer:membership_updated` qua `useSocket()` để cập nhật badge + `localStorage` tức thì trên Web.
- **Acceptance Criteria:**
  - [ ] Khách đang mở tab Tài khoản trên Mobile App (hoặc đang xem Web), Admin đổi loại hội viên trên Web Admin $\rightarrow$ badge trên App & Web tự đổi ngay lập tức mà không cần F5 hay đăng nhập lại.
  - [ ] `node -c backend/socket.js`, `node -c backend/controllers/authController.js`, `npm --prefix frontend run build` đạt 0 lỗi.
- **Depends on:** `ST-19`, `ST-20`
- **Out of scope:** Không phát thông báo push notification khi App đang tắt hoàn toàn.
- **Size:** `S` | **Status:** `PLANNED` | **Basis:** `STATED` + `PROPOSED`

---

## 11. Suggested Execution Order
- **Chạy song song được ngay (Parallel Track A — UI độc lập):** `ST-01` (`S`), `ST-02` (`S`), `ST-03` (`S`), `ST-05` (`M`).
- **Chuỗi phụ thuộc (Critical Path):**
  1. `ST-02` $\rightarrow$ `ST-06` (`M`, dùng chung nhãn phân loại tiếng Việt cho dịch vụ).
  2. `ST-04` (`M`, chuẩn hóa thông báo toàn Web — nên hoàn thành hoặc áp dụng luôn cho thông báo thành công/lỗi của `ST-06`).
- **Kiểm chứng tổng thể cuối cùng:** Build Web (`npm --prefix frontend run build`), kiểm thử thực tế 6 hạng mục trên Web & Mobile App, sau đó chạy `universal-project-knowledge-manager` để cập nhật `project-knowledge/`.
