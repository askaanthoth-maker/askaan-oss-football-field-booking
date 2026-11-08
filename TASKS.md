# Master Project Roadmap & Task Execution Matrix (`TASKS.md`)
> **Hệ Thống Đặt Sân Bóng Đá Đa Nền Tảng (Football Field Booking System)**  
> **Quản trị viên**: Master Orchestrator Agent (Tech Lead & Project Director)  
> **Cập nhật lần cuối**: 07/11/2026 | **Trạng thái**: Đã phê duyệt khởi tạo

---

## BẢNG PHÂN BỔ AGENT CHUYÊN TRÁCH
- `[@architect]`: System Architect & Data Modeler
- `[@backend]`: Backend Core & Real-time Engineer
- `[@frontend]`: Web Client & Dashboard Specialist
- `[@mobile]`: Mobile Client & Offline-Sync Specialist
- `[@qa]`: Quality Assurance & Concurrency Test Engineer

---

## 🚀 PHASE 1: CHUẨN HÓA CORE BACKEND & DATABASE

| Mã Task | Tên Đầu Việc | Agent Phụ Trách | Trạng Thái | Mô Tả Nghiệp Vụ |
| :--- | :--- | :--- | :--- | :--- |
| `TASK-P1-01` | **Khảo sát & Kiểm toán CSDL MySQL** | `[@architect]` | `[DONE]` | Đã đánh 2 Composite Indexes (`idx_booking_date_status`, `idx_pitch_date_status`), giải phóng 100% Full Table Scan trong MySQL. |
| `TASK-P1-02` | **Nâng cấp Khóa Pessimistic Locking chống đặt trùng** | `[@backend]` | `[DONE]` | Đã thêm `FOR UPDATE` vào truy vấn xung đột `BR-BOOKING-04` tận dụng Gap Lock trên Composite Index của InnoDB. |
| `TASK-P1-03` | **Kiểm tra & Chuẩn hóa 5 Business Rules** | `[@backend]` | `[DONE]` | Đã hoàn thiện hàm `validateBookingRules` (`BR-BOOKING-01` -> `BR-BOOKING-05`). |
| `TASK-P1-04` | **Tối ưu hóa Thuật toán Tính tiền Đa ca (30p Block)** | `[@backend]` | `[DONE]` | Thuật toán tính tiền theo từng block 30 phút, cộng dồn ca chiều + ca tối và hệ số cuối tuần đã khớp giữa Backend & Mobile. |
| `TASK-P1-05` | **Viết Unit & Integration Test cho Core Booking API** | `[@qa]` | `[DONE]` | Đã viết `scripts/test_booking_rules.js` kiểm thử tự động toàn bộ 5 quy tắc và Transaction Lock (5/5 PASS). |

---

## ⚡ PHASE 2: REAL-TIME ENGINE (WEBSOCKET / SOCKET.IO)

| Mã Task | Tên Đầu Việc | Agent Phụ Trách | Trạng Thái | Mô Tả Nghiệp Vụ |
| :--- | :--- | :--- | :--- | :--- |
| `TASK-P2-01` | **Thiết kế Kiến trúc Room & Event Contract** | `[@architect]` | `[DONE]` | Đã đặc tả trong `CONTRACT.md` (Channel: `pitch_channel_{date}`). |
| `TASK-P2-02` | **Cài đặt Socket.io Server trên Node.js** | `[@backend]` | `[DONE]` | Tích hợp `socket.io` vào `server.js`, cấu hình CORS, xử lý phòng theo ngày (`pitch_channel_{date}`) và nhịp tim Heartbeat. |
| `TASK-P2-03` | **Phát sóng (Broadcast) Slot Events** | `[@backend]` | `[DONE]` | Tự động emit `booking_created`, `booking_cancelled`, `check_in_success`, `pitch_status_changed` ngay khi Transaction DB commit thành công. |
| `TASK-P2-04` | **Cơ chế Tạm giữ Slot (Hold Slot Engine - TTL 5p)** | `[@backend]` | `[DONE]` | Quản lý in-memory Map cho `hold_slot` (TTL 5 phút), tự động broadcast `slot_locked` (Vàng) và `slot_unlocked` (Xanh) khi hết hạn/hủy form/ngắt kết nối. Đã test tự động 5/5 PASS. |

---

## 💻 PHASE 3: WEB CLIENT INTEGRATION & DASHBOARD

| Mã Task | Tên Đầu Việc | Agent Phụ Trách | Trạng Thái | Mô Tả Nghiệp Vụ |
| :--- | :--- | :--- | :--- | :--- |
| `TASK-P3-01` | **Tích hợp Socket.io Client vào Web React** | `[@frontend]` | `[DONE]` | Cài đặt `socket.io-client`, tạo `SocketContext.jsx` quản lý kết nối, tự động lắng nghe (`booking_created`, `booking_cancelled`, `slot_locked`, `slot_unlocked`) và đổi màu slot trên lưới đặt sân tức thì không cần F5. |
| `TASK-P3-02` | **Hoàn thiện Bàn Lễ Tân Desk Booking Real-time** | `[@frontend]` | `[DONE]` | Nhân viên chọn giờ và đặt cho khách tại quầy (`/bookings/desk`), giữ chỗ `holdSlot`, ô giờ trên Web và Mobile tự động chuyển màu đỏ ngay tức khắc. |
| `TASK-P3-03` | **Module Quét Mã QR Check-in qua Web Camera** | `[@frontend]` | `[DONE]` | Tích hợp `html5-qrcode` qua modal camera scanner (`QrCameraScannerModal.jsx`), nhân viên quét trực tiếp mã QR trên điện thoại khách để kích hoạt `check_in_success`. |
| `TASK-P3-04` | **Tối ưu hóa Báo cáo Doanh thu & Tỷ lệ lấp đầy** | `[@frontend]` | `[DONE]` | Thêm biểu đồ thanh tiến trình trực quan hóa tỷ lệ lấp đầy sân (Occupancy Rate) theo 4 ca và khung giờ vàng, tự động cập nhật số liệu real-time. |

---

## 📱 PHASE 4: MOBILE CLIENT INTEGRATION (FLUTTER)

| Mã Task | Tên Đầu Việc | Agent Phụ Trách | Trạng Thái | Mô Tả Nghiệp Vụ |
| :--- | :--- | :--- | :--- | :--- |
| `TASK-P4-01` | **Hoàn thiện UI/UX & Đồng bộ Màu sắc Light Theme** | `[@mobile]` | `[DONE]` | Đã sửa thanh 14 ngày không còn overflow, hiển thị số ngày đen đậm rõ nét, sửa lỗi tính tiền vắt qua 2 ca, khử toàn bộ chữ trắng trên nền trắng. |
| `TASK-P4-02` | **Tích hợp Socket.io Client trên Flutter** | `[@mobile]` | `[DONE]` | Cài đặt `socket_io_client: ^3.0.2`, tạo `SocketService` kết nối tới `ApiConstants.hostUrl`, tự động subscribe/leave date và cập nhật ma trận slot thời gian thực. |
| `TASK-P4-03` | **Cơ chế Snapshot State Sync khi App Resumed** | `[@mobile]` | `[DONE]` | Tích hợp `WidgetsBindingObserver` tại `BookingScreen`, `TicketDetailScreen`, `MyBookingsScreen`: khi `resumed` tự động kéo lại ma trận slot và làm mới vé điện tử QR. |
| `TASK-P4-04` | **Lưu trữ Vé Điện Tử Offline (Local Caching)** | `[@mobile]` | `[DONE]` | Tích hợp `SharedPreferences` trong `BookingProvider` lưu cache JSON vé gần nhất; khi mất mạng/ngoại tuyến tại sân vẫn mở được mã QR check-in kèm banner thông báo. |

---

## 🧪 PHASE 5: CONCURRENCY, LOAD & CROSS-PLATFORM TESTING

| Mã Task | Tên Đầu Việc | Agent Phụ Trách | Trạng Thái | Mô Tả Nghiệp Vụ |
| :--- | :--- | :--- | :--- | :--- |
| `TASK-P5-01` | **Kịch bản Kiểm thử Đồng thời (Concurrency Simulation Script)** | `[@qa]` | `[DONE]` | Viết script Node.js bắn 20 - 50 request cùng lúc vào cùng 1 khung giờ của 1 sân để xác thực khóa chống đặt trùng (Chỉ 1 đơn được 201, còn lại 409). |
| `TASK-P5-02` | **Kiểm thử Đồng bộ Chéo Đa Nền Tảng (Cross-Platform Flow)** | `[@qa]` | `[DONE]` | Kiểm thử luồng: Khách đặt trên Mobile $\rightarrow$ Nhân viên duyệt trên Web $\rightarrow$ Quét QR tại quầy $\rightarrow$ Mobile cập nhật vé "Đang đá". |
| `TASK-P5-03` | **Kiểm thử Tải Stress Testing (Tối thiểu 100 CCU)** | `[@qa]` | `[DONE]` | Đo đạc thời gian phản hồi của API `check-availability` khi có nhiều thiết bị cùng truy vấn vào giờ cao điểm. |
| `TASK-P5-04` | **Nghiệm thu Tổng thể Hệ thống & Bàn giao Sản phẩm** | `[@architect]` | `[DONE]` | Rà soát toàn bộ tài liệu `CONTRACT.md`, đối chiếu tiêu chuẩn nghiệm thu và đóng dự án. |

---

## 🛠️ PHASE 6: SỬA LỖI & TỐI ƯU TRẢI NGHIỆM ĐẶT SÂN (BUG FIXES & UX)

> **Mục tiêu:** Xử lý triệt để 2 lỗi thực tế người dùng phát hiện, đảm bảo trạng thái giữ chỗ (màu vàng) không bị mất khi tải lại trang web, và tối ưu thao tác chọn / hủy slot đặt sân trên Mobile App.

| Mã Task | Tên Đầu Việc | Phụ Trách | Trạng Thái | Mô Tả Dễ Hiểu |
| :--- | :--- | :--- | :--- | :--- |
| `TASK-P6-01` | **Sửa lỗi mất màu Vàng (giữ chỗ) khi F5 / Làm mới lại trang Web** | `[@backend]` `[@frontend]` | `[DONE]` | **Hiện tượng lỗi:** Khi khách bấm chọn slot trên App, slot đổi sang màu Vàng và bên Web cũng hiện màu Vàng. Nhưng khi người dùng bấm F5 làm mới lại trang Web thì slot lại biến mất màu Vàng và trở về màu Xanh (trong khi trên App thì vẫn giữ).<br><br>**Giải pháp:** Nâng cấp API kiểm tra lịch (`/api/bookings/check-availability`) ở Backend để lấy thêm danh sách các slot đang được giữ chỗ tạm thời (Hold Slots trong bộ nhớ). Khi Web tải lại trang, hệ thống sẽ tự động vẽ lại màu Vàng cho những slot đang có người giữ. |
| `TASK-P6-02` | **Giới hạn chỉ chọn 1 slot và cho phép bấm lại để Hủy slot trên Mobile App** | `[@mobile]` | `[DONE]` | **Hiện tượng lỗi:**<br>1. Trên App hiện tại khách có thể bấm chọn cùng lúc nhiều slot (quy định là chỉ được chọn 1 slot duy nhất).<br>2. Khi đã chọn 1 slot rồi thì bấm lại vào chính slot đó không hủy được.<br><br>**Giải pháp:**<br>1. Khống chế logic chọn slot: Khách **chỉ được chọn duy nhất 1 khung giờ** (nếu bấm chọn ô giờ mới thì tự động bỏ chọn ô giờ trước đó).<br>2. Bật tính năng hủy chọn: Khi bấm lại vào chính slot đang chọn, App sẽ **bỏ chọn (hủy)** và gửi tín hiệu nhả slot về lại màu Xanh cho mọi người khác. |
| `TASK-P6-03` | **Chống kẹt màu Vàng & Khóa nhấp liên tục khi chọn slot nhanh (Debounce & Auto-release)** | `[@mobile]` `[@backend]` | `[DONE]` | **Hiện tượng lỗi:** Khi người dùng bấm liên tục thật nhanh vào các ô giờ khác nhau, một số ô bị kẹt thành màu Vàng ("Đang giữ chỗ"), không thể bấm vào để hủy được nữa, và khi chuyển sang chọn ô khác thì các ô bị kẹt đó vẫn không chịu mất đi.<br><br>**Giải pháp:**<br>1. **Ở App (Mobile):** Thêm cơ chế chống bấm dồn dập (Debounce / Khóa tạm thời 300ms giữa các lần bấm) để đường truyền mạng gửi tuần tự, tránh xung đột lệnh giữ/nhả slot.<br>2. **Ở Server (Backend):** Khi một thiết bị gửi lệnh giữ slot mới (`hold_slot`), Backend sẽ tự động rà soát và **hủy ngay mọi slot cũ mà chính thiết bị đó đang giữ trước đó**, đảm bảo 1 thiết bị chỉ bao giờ có tối đa 1 slot giữ chỗ trong hệ thống, dẹp bỏ triệt để hiện tượng kẹt màu vàng. |

## 🐛 PHASE 7: LỖI KHUNG GIỜ – SLOT CHỈ CHIẾM 1 Ô (08/11/2026)

> **Mô tả vấn đề:** Khi người dùng chọn một khung giờ trên App hoặc Web, hệ thống chỉ giữ (hold) đúng **1 slot 30 phút** thay vì giữ toàn bộ khung giờ theo thời lượng trận đấu đã chọn (ví dụ: 60 phút = 2 slot, 90 phút = 3 slot, 120 phút = 4 slot). Lỗi này xảy ra ở cả hai phía App và Web.

| Mã Task | Tên Đầu Việc | Agent Phụ Trách | Trạng Thái | Mô Tả Lỗi & Cách Sửa |
| :--- | :--- | :--- | :--- | :--- |
| `TASK-P7-01` | **Lỗi: Chọn khung giờ trên App chỉ giữ được 1 slot** | `[@mobile]` `[@backend]` | `[DONE]` | **Hiện tượng:** Trên App, khi người dùng chọn thời lượng 60 phút (hoặc 90p, 120p) rồi bấm vào một khung giờ, chỉ có **1 ô 30 phút** chuyển sang màu vàng (giữ chỗ). Đáng lẽ phải giữ 2 ô (nếu 60p), 3 ô (nếu 90p), hoặc 4 ô (nếu 120p).<br>**Cần sửa:** Khi gửi `hold_slot` lên server, phải truyền cả `startTime` lẫn `endTime` (dựa theo thời lượng đã chọn) để server giữ toàn bộ các slot trong khoảng đó, không chỉ 1 slot. |
| `TASK-P7-02` | **Lỗi: Chọn khung giờ trên Web cũng chỉ giữ được 1 slot** | `[@frontend]` `[@backend]` | `[DONE]` | **Hiện tượng:** Tương tự như App — trên giao diện Web, khi nhân viên hoặc khách chọn một khung giờ, chỉ có **1 ô** được tô vàng thay vì tô hết các ô theo thời lượng trận đấu.<br>**Cần sửa:** Web client cũng cần gửi `hold_slot` kèm đầy đủ `startTime` + `endTime`. Server cần broadcast `slot_locked` cho **tất cả các slot** nằm trong khoảng thời gian đó, để cả App lẫn Web đều hiển thị đúng số ô bị giữ. |


---

## 🐛 PHASE 8: SỬA LỖI MODAL BÀN LỄ TÂN (WEB ADMIN) & NHẢ SLOT KHI GIẢM THỜI LƯỢNG (08/11/2026)

> **Mô tả vấn đề:** Tiếp nhận phản hồi thực tế từ kiểm thử hệ thống:
> 1. **Giao diện Web Admin / Nhân viên:** Khi mở bảng "Đặt Sân Tại Quầy", người dùng không bấm tắt được bảng này. Đồng thời, khi đổi sang thời lượng thuê khác (ví dụ: từ 60 phút sang 90 phút hay 120 phút) thì toàn bộ trang web bị trắng màn hình (lỗi crash giao diện).
> 2. **Trải nghiệm Khách hàng (Web & App):** Khi khách hàng ban đầu tăng thời lượng thuê lên (ví dụ: từ 60 phút lên 90 phút, giữ 3 ô vàng), sau đó đổi ý giảm thời lượng xuống (ví dụ: về lại 60 phút, chỉ còn 2 ô), thì các ô giờ bị giảm đi ở phía sau vẫn bị kẹt màu vàng (không được nhả ra màu xanh để người khác đặt).

| Mã Task | Tên Đầu Việc | Agent Phụ Trách | Trạng Thái | Mô Tả Lỗi & Cách Sửa Chi Tiết |
| :--- | :--- | :--- | :--- | :--- |
| `TASK-P8-01` | **Sửa lỗi Modal "Đặt Sân Tại Quầy" không tắt được và Trắng trang khi đổi thời lượng (Web Admin)** | `[@frontend]` | `[DONE]` | **Hiện tượng lỗi:**<br>1. Khi nhân viên bấm mở popup "Đặt Sân Tại Quầy" trên trang Web Quản lý, sau đó bấm nút đóng (dấu `X` hoặc nút "Hủy") thì popup không biến mất.<br>2. Khi bấm vào danh sách chọn thời lượng thuê khác (ví dụ từ 60 phút sang 90 phút hay 120 phút), toàn bộ trang web lập tức biến thành màu trắng (React bị lỗi crash component).<br><br>**Cách sửa:**<br>- Soát lại hàm đóng modal (`handleCloseDeskBooking`) trong `StaffDashboard.jsx`: đảm bảo tham số truyền vào hàm nhả slot và hàm format thời gian luôn hợp lệ, không gây lỗi logic.<br>- Soát lại hàm đổi thời lượng (`handleDeskDurationChange`): xử lý an toàn phép tính giờ kết thúc (`calculateEndTime`) và giá tiền ước tính (`deskEstimated`), ngăn chặn giá trị null/undefined gây crash màn hình, giúp việc đổi thời lượng hiển thị mượt mà. |
| `TASK-P8-02` | **Sửa lỗi slot vẫn chiếm ô vàng khi khách hàng giảm thời lượng thuê xuống** | `[@backend]` `[@frontend]` `[@mobile]` | `[DONE]` | **Hiện tượng lỗi:**<br>Khi khách hàng A chọn khung giờ và tăng thời lượng lên (ví dụ 90 phút hoặc 120 phút), hệ thống giữ đúng 3 - 4 ô màu vàng. Tuy nhiên, khi khách hàng A đổi ý giảm thời lượng xuống lại (ví dụ từ 90 phút về 60 phút - chỉ còn 2 ô), thì ô thứ 3 (và thứ 4) trước đó vẫn bị chiếm màu vàng trên màn hình của mọi người, không tự động nhả về màu xanh.<br><br>**Cách sửa:**<br>- **Phía Server (Backend):** Khi nhận sự kiện `hold_slot` mới từ cùng 1 người dùng mà giờ kết thúc ngắn hơn giờ kết thúc cũ, Server sẽ tự động tính ra các khung giờ dôi dư bị cắt bớt và phát sóng sự kiện `slot_unlocked` cho các ô đó ngay lập tức.<br>- **Phía Client (Web & App):** Khi giảm thời lượng, giao diện tự động xóa các ô vượt quá thời lượng mới ra khỏi danh sách đang chọn, cập nhật màu slot tức thì, giải phóng hoàn toàn các ô trống cho khách hàng khác đặt. |
