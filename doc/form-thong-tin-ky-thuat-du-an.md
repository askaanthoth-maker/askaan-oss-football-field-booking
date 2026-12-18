# FORM TỔNG HỢP THÔNG TIN KỸ THUẬT DỰ ÁN

## 1. CÔNG NGHỆ SỬ DỤNG

* **Ngôn ngữ lập trình:**
  * Backend: JavaScript chạy trên Node.js (không khai báo trường `engines` cố định phiên bản Node.js trong file cấu hình) | Bằng chứng: `backend/package.json`, `backend/server.js`
  * Frontend Web: JavaScript chuẩn ES Module (`"type": "module"`) và JSX | Bằng chứng: `frontend/package.json`, `frontend/src/App.jsx`
  * Mobile App: Dart SDK phiên bản `^3.13.3` | Bằng chứng: `mobile_app/pubspec.yaml`
* **Framework chính:**
  * Backend: Express phiên bản `^4.19.2` | Bằng chứng: `backend/package.json`
  * Frontend Web: React phiên bản `^18.3.1`, React DOM phiên bản `^18.3.1`, Vite phiên bản `^5.3.1` | Bằng chứng: `frontend/package.json`
  * Mobile App: Flutter SDK | Bằng chứng: `mobile_app/pubspec.yaml`
* **Cơ sở dữ liệu:**
  * Hệ quản trị CSDL: MariaDB phiên bản `10.4.32-MariaDB` tương thích MySQL (InnoDB, bộ mã `utf8mb4_unicode_ci`) | Bằng chứng: `backend/database/football_booking_db.sql`, `backend/config/db.js`
  * Thư viện kết nối CSDL: `mysql2` phiên bản `^3.10.1` (sử dụng giao diện `mysql2/promise`) | Bằng chứng: `backend/package.json`, `backend/config/db.js`
* **Thư viện hỗ trợ thực tế đang dùng:**
  * Xác thực bảo mật:
    * `bcryptjs` phiên bản `^2.4.3` | Bằng chứng: `backend/package.json`
    * `jsonwebtoken` phiên bản `^9.0.2` | Bằng chứng: `backend/package.json`
    * `cors` phiên bản `^2.8.5` | Bằng chứng: `backend/package.json`
  * Giao tiếp thời gian thực:
    * `socket.io` phiên bản `^4.8.4` | Bằng chứng: `backend/package.json`, `backend/socket.js`
    * `socket.io-client` phiên bản `^4.8.4` | Bằng chứng: `frontend/package.json`, `backend/package.json`
    * `socket_io_client` phiên bản `^3.0.2` | Bằng chứng: `mobile_app/pubspec.yaml`, `mobile_app/lib/core/socket_service.dart`
  * Xử lý ảnh hoặc file:
    * `multer` phiên bản `^2.4.0` | Bằng chứng: `backend/package.json`, `backend/middlewares/uploadMiddleware.js`, `backend/routes/eventRoutes.js`
    * `cached_network_image` phiên bản `^4.0.4` | Bằng chứng: `mobile_app/pubspec.yaml`
  * Bản đồ hoặc mã QR:
    * `leaflet` phiên bản `^1.9.4` | Bằng chứng: `frontend/package.json`, `frontend/src/components/MatchmakingMap.jsx`
    * `html5-qrcode` phiên bản `^2.3.8` | Bằng chứng: `frontend/package.json`, `frontend/src/components/QrCameraScannerModal.jsx`
    * `qrcode.react` phiên bản `^3.1.0` | Bằng chứng: `frontend/package.json`, `frontend/src/pages/CustomerHistoryPage.jsx`, `frontend/src/pages/StaffDashboard.jsx`, `frontend/src/pages/AdminDashboard.jsx`
    * `qr_flutter` phiên bản `^4.1.0` | Bằng chứng: `mobile_app/pubspec.yaml`, `mobile_app/lib/widgets/digital_pass_card.dart`
  * Thư viện khác:
    * `dotenv` phiên bản `^16.4.5` | Bằng chứng: `backend/package.json`
    * `nodemon` phiên bản `^3.1.4` | Bằng chứng: `backend/package.json`
    * `axios` phiên bản `^1.7.2` | Bằng chứng: `frontend/package.json`, `frontend/src/api/axiosClient.js`
    * `react-router-dom` phiên bản `^6.24.1` | Bằng chứng: `frontend/package.json`, `frontend/src/App.jsx`
    * `dio` phiên bản `^5.11.1` | Bằng chứng: `mobile_app/pubspec.yaml`, `mobile_app/lib/core/api_client.dart`
    * `provider` phiên bản `^6.1.5+1` | Bằng chứng: `mobile_app/pubspec.yaml`
    * `shared_preferences` phiên bản `^2.5.6` | Bằng chứng: `mobile_app/pubspec.yaml`, `mobile_app/lib/providers/booking_provider.dart`
    * `flutter_dotenv` phiên bản `^5.2.1` | Bằng chứng: `mobile_app/pubspec.yaml`
    * `intl` phiên bản `^0.20.3` | Bằng chứng: `mobile_app/pubspec.yaml`
    * `url_launcher` phiên bản `^6.3.0` | Bằng chứng: `mobile_app/pubspec.yaml`
    * `cupertino_icons` phiên bản `^1.0.8` | Bằng chứng: `mobile_app/pubspec.yaml`
    * `flutter_launcher_icons` phiên bản `^0.13.1` | Bằng chứng: `mobile_app/pubspec.yaml`

---

## 2. BÀI TOÁN ĐƯỢC GIẢI QUYẾT TRONG PROJECT

* **Bài toán 1:** Đặt sân bóng trực tuyến, đặt sân tại quầy và chống xung đột đặt trùng lịch đồng thời
  * Mô tả ngắn gọn: Kiểm tra ma trận lịch trống theo từng mốc 30 phút, tạm giữ chỗ thời gian thực trong 5 phút qua WebSocket và khóa giao dịch cơ sở dữ liệu khi ghi đơn để đảm bảo không đặt trùng giờ.
  * Bằng chứng file xử lý: `backend/controllers/bookingController.js`, `backend/socket.js`

* **Bài toán 2:** Quản lý Sân Gộp và Sân Liên Kết hai chiều chống Deadlock
  * Mô tả ngắn gọn: Liên kết một sân lớn với nhiều sân con thành phần để tự động khóa chéo trạng thái giữ chỗ và lịch đặt giữa sân cha và các sân con mà không gây tắc nghẽn khóa giao dịch.
  * Bằng chứng file xử lý: `backend/services/pitchLinkService.js`, `backend/controllers/bookingController.js`, `backend/socket.js`

* **Bài toán 3:** Tính giá thuê sân đa ca theo từng đoạn 30 phút, kết hợp mã khuyến mãi và dịch vụ tiện ích
  * Mô tả ngắn gọn: Tự động chia khoảng thời gian thi đấu thành các khối 30 phút để áp đơn giá ngày thường hoặc cuối tuần theo từng ca, cộng dồn chi phí dịch vụ đi kèm, trừ chiết khấu khuyến mãi và chiết khấu hạng hội viên.
  * Bằng chứng file xử lý: `backend/controllers/bookingController.js`, `backend/controllers/serviceController.js`

* **Bài toán 4:** Xác thực đa vai trò, khôi phục mật khẩu bằng OTP và quản lý nhân sự, khách hàng
  * Mô tả ngắn gọn: Đăng nhập hợp nhất cho khách hàng, nhân viên và quản trị viên bằng JWT, mã hóa mật khẩu bằng bcrypt, gửi và xác minh OTP quên mật khẩu, đổi mật khẩu trong phiên, phân ca nhân viên và khóa hoặc mở tài khoản khách hàng.
  * Bằng chứng file xử lý: `backend/controllers/authController.js`, `backend/middlewares/authMiddleware.js`, `backend/routes/authRoutes.js`

* **Bài toán 5:** Thanh toán bằng ảnh QR của chủ sân, vé điện tử mã QR ngoại tuyến, quét QR check-in và gia hạn trận đấu
  * Mô tả ngắn gọn: Chủ sân cấu hình thông tin tài khoản thụ hưởng và tải lên ảnh mã QR tĩnh, hệ thống hiển thị ảnh QR kèm số tiền và hướng dẫn khách hàng ghi số điện thoại vào nội dung chuyển khoản, lưu bộ nhớ đệm vé điện tử QR ngoại tuyến trên Mobile App, quét QR bằng camera để check-in và kéo dài thời gian thi đấu ngay khi trận đang diễn ra.
  * Bằng chứng file xử lý: `backend/controllers/paymentSettingsController.js`, `backend/controllers/bookingController.js`, `frontend/src/components/PaymentQRModal.jsx`, `frontend/src/components/QrCameraScannerModal.jsx`, `mobile_app/lib/screens/ticket_detail_screen.dart`, `mobile_app/lib/providers/booking_provider.dart`

* **Bài toán 6:** Động cơ Hội viên bốn bậc tự động theo chu kỳ chi tiêu
  * Mô tả ngắn gọn: Tự động cộng dồn tổng chi tiêu thực tế gồm tiền sân và dịch vụ để thăng hạng tức thì, chạy tác vụ định kỳ mỗi 6 giờ để gia hạn chu kỳ hoặc hạ một bậc nếu chưa đạt chỉ tiêu giữ hạng và tự động trừ phần trăm ưu đãi khi đặt sân.
  * Bằng chứng file xử lý: `backend/services/membershipService.js`, `backend/server.js`, `backend/controllers/bookingController.js`

* **Bài toán 7:** Sàn ghép trận giao hữu trên bản đồ tích hợp tiền cọc và điểm uy tín
  * Mô tả ngắn gọn: Đăng tin tìm đối thủ hoặc tuyển người lẻ gắn tọa độ bản đồ, quản lý số lượng chỗ cần tuyển, theo dõi trạng thái tiền cọc của từng người tham gia và cộng hoặc trừ điểm uy tín sau trận đấu.
  * Bằng chứng file xử lý: `backend/controllers/matchmakingController.js`, `backend/routes/matchmakingRoutes.js`, `frontend/src/components/MatchmakingMap.jsx`

* **Bài toán 8:** Quản lý thông báo sự kiện đa nền tảng, thông báo hệ thống và cấu hình cụm sân
  * Mô tả ngắn gọn: Quản trị viên tạo, ghim, bật hoặc tắt sự kiện và phát sóng tức thì qua Socket.IO lên Web và Mobile App, quản lý thông báo cá nhân và cấu hình địa chỉ cụm sân cùng giờ đóng mở cửa động.
  * Bằng chứng file xử lý: `backend/controllers/eventController.js`, `backend/controllers/notificationController.js`, `backend/services/notificationService.js`, `backend/controllers/pitchController.js`

---

## 3. KỸ THUẬT TRỌNG TÂM ĐÃ CÀI ĐẶT

| STT | Tên kỹ thuật | Mục đích áp dụng | Tên hàm hoặc sự kiện cụ thể | Đường dẫn file bằng chứng |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Khóa giữ chỗ tạm thời trên RAM với TTL 5 phút qua WebSocket | Ngăn nhiều thiết bị chọn cùng một khung giờ trước khi xác nhận đặt sân và tự động giải phóng khi quá hạn hoặc ngắt kết nối | `heldSlots`, `hold_slot`, `release_slot`, `releaseHold`, `slot_locked`, `slot_unlocked` | `backend/socket.js` |
| 2 | Khóa bi quan cơ sở dữ liệu theo thứ tự tăng dần chống Deadlock | Ngăn đặt trùng lịch đồng thời trên cùng sân và giữa sân gộp với sân con | `getConflictPitchIds`, `validateBookingRules`, `createOnlineBooking`, `createDeskBooking` (`ORDER BY id ASC FOR UPDATE`) | `backend/services/pitchLinkService.js`, `backend/controllers/bookingController.js` |
| 3 | Bộ nhớ đệm RAM cho quan hệ Sân Gộp và Sân Con | Cho phép Socket.IO tra cứu và phát sóng khóa chéo sân liên kết tức thì không cần truy vấn CSDL mỗi lần chọn giờ | `cachedChildrenByParent`, `cachedParentsByChild`, `refreshPitchLinksCache`, `getCachedConflictPitchIds` | `backend/services/pitchLinkService.js`, `backend/socket.js` |
| 4 | Tính giá động theo từng khối 30 phút đa ca | Tính đúng tiền thuê sân khi trận đấu vắt qua nhiều khung giờ có đơn giá khác nhau giữa ngày thường và cuối tuần | `calculateBookingPrice`, `timeToMinutes`, `getOperatingHours` | `backend/controllers/bookingController.js` |
| 5 | Đánh giá hạng hội viên tự động và tác vụ định kỳ 6 giờ | Tự động thăng hạng, gia hạn chu kỳ hoặc hạ bậc theo tổng chi tiêu và phát tín hiệu cập nhật thời gian thực | `evaluateCustomerMembership`, `getCustomerSpentInWindow`, `checkAllExpiredMemberships`, `recalculateAllMemberships`, `broadcastCustomerMembershipUpdated` | `backend/services/membershipService.js`, `backend/server.js`, `backend/socket.js` |
| 6 | Chấm điểm uy tín giới hạn biên 0 đến 100 và theo dõi tiền cọc ghép trận | Ghi nhận hoàn thành hoặc bỏ kèo để điều chỉnh điểm uy tín người chơi một cách minh bạch | `adjustCustomerReputation`, `joinMatchPost`, `updateParticipantDeposit`, `updateParticipantStatus` | `backend/controllers/matchmakingController.js` |
| 7 | Lưu trữ bộ nhớ đệm ngoại tuyến trên thiết bị di động | Cho phép khách hàng mở vé điện tử QR và giữ phiên đăng nhập ngay cả khi mất mạng tại sân | `fetchMyBookings`, `_loadFromLocalCache`, `cached_my_bookings`, `cached_membership_tiers`, `_isOfflineSession` | `mobile_app/lib/providers/booking_provider.dart`, `mobile_app/lib/providers/auth_provider.dart` |
| 8 | Tự động khởi tạo và nâng cấp cấu trúc bảng CSDL khi khởi chạy | Tự động tạo các bảng mở rộng, thêm cột mới, nâng `max_allowed_packet` lên 64MB và nạp dữ liệu mặc định | `checkConnection` | `backend/config/db.js` |
| 9 | Chuyển đổi ảnh tải lên dung lượng nhỏ sang chuỗi Base64 nội tuyến | Lưu ảnh sự kiện có kích thước nhỏ hơn hoặc bằng 500KB trực tiếp dạng Data URL Base64 và lưu file tĩnh nếu lớn hơn | `resolveUploadedImage` | `backend/controllers/eventController.js` |
| 10 | Phân quyền truy cập API bằng JWT và băm mật khẩu bcrypt | Bảo vệ các tuyến đường quản trị, nhân viên và khách hàng theo đúng vai trò | `verifyToken`, `requireRole` | `backend/middlewares/authMiddleware.js`, `backend/controllers/authController.js` |

---

## 4. HƯỚNG GIẢI QUYẾT CHI TIẾT CHO TỪNG BÀI TOÁN

* **Bài toán 1:** Đặt sân bóng trực tuyến, đặt sân tại quầy và chống xung đột đặt trùng lịch đồng thời
  * Bước 1: Client kết nối Socket.IO vào phòng ngày bằng sự kiện `subscribe_date`, gửi `hold_slot` để khóa tạm khung giờ trong 5 phút trên bộ nhớ `heldSlots` và phát `slot_locked` tới các thiết bị khác.
  * Bước 2: Khi khách hàng hoặc nhân viên xác nhận đặt sân, hàm `createOnlineBooking` hoặc `createDeskBooking` mở giao dịch MySQL, lấy tập sân xung đột qua `getConflictPitchIds` và khóa dòng sân bằng `SELECT id, name, status FROM pitches WHERE id IN (?) ORDER BY id ASC FOR UPDATE`.
  * Bước 3: Hàm `validateBookingRules` kiểm tra 5 quy tắc nghiệp vụ và kiểm tra trùng giờ bằng `LIMIT 1 FOR UPDATE`, sau đó tính tiền sân, cộng dịch vụ, áp khuyến mãi và chiết khấu hội viên, lưu bản ghi vào bảng `bookings` và `booking_services`, trả về mã `HTTP 201` và phát `broadcastBookingCreated`.
  * Xử lý lỗi hoặc ngoại lệ:
    * Khung giờ đang bị thiết bị khác giữ trên Socket.IO: phát sự kiện `hold_failed`.
    * Đặt giờ quá khứ (`BR-BOOKING-01`), giờ bắt đầu lớn hơn hoặc bằng giờ kết thúc (`BR-BOOKING-02`), thời lượng dưới 60 phút (`BR-BOOKING-05`), không chẵn mốc 30 phút (`BR-BOOKING-STEP`), ngoài giờ hoạt động (`BR-BOOKING-03`): trả về `HTTP 400`.
    * Sân bóng không tồn tại: trả về `HTTP 404`.
    * Trùng khung giờ với đơn đã tồn tại hoặc sân liên kết (`BR-BOOKING-04`): rollback giao dịch và trả về `HTTP 409`.
  * Đường dẫn file bằng chứng: `backend/controllers/bookingController.js`, `backend/socket.js`

* **Bài toán 2:** Quản lý Sân Gộp và Sân Liên Kết hai chiều chống Deadlock
  * Bước 1: Dữ liệu quan hệ cha và con được lưu trong bảng `pitch_links` với khóa chính tổ hợp `(parent_pitch_id, child_pitch_id)` và được nạp lên RAM cache qua `refreshPitchLinksCache` khi máy chủ khởi động.
  * Bước 2: Khi có yêu cầu giữ chỗ trên WebSocket, `socket.js` gọi `getCachedConflictPitchIds` để kiểm tra xung đột và phát đồng loạt `slot_locked` hoặc `slot_unlocked` cho toàn bộ sân cha và sân con liên quan.
  * Bước 3: Khi tạo đơn, gia hạn hoặc dời lịch trong `bookingController.js`, `getConflictPitchIds` trả về danh sách mã sân xung đột đã sắp xếp tăng dần để khóa `FOR UPDATE` đồng nhất thứ tự, triệt tiêu Deadlock.
  * Xử lý lỗi hoặc ngoại lệ: Nếu bất kỳ sân cha hoặc sân con nào trong tập xung đột đã có đơn đặt hợp lệ trùng giờ, hệ thống từ chối giao dịch với mã `HTTP 409` kèm tên sân liên kết bị trùng.
  * Đường dẫn file bằng chứng: `backend/services/pitchLinkService.js`, `backend/controllers/bookingController.js`, `backend/socket.js`, `backend/server.js`

* **Bài toán 3:** Tính giá thuê sân đa ca theo từng đoạn 30 phút, kết hợp mã khuyến mãi và dịch vụ tiện ích
  * Bước 1: Hàm `calculateBookingPrice` xác định ngày đặt là ngày thường (`weekday`) hay cuối tuần (`weekend`), chia khoảng thời gian từ `start_time` đến `end_time` thành các bước 30 phút và đối chiếu bảng quy tắc giá để cộng dồn tiền thuê sân.
  * Bước 2: Hệ thống cộng dồn danh sách dịch vụ đi kèm từ bảng `services` và lưu đơn giá tại thời điểm giao dịch vào bảng `booking_services`.
  * Bước 3: Hệ thống kiểm tra mã khuyến mãi hợp lệ trong bảng `promotions` và phần trăm giảm giá hạng hội viên từ bảng `membership_tiers` để tính số tiền giảm và lưu tổng tiền cuối cùng vào `bookings`.
  * Xử lý lỗi hoặc ngoại lệ: Mã khuyến mãi không hợp lệ, hết hạn hoặc chưa đạt giá trị đơn tối thiểu sẽ trả về `HTTP 400`.
  * Đường dẫn file bằng chứng: `backend/controllers/bookingController.js`, `backend/controllers/serviceController.js`

* **Bài toán 4:** Xác thực đa vai trò, khôi phục mật khẩu bằng OTP và quản lý nhân sự, khách hàng
  * Bước 1: Người dùng gửi yêu cầu đăng ký hoặc đăng nhập qua `/api/auth/register`, `/api/auth/login` hoặc `/api/auth/customer/login`; hệ thống đối chiếu mật khẩu đã băm bcrypt trong bảng `users` hoặc `customers`.
  * Bước 2: Máy chủ ký JWT bằng `jsonwebtoken` chứa thông tin định danh và vai trò (`customer`, `staff`, `admin`); các tuyến đường bảo vệ kiểm tra token qua `verifyToken` và kiểm tra quyền qua `requireRole`.
  * Bước 3: Luồng quên mật khẩu thực hiện qua 3 bước gửi OTP (`sendForgotPasswordOtp`), xác minh OTP (`verifyForgotPasswordOtp`) và đặt lại mật khẩu (`resetForgotPassword`); nhân viên cũng có thể hỗ trợ đặt lại mật khẩu qua `staffResetCustomerPassword`.
  * Xử lý lỗi hoặc ngoại lệ: Thiếu token hoặc token không hợp lệ bị chặn bởi `verifyToken`, sai vai trò bị chặn bởi `requireRole`, sai thông tin đăng nhập hoặc tài khoản bị vô hiệu hóa trả về lỗi từ chối truy cập.
  * Đường dẫn file bằng chứng: `backend/controllers/authController.js`, `backend/middlewares/authMiddleware.js`, `backend/routes/authRoutes.js`

* **Bài toán 5:** Thanh toán bằng ảnh QR của chủ sân, vé điện tử mã QR ngoại tuyến, quét QR check-in và gia hạn trận đấu
  * Bước 1: Quản trị viên tải lên ảnh mã QR của chủ sân (`qr_image_url`), thông tin tài khoản thụ hưởng và mẫu nội dung chuyển khoản mặc định `{phone}` qua `updatePaymentSettings`; ứng dụng Web (`PaymentQRModal.jsx`) và Mobile (`ticket_detail_screen.dart`) gọi `getPaymentSettings` để hiển thị ảnh QR chủ sân kèm số tiền và nút sao chép số điện thoại khách hàng làm nội dung chuyển tiền.
  * Bước 2: Trên Mobile App, `BookingProvider.fetchMyBookings` tải danh sách vé và lưu bản sao JSON vào `SharedPreferences` dưới khóa `cached_my_bookings`; khi mất mạng (`DioException`), `_loadFromLocalCache` tự động phục hồi vé ở chế độ ngoại tuyến.
  * Bước 3: Nhân viên quét mã QR trên Web (`QrCameraScannerModal.jsx`) hoặc Mobile (`admin_qr_scanner_screen.dart`) gọi `checkinBooking` để chuyển trạng thái đơn sang `checked_in` và phát `broadcastCheckInSuccess`; khi cần đá thêm giờ, `extendBooking` khóa dòng `FOR UPDATE`, kiểm tra sân trống kế tiếp, cập nhật `end_time`, `total_price` và phát `broadcastBookingExtended`.
  * Xử lý lỗi hoặc ngoại lệ: Nếu chủ sân chưa tải ảnh QR thì hiển thị khung nhắc chuyển khoản theo số tài khoản bên dưới; mã đơn không tồn tại trả về `HTTP 404`; đơn đã hủy không cho phép check-in trả về `HTTP 400`; khung giờ kế tiếp đã có khách đặt khi gia hạn sẽ bị chặn và trả về lỗi xung đột kèm gợi ý sân trống khác.
  * Đường dẫn file bằng chứng: `backend/controllers/paymentSettingsController.js`, `backend/controllers/bookingController.js`, `frontend/src/components/PaymentQRModal.jsx`, `frontend/src/components/QrCameraScannerModal.jsx`, `mobile_app/lib/screens/ticket_detail_screen.dart`, `mobile_app/lib/providers/booking_provider.dart`

* **Bài toán 6:** Động cơ Hội viên bốn bậc tự động theo chu kỳ chi tiêu
  * Bước 1: Sau khi đơn đặt sân được check-in, hoàn thành hoặc thanh toán đủ, `bookingController.js` gọi `syncCustomerMembershipTier` kích hoạt `evaluateCustomerMembership`.
  * Bước 2: Hàm `getCustomerSpentInWindow` tính tổng chi tiêu thực tế (tiền sân cộng dịch vụ trong `booking_services`) trên các đơn không bị hủy; nếu đạt `min_spend` của hạng cao hơn thì lập tức cập nhật `membership_tier`, `tier_started_at`, `tier_expires_at` và phát `broadcastCustomerMembershipUpdated`.
  * Bước 3: Khi khởi động máy chủ và định kỳ mỗi 6 giờ, `server.js` gọi `checkAllExpiredMemberships` để kiểm tra các tài khoản quá `tier_expires_at`: nếu đạt `retain_spend` thì gia hạn chu kỳ mới, nếu chưa đạt thì hạ một bậc liền kề (`vip` xuống `gold`, `gold` xuống `silver`, `silver` xuống `standard`).
  * Xử lý lỗi hoặc ngoại lệ: Lỗi trong tác vụ nền được bắt qua `try catch` và ghi log cảnh báo để không làm gián đoạn máy chủ; nếu bảng quy tắc rỗng sẽ trả về `null`.
  * Đường dẫn file bằng chứng: `backend/services/membershipService.js`, `backend/server.js`, `backend/controllers/bookingController.js`

* **Bài toán 7:** Sàn ghép trận giao hữu trên bản đồ tích hợp tiền cọc và điểm uy tín
  * Bước 1: Khách hàng đăng tin ghép trận qua `createMatchPost` với loại kèo (`team_vs_team` hoặc `need_players`), tọa độ bản đồ (`latitude`, `longitude`), số người cần tuyển (`slots_needed`) và tiền cọc (`deposit_amount`).
  * Bước 2: Người chơi khác tham gia qua `joinMatchPost`, hệ thống ghi nhận vào bảng `match_participants` kèm trạng thái cọc (`none` hoặc `pending`) và cập nhật xác nhận cọc qua `updateParticipantDeposit`.
  * Bước 3: Sau trận đấu, chủ kèo gọi `updateParticipantStatus` đánh dấu `completed` hoặc `no_show`; hàm `adjustCustomerReputation` cộng hoặc trừ điểm uy tín và kẹp giá trị trong khoảng `0` đến `100` trên cột `customers.reputation_score`, đồng thời phát thông báo loại `reputation_changed`.
  * Xử lý lỗi hoặc ngoại lệ: Kèo đã đủ số lượng tuyển sẽ tự động chuyển trạng thái `matched`; ràng buộc khóa duy nhất `uq_match_post_customer` ngăn một khách hàng tham gia trùng lặp trên cùng một bài đăng.
  * Đường dẫn file bằng chứng: `backend/controllers/matchmakingController.js`, `backend/routes/matchmakingRoutes.js`, `backend/config/db.js`

* **Bài toán 8:** Quản lý thông báo sự kiện đa nền tảng, thông báo hệ thống và cấu hình cụm sân
  * Bước 1: Quản trị viên tạo hoặc cập nhật sự kiện qua `createEvent`, `updateEvent`, `toggleEventActive`, `deleteEvent` (hỗ trợ tải ảnh bằng `multer` tối đa 8MB và chuyển inline Base64 nếu nhỏ hơn hoặc bằng 500KB).
  * Bước 2: Máy chủ lưu dữ liệu vào bảng `events` và phát sự kiện `broadcastEventsUpdated` qua Socket.IO để Web và Mobile App tự động tải lại danh sách sự kiện đang hiển thị và chưa hết hạn (`getPublicEvents`).
  * Bước 3: Thông tin cụm sân và giờ đóng mở cửa được quản trị viên cập nhật qua `updateVenueInfo` và `updateOperatingHours`, lưu vào bảng `venue_settings` và phát `broadcastOperatingHoursUpdated`.
  * Xử lý lỗi hoặc ngoại lệ: Thiếu tiêu đề hoặc nội dung, hoặc ngày kết thúc nhỏ hơn ngày bắt đầu trả về `HTTP 400`; không tìm thấy mã sự kiện trả về `HTTP 404`; lỗi máy chủ trả về `HTTP 500`.
  * Đường dẫn file bằng chứng: `backend/controllers/eventController.js`, `backend/routes/eventRoutes.js`, `backend/controllers/pitchController.js`, `backend/socket.js`

---

## 5. CƠ SỞ DỮ LIỆU THỰC TẾ

* **Tổng số bảng thực tế:** `22` bảng (15 bảng trong file SQL khởi tạo và 7 bảng mở rộng tự động tạo trong code kết nối CSDL)
* **Danh sách bảng:**

| STT | Tên bảng | Khóa chính | Khóa ngoại | Đường dẫn file định nghĩa |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `bookings` | `id` | `customer_id` tham chiếu `customers(id)`, `pitch_id` tham chiếu `pitches(id)`, `promotion_id` tham chiếu `promotions(id)`, `created_by_user_id` tham chiếu `users(id)` | `backend/database/football_booking_db.sql` |
| 2 | `booking_services` | `id` | `booking_id` tham chiếu `bookings(id)`, `service_id` tham chiếu `services(id)` | `backend/database/football_booking_db.sql` |
| 3 | `customers` | `id` | Không có | `backend/database/football_booking_db.sql`, `backend/config/db.js` |
| 4 | `match_requests` | `id` | `booking_id` tham chiếu `bookings(id)` | `backend/database/football_booking_db.sql` |
| 5 | `notifications` | `id` | Không có | `backend/database/football_booking_db.sql`, `backend/config/db.js` |
| 6 | `pitches` | `id` | Không có | `backend/database/football_booking_db.sql`, `backend/config/db.js` |
| 7 | `pitch_images` | `id` | `pitch_id` tham chiếu `pitches(id)` | `backend/database/football_booking_db.sql` |
| 8 | `pitch_reviews` | `id` | `pitch_id` tham chiếu `pitches(id)` | `backend/database/football_booking_db.sql` |
| 9 | `pricing_rules` | `id` | Không có | `backend/database/football_booking_db.sql` |
| 10 | `promotions` | `id` | Không có | `backend/database/football_booking_db.sql` |
| 11 | `reviews` | `id` | `booking_id` tham chiếu `bookings(id)`, `pitch_id` tham chiếu `pitches(id)` | `backend/database/football_booking_db.sql` |
| 12 | `services` | `id` | Không có | `backend/database/football_booking_db.sql` |
| 13 | `time_slots` | `id` | Không có | `backend/database/football_booking_db.sql` |
| 14 | `time_slot_rules` | `id` | Không có | `backend/database/football_booking_db.sql` |
| 15 | `users` | `id` | Không có | `backend/database/football_booking_db.sql` |
| 16 | `match_posts` | `id` | Không khai báo ràng buộc FOREIGN KEY (chỉ có cột `customer_id`, `booking_id`, `pitch_id`) | `backend/config/db.js` |
| 17 | `match_participants` | `id` | `post_id` tham chiếu `match_posts(id)` | `backend/config/db.js` |
| 18 | `payment_settings` | `id` | Không có | `backend/config/db.js` |
| 19 | `membership_tiers` | `tier_key` | Không có | `backend/config/db.js` |
| 20 | `venue_settings` | `id` | Không có | `backend/config/db.js` |
| 21 | `pitch_links` | `parent_pitch_id`, `child_pitch_id` | `parent_pitch_id` tham chiếu `pitches(id)`, `child_pitch_id` tham chiếu `pitches(id)` | `backend/config/db.js` |
| 22 | `events` | `id` | Không khai báo ràng buộc FOREIGN KEY (chỉ có cột `created_by`) | `backend/config/db.js` |

---

## 6. CẤU TRÚC THƯ MỤC VÀ CHỨC NĂNG THỰC TẾ

* **Danh sách file Controller (Backend):** (Thư mục `backend/controllers/`)
  * `backend/controllers/authController.js`
  * `backend/controllers/bookingController.js`
  * `backend/controllers/eventController.js`
  * `backend/controllers/matchmakingController.js`
  * `backend/controllers/notificationController.js`
  * `backend/controllers/paymentSettingsController.js`
  * `backend/controllers/pitchController.js`
  * `backend/controllers/serviceController.js`
* **Danh sách file Service (Backend):** (Thư mục `backend/services/`)
  * `backend/services/membershipService.js`
  * `backend/services/notificationService.js`
  * `backend/services/pitchLinkService.js`
* **Danh sách trang chính (Frontend Web):** (Thư mục `frontend/src/pages/`)
  * `frontend/src/pages/AdminDashboard.jsx`
  * `frontend/src/pages/CustomerAuthPage.jsx`
  * `frontend/src/pages/CustomerBookingPage.jsx`
  * `frontend/src/pages/CustomerHistoryPage.jsx`
  * `frontend/src/pages/HomePage.jsx`
  * `frontend/src/pages/LoginPage.jsx`
  * `frontend/src/pages/MatchmakingPage.jsx`
  * `frontend/src/pages/StaffDashboard.jsx`
* **Danh sách màn hình chính (Mobile App):** (Thư mục `mobile_app/lib/screens/`)
  * `mobile_app/lib/screens/admin_bookings_screen.dart`
  * `mobile_app/lib/screens/admin_dashboard_screen.dart`
  * `mobile_app/lib/screens/admin_pitches_screen.dart`
  * `mobile_app/lib/screens/admin_qr_scanner_screen.dart`
  * `mobile_app/lib/screens/booking_screen.dart`
  * `mobile_app/lib/screens/customer_stats_screen.dart`
  * `mobile_app/lib/screens/forgot_password_screen.dart`
  * `mobile_app/lib/screens/home_screen.dart`
  * `mobile_app/lib/screens/login_screen.dart`
  * `mobile_app/lib/screens/main_tab_screen.dart`
  * `mobile_app/lib/screens/matchmaking_screen.dart`
  * `mobile_app/lib/screens/my_bookings_screen.dart`
  * `mobile_app/lib/screens/notifications_screen.dart`
  * `mobile_app/lib/screens/pitch_detail_screen.dart`
  * `mobile_app/lib/screens/register_screen.dart`
  * `mobile_app/lib/screens/staff_notice_screen.dart`
  * `mobile_app/lib/screens/ticket_detail_screen.dart`

---

## 7. KIỂM THỬ THỰC TẾ CÓ TRONG PROJECT

| STT | Tên file kiểm thử | Kịch bản kiểm thử thực tế bên trong file | Đường dẫn file |
| :--- | :--- | :--- | :--- |
| 1 | `test_automated_verification_suite.js` | Bộ kiểm thử tự động toàn diện E2E và xử lý đồng thời | `scripts/test_automated_verification_suite.js` |
| 2 | `test_booking_rules.js` | Kiểm thử tự động các quy tắc nghiệp vụ cốt lõi khi đặt sân | `scripts/test_booking_rules.js` |
| 3 | `test_concurrency_race_condition.js` | Kiểm thử xung đột đồng thời với 30 yêu cầu đặt cùng một khung giờ trên cùng sân | `scripts/test_concurrency_race_condition.js` |
| 4 | `test_cross_platform_flow.js` | Kiểm thử luồng tương tác chéo giữa tài khoản khách hàng Mobile và nhân viên Web cùng Socket.IO | `scripts/test_cross_platform_flow.js` |
| 5 | `test_phase10_universal_login.js` | Kiểm thử đăng nhập hợp nhất đa vai trò Universal Login qua API | `scripts/test_phase10_universal_login.js` |
| 6 | `test_phase6_fixes.js` | Kiểm thử tự động các bản sửa lỗi và trải nghiệm người dùng giai đoạn 6 cùng trạng thái `heldSlots` | `scripts/test_phase6_fixes.js` |
| 7 | `test_phase7_duration_hold.js` | Kiểm thử giữ đủ số ô khung giờ liên tiếp theo thời lượng trận đấu qua Socket.IO | `scripts/test_phase7_duration_hold.js` |
| 8 | `test_phase8_fixes.js` | Kiểm thử sửa lỗi modal Bàn Lễ Tân và cơ chế nhả ô dư khi giảm thời lượng đặt sân | `scripts/test_phase8_fixes.js` |
| 9 | `test_rapid_slot_selection.js` | Kiểm thử bấm chọn khung giờ nhanh liên tục để xác minh không bị kẹt ô giữ chỗ | `scripts/test_rapid_slot_selection.js` |
| 10 | `test_real_web_ui_e2e.js` | Kiểm thử E2E trên trình duyệt Chrome thật thông qua Chrome DevTools Protocol kiểm tra tương tác, hiển thị dữ liệu và lỗi runtime | `scripts/test_real_web_ui_e2e.js` |
| 11 | `test_socket_realtime.js` | Kiểm thử toàn diện phát sóng thời gian thực WebSocket cho tạo đơn, hủy đơn và đổi trạng thái sân | `scripts/test_socket_realtime.js` |
| 12 | `test_stress_check_availability.js` | Kiểm thử chịu tải API kiểm tra lịch trống `/api/bookings/check-availability` với 100 người dùng đồng thời | `scripts/test_stress_check_availability.js` |
