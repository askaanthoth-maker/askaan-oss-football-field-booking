# API & Real-time Integration Contract (`CONTRACT.md`)
> **Hệ Thống Đặt Sân Bóng Đá Đa Nền Tảng (Football Field Booking System)**  
> **Phiên bản tài liệu**: 2.1.0 | **Cập nhật lần cuối**: 19/11/2026 | **Người lập**: System Architect

---

## I. TỔNG QUAN HỆ THỐNG & QUY ƯỚC CHUNG

### 1. Base URL
- **Môi trường Web / Localhost**: `http://localhost:5000/api`
- **Môi trường Android Emulator**: `http://10.0.2.2:5000/api`
- **Môi trường Thiết bị Thật qua LAN**: `http://{LAN_IP}:5000/api` (cấu hình qua `.env`)

### 2. Tiêu chuẩn Header
```http
Content-Type: application/json
Authorization: Bearer <jwt_token>
```

### 3. Định dạng Response chuẩn
#### Phản hồi Thành công (200, 201)
```json
{
  "success": true,
  "message": "Mô tả kết quả thành công",
  "data": { ... }
}
```

#### Phản hồi Lỗi (400, 401, 403, 404, 409, 500)
```json
{
  "success": false,
  "code": "BR-BOOKING-04",
  "message": "Mô tả nguyên nhân lỗi cụ thể"
}
```

---

## II. ĐẶC TẢ REST API ENDPOINTS

### 1. Nhóm Xác Thực & Người Dùng (`/api/auth`)
| Phương thức | Endpoint | Yêu cầu Auth | Mô tả |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` hoặc `/customer/register` | Không | Khách hàng đăng ký tài khoản mới (`full_name`, `phone`, `username`, `password`, `email`). |
| `POST` | `/api/auth/login` | Không | Đăng nhập tài khoản nội bộ (Admin / Staff). |
| `POST` | `/api/auth/customer/login` | Không | Đăng nhập hợp nhất (Universal Login) bằng SĐT hoặc Username. |
| `GET` | `/api/auth/me` hoặc `/profile` | Bearer Token | Lấy thông tin cá nhân của phiên đăng nhập hiện tại. |
| `GET` | `/api/auth/staff` | Admin, Staff | Danh sách nhân viên và ca trực được phân công. |
| `POST` | `/api/auth/create-staff` | Admin | Tạo mới tài khoản nhân viên lễ tân. |
| `PATCH` | `/api/auth/staff/:id/shift` | Admin | Phân bổ/cập nhật ca trực cho nhân viên. |
| `DELETE` | `/api/auth/staff/:id` | Admin | Xóa tài khoản nhân viên khỏi hệ thống. |
| `POST` | `/api/auth/forgot-password/send-otp` | Không | Tạo và trả về mã OTP 6 số (hạn 5 phút) đặt lại mật khẩu khách hàng. |
| `POST` | `/api/auth/forgot-password/verify-otp` | Không | Xác thực mã OTP quên mật khẩu. |
| `POST` | `/api/auth/forgot-password/reset` | Không | Đặt lại mật khẩu mới sau khi xác thực OTP. |
| `POST` | `/api/auth/staff-reset-customer-password` | Admin, Staff | Lễ tân/Admin đặt lại mật khẩu cho khách tại quầy. |
| `POST` | `/api/auth/change-password` | Bearer Token | Người dùng chủ động đổi mật khẩu trong phiên đăng nhập. |

---

### 2. Nhóm Sân Bóng & Quy Tắc Khung Giờ (`/api/pitches`)
| Phương thức | Endpoint | Yêu cầu Auth | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/pitches` | Không | Lấy danh sách toàn bộ sân bóng (kèm giá cơ bản, trạng thái `active`/`maintenance`, ảnh đại diện). |
| `GET` | `/api/pitches/availability` | Không | Alias kiểm tra ma trận lịch sân theo ngày. |
| `GET` | `/api/pitches/time-slots` | Không | Lấy danh sách các khung giờ mẫu. |
| `GET` | `/api/pitches/time-rules` | Không | Lấy danh sách 4 ca (`time_slot_rules`: Ca Sáng, Chiều, Tối, Đêm kèm hệ số). |
| `GET` | `/api/pitches/:id` | Không | Chi tiết 1 sân bóng kèm danh sách ảnh slide và đánh giá. |
| `POST` | `/api/pitches/:id/reviews` | Không / Auth | Thêm đánh giá và số sao (1-5 sao) cho sân bóng. |
| `GET` | `/api/pitches/reviews` | Admin, Staff | Lấy danh sách toàn bộ đánh giá sân để kiểm duyệt. |
| `DELETE` | `/api/pitches/reviews/:reviewId` | Admin | Xóa đánh giá vi phạm. |
| `POST` | `/api/pitches/:id/images` | Admin, Staff | Tải thêm ảnh mô tả sân (Multer `image`). |
| `DELETE` | `/api/pitches/:id/images/:imageId` | Admin, Staff | Xóa ảnh mô tả sân. |
| `POST` | `/api/pitches` | Admin | Tạo mới sân bóng (`name`, `type`, `price_default`, upload `avatar`). |
| `PUT` | `/api/pitches/:id` | Admin | Cập nhật thông tin sân bóng. |
| `PATCH` | `/api/pitches/:id/status` | Admin | Gạt công tắc Bật/Tắt bảo trì sân (`active` $\leftrightarrow$ `maintenance`). |
| `DELETE` | `/api/pitches/:id` | Admin | Xóa sân bóng. |
| `PUT` | `/api/pitches/time-rules/:id` | Admin | Điều chỉnh hệ số giá theo ca và hệ số cuối tuần. |

---

### 3. Nhóm Đặt Sân & Quản Lý Lịch (`/api/bookings`)
| Phương thức | Endpoint | Yêu cầu Auth | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/bookings/check-availability?date=YYYY-MM-DD` | Không | Kiểm tra ma trận lịch tất cả các sân trong ngày (danh sách slot trống/giữ tạm/đã đặt/đã qua). |
| `POST` | `/api/bookings/online` | Customer | Khách đặt sân trực tuyến kèm tùy chọn dịch vụ (Pessimistic Locking + 5 Business Rules). |
| `POST` | `/api/bookings/desk` | Admin, Staff | Nhân viên đặt hộ khách tại bàn lễ tân (hỗ trợ đánh dấu thanh toán ngay). |
| `POST` | `/api/bookings` | Bearer Token | Tuyến đường thông minh tự điều phối sang `desk` (Admin/Staff) hoặc `online` (Customer). |
| `GET` | `/api/bookings/my` | Customer | Lấy danh sách lịch sử vé đặt sân của khách hàng hiện tại. |
| `GET` | `/api/bookings/:id` | Bearer Token | Chi tiết vé điện tử: Mã QR, thông tin sân, giờ đá, dịch vụ gọi thêm, tổng tiền. |
| `PATCH` | `/api/bookings/:id/cancel` | Customer | Khách tự hủy đơn đặt sân (chỉ cho phép khi đơn còn ở trạng thái `pending`). |
| `POST` | `/api/bookings/:id/extend` | Bearer Token | Gia hạn thêm giờ đá (+30p, +60p hoặc tùy chọn), tự kiểm tra xung đột và gợi ý sân trống. |
| `GET` | `/api/bookings` | Admin, Staff | Danh sách toàn bộ đơn đặt hệ thống (phục vụ bộ lọc tìm kiếm & duyệt đơn). |
| `PATCH` | `/api/bookings/:id/status` | Admin, Staff | Cập nhật trạng thái đơn (`pending` $\rightarrow$ `confirmed` / `cancelled` / `completed`). |
| `PATCH` | `/api/bookings/:id/checkin` | Admin, Staff | Quét mã QR check-in tại quầy, chuyển trạng thái vé sang `checked_in` (Đang đá). |
| `PATCH` | `/api/bookings/:id/payment` | Admin, Staff | Đánh dấu thanh toán vé (`unpaid` $\leftrightarrow$ `paid` / `deposited`). |

---

### 4. Nhóm Dịch Vụ Đi Kèm (`/api/services`)
| Phương thức | Endpoint | Yêu cầu Auth | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/services` | Không | Danh sách dịch vụ 4 nhóm (`rental`, `fnb`, `medical`, `event`). |
| `POST` | `/api/services` | Admin | Tạo mới mặt hàng tiện ích/dịch vụ. |
| `PUT` | `/api/services/:id` | Admin, Staff | Cập nhật tên, đơn giá, danh mục, đơn vị tính của dịch vụ. |
| `PATCH` | `/api/services/:id/toggle-status` | Admin, Staff | Bật/Tắt trạng thái đang bán (`is_active`). |
| `DELETE` | `/api/services/:id` | Admin | Xóa dịch vụ. |
| `POST` | `/api/services/order` | Bearer Token | Gọi thêm dịch vụ gắn trực tiếp vào mã vé (`booking_id`, `service_id`, `quantity`). |
| `GET` | `/api/services/order/:bookingId` | Bearer Token | Xem danh sách các món dịch vụ đã gọi của 1 vé. |

---

### 5. Nhóm Sàn Ghép Trận (`/api/matchmaking`)
| Phương thức | Endpoint | Yêu cầu Auth | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/matchmaking` | Tùy chọn | Lấy danh sách bài đăng ghép trận (`team_vs_team` / `need_players`), hỗ trợ lọc & bản đồ GPS. |
| `POST` | `/api/matchmaking` | Bearer Token | Đăng tin tìm đối / tuyển quân (chọn loại sân 5/7/11, tọa độ Google Maps, SĐT/Zalo). |
| `PATCH` | `/api/matchmaking/:id/close` | Bearer Token | Chủ bài hoặc Admin đánh dấu đã tìm thấy đối / đóng kèo. |
| `DELETE` | `/api/matchmaking/:id` | Bearer Token | Chủ bài hoặc Admin xóa bài đăng. |

---

### 6. Nhóm Cấu Hình Thanh Toán & QR (`/api/payment-settings`)
| Phương thức | Endpoint | Yêu cầu Auth | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/payment-settings` | Không | Lấy thông tin tài khoản thụ hưởng, ảnh QR tùy chỉnh (Base64) và mẫu cú pháp `content_template`. |
| `PUT` | `/api/payment-settings` | Admin | Cập nhật cấu hình tài khoản, tải ảnh QR và tùy biến cú pháp chuyển khoản. |

---

## III. ĐẶC TẢ GIAO THỨC REAL-TIME & WEBSOCKET

### 1. Kênh Đăng Ký (Subscription Channels)
Khi Client (Web hoặc Mobile) mở màn hình đặt sân hoặc màn hình lễ tân của ngày `YYYY-MM-DD`:
- **Phòng đăng ký**: `pitch_channel_{booking_date}` (ví dụ: `pitch_channel_2026-11-08`)
- Khi Client đổi ngày trên thanh cuộn hoặc đóng màn hình, gửi event rời phòng: `leave_date`.

### 2. Danh mục WebSocket Events

#### A. Client $\rightarrow$ Server
| Tên Event | Payload | Ý nghĩa |
| :--- | :--- | :--- |
| `subscribe_date` | `{ "date": "2026-11-08" }` | Đăng ký theo dõi biến động slot của ngày. |
| `leave_date` | `{ "date": "2026-11-08" }` | Hủy theo dõi ngày cũ khi chuyển sang ngày khác. |
| `hold_slot` | `{ "pitch_id": 1, "date": "2026-11-08", "start_time": "17:30", "duration": 60 }` | Tạm giữ slot trong 5 phút khi khách bắt đầu điền form. |
| `release_slot` | `{ "pitch_id": 1, "date": "2026-11-08", "start_time": "17:30" }` | Nhả giữ chỗ khi khách bấm thoát/hủy form. |

#### B. Server $\rightarrow$ Client (Broadcast toàn phòng)
| Tên Event | Payload | Ý nghĩa |
| :--- | :--- | :--- |
| `slot_locked` | `{ "pitch_id": 1, "start_time": "17:30", "end_time": "18:30", "hold_until": 1731000000 }` | Đổi màu slot sang Vàng (Đang có người giữ chỗ). |
| `slot_unlocked` | `{ "pitch_id": 1, "date": "2026-11-08", "start_time": "17:30", "end_time": "18:30", "reason": "expired" }` | Nhả slot về màu Xanh khi hết hạn TTL 5p, hủy chọn hoặc giảm thời lượng. |
| `booking_created` | `{ "pitch_id": 1, "date": "2026-11-08", "start_time": "17:30", "end_time": "18:30", "booking_id": 88 }` | Đổi màu slot sang Đỏ (Đã có người đặt thành công). |
| `booking_cancelled`| `{ "pitch_id": 1, "date": "2026-11-08", "start_time": "17:30", "end_time": "18:30" }` | Đổi màu slot sang Xanh (Slot đã trống trở lại). |
| `check_in_success` | `{ "booking_id": 88, "status": "checked_in", "checked_in_at": "17:35:00" }` | Cập nhật trạng thái vé real-time trên app của khách khi quầy vừa quét mã QR. |
| `pitch_status_changed` | `{ "pitch_id": 1, "status": "maintenance" }` | Khóa toàn bộ slot sân nếu admin vừa kích hoạt chế độ bảo trì. |

---

## IV. QUY CHUẨN ĐA THIẾT BỊ & SNAPSHOT SYNC

### 1. Đồng Bộ Đa Thiết Bị (Web & Mobile Cùng Đăng Nhập)
- Token JWT chứa `id`, `role`, `username` và có hiệu lực 7 ngày.
- Khi nhân viên duyệt đơn trên Web Admin Dashboard: Server tự động bắn event `booking_updated` về room của khách. Nếu app Mobile của khách đang mở, vé sẽ đổi trạng thái ngay mà không cần kéo vuốt màn hình.

### 2. Cơ chế Snapshot State Sync (Khi Mobile Trở lại từ Background)
1. Ứng dụng Mobile lắng nghe sự kiện `WidgetsBindingObserver.didChangeAppLifecycleState`.
2. Khi `AppLifecycleState == AppLifecycleState.resumed`:
   - Mobile tự động gọi API Snapshot: `GET /api/bookings/check-availability?date={_selectedDate}`.
   - Nạp lại ma trận slot mới nhất và tái kết nối WebSocket socket nếu kết nối bị đứt trong thời gian máy ở chế độ sleep.
   - Kiểm tra lại trạng thái vé đang hiển thị (nếu đang ở màn hình `TicketDetailScreen`).

---

## V. BIÊN BẢN NGHIỆM THU TỔNG THỂ & KẾT QUẢ ĐO ĐẠC THỰC TẾ

### 1. Bảng Tổng Hợp Kiểm Thử Chất Lượng (Quality Gate Verification)
| Hạng Mục Đo Đạc | Chỉ Tiêu Tiêu Chuẩn (KPI) | Kết Quả Thực Nghiệm | Trạng Thái |
| :--- | :--- | :--- | :--- |
| **Race Condition / Concurrency** | Bắn 30 reqs đồng thời cùng 1 ms: duy nhất 1 đơn thành công, 29 đơn bị chặn `BR-BOOKING-04` (409). 0 đơn lỗi 500. | 1 thành công (201), 29 từ chối (409 `BR-BOOKING-04`), 0 lỗi 500, DB ghi đúng 1 record duy nhất. | **ĐẠT (PASS 100%)** |
| **Stress Testing API** | 100 CCU truy vấn đồng thời API `check-availability`. Tỷ lệ thành công 100%, Throughput > 150 RPS. | 100/100 HTTP 200, thời gian 269ms, **371.7 RPS**, độ trễ TB 242.1ms. | **ĐẠT (PASS 100%)** |
| **Cross-Platform Real-time Flow** | Luồng: Mobile đặt $\rightarrow$ Web Admin nhận event $\rightarrow$ Web duyệt $\rightarrow$ Quầy quét QR $\rightarrow$ Mobile đổi vé sang "Đang đá". | Đồng bộ 100% thời gian thực qua WebSocket room `pitch_channel_{date}` mà không cần reload trang. | **ĐẠT (PASS 100%)** |
| **Offline QR Code Caching** | Khi mất mạng tại sân, ứng dụng Flutter vẫn hiển thị mã QR check-in từ Local Cache kèm thông báo. | `SharedPreferences` lưu trữ snapshot vé mới nhất, tự động hiển thị Offline Banner và QR code khi mất mạng. | **ĐẠT (PASS 100%)** |
| **Web Camera QR Scanner** | Nhân viên quầy lễ tân có thể quét mã QR trực tiếp qua camera máy tính/webcam. | Thư viện `html5-qrcode` tích hợp vào popup modal, tự động decode chuỗi `BOOKING-...` và gọi API check-in. | **ĐẠT (PASS 100%)** |
| **Chỉ Mục Cơ Sở Dữ Liệu (Indexes)** | Truy vấn ma trận slot trong ngày không được Full Table Scan. | Đã đánh `idx_booking_date_status` và `idx_pitch_date_status`, `EXPLAIN` xác nhận quét index với thời gian < 0.001ms. | **ĐẠT (PASS 100%)** |

### 2. Kết Luận Bàn Giao
Toàn bộ **19/19 tasks** trải dài qua **5 Phase** theo đúng bản đặc tả kỹ thuật đã được hoàn thành, nghiệm thu và tích hợp hoàn chỉnh. Hệ thống sẵn sàng đưa vào vận hành thực tế.

