# 00. DANH MỤC TẤT CẢ CHỨC NĂNG HỆ THỐNG (FULL SYSTEM FEATURES CATALOG)
> **Dự án:** Hệ Thống Quản Lý & Đặt Sân Bóng Đá Đa Nền Tảng (Football Field Booking System)  
> **Nền tảng hỗ trợ:** Web (React 18 / Vite) & Mobile App (Flutter / Dart) & Backend (Node.js Express / MySQL)  
> **Phiên bản:** 2.0.0 Enterprise Release | **Ngày biên soạn:** 16/11/2026  
> **Tác giả:** System Architect & Agile Product Manager  

---

## I. MA TRẬN PHÂN QUYỀN & NỀN TẢNG (ROLES & PLATFORMS)

Hệ thống được thiết kế theo kiến trúc phân tầng phục vụ **3 nhóm đối tượng người dùng** trên **2 nền tảng chính**:

| Vai Trò (Role) | Đối Tượng Sử Dụng | Nền Tảng Hỗ Trợ | Trọng Tâm Nghiệp Vụ |
| :--- | :--- | :---: | :--- |
| **Khách Hàng (Customer)** | Cầu thủ, đội trưởng, người đặt sân, người tìm kèo | **Web Client** & **Mobile App (Flutter)** | Xem lịch trống, đặt sân, chọn nước uống, nhận vé QR, quét VietQR, tìm đối thủ ghép trận. |
| **Nhân Viên Trực Ban (Staff)** | Lễ tân, thu ngân, nhân viên trông sân | **Web Staff Dashboard** *(Màn hình rộng quầy lễ tân)* | Vận hành lịch bàn trực ban, duyệt đơn, quét QR webcam, bán nước POS, gia hạn hiệp phụ, thu tiền. |
| **Chủ Sân / Quản Trị (Admin)** | Chủ cơ sở sân bóng, nhà quản lý | **Web Admin Dashboard** & **Mobile App (Flutter)** | Xem biểu đồ doanh thu real-time, duyệt đơn, bảo trì sân, quét QR camera điện thoại, phân ca trực. |

---

## II. CHI TIẾT CHỨC NĂNG DÀNH CHO KHÁCH HÀNG (CUSTOMER)

### 1. Quản Lý Tài Khoản & Bảo Mật (Authentication & Security)
* **Đăng ký tài khoản:** Khách hàng đăng ký bằng Số điện thoại (SĐT), Họ và tên, Mật khẩu. Hệ thống tự động kiểm tra trùng lặp SĐT.
* **Đăng nhập đa năng (Universal Login):** Đăng nhập nhanh bằng SĐT hoặc Tên tài khoản. Cấp phát JWT Bearer Token an toàn.
* **Quên mật khẩu bằng Mock OTP (Zero-cost OTP):** Gửi mã OTP xác thực 6 chữ số vào bộ nhớ đệm (có nút bấm điền nhanh 1-chạm để tiện demo, không tốn chi phí thuê SMS Gateway), sau đó đặt lại mật khẩu mới.
* **Đổi mật khẩu chủ động trong phiên (Phase 19):** Người dùng khi đang đăng nhập có thể bấm nút **"🔒 Đổi Pass"** trên thanh Menu (Web) hoặc tab Hồ sơ (Mobile), nhập mật khẩu cũ và đổi sang mật khẩu mới (yêu cầu tối thiểu 6 ký tự).
* **Đăng xuất an toàn:** Xóa sạch Token và thông tin phiên lưu trữ trong `localStorage` / `SharedPreferences`.

---

### 2. Tra Cứu & Trải Nghiệm Đặt Sân Trực Tuyến (Online Booking Flow)
* **Trang chủ giới thiệu sân:** Hiển thị hình ảnh mặt cỏ, dàn đèn cao áp, bảng giá cơ bản, đánh giá trung bình và các nút đặt sân nhanh.
* **Xem lịch sân đa chiều theo ngày:**
  * Chọn ngày bất kỳ qua DatePicker.
  * Bảng ma trận 30 phút trực quan, chia thành 4 ca rõ rệt: Ca sáng (05:00 - 11:00), Ca chiều (14:00 - 18:00), Ca tối Giờ Vàng (18:00 - 22:00), Ca đêm muộn (22:00 - 23:00).
* **Trạng thái ô giờ thời gian thực (Color-coded Slots):**
  * 🟢 **Xanh lá (+ TRỐNG):** Khung giờ rảnh, có thể bấm đặt ngay.
  * 🟡 **Vàng (GIỮ CHỖ):** Đang có khách khác mở form giữ chỗ tạm thời trong 5 phút (Real-time Socket.io TTL).
  * 🔴 **Đỏ (ĐÃ KÍN):** Đã có đội bóng đặt và được duyệt.
  * ⚪ **Xám (ĐÃ QUA):** Khung giờ đã trôi qua trong quá khứ.
  * 🟠 **Vàng nhạt (BẢO TRÌ):** Sân đang tạm khóa để bảo dưỡng cỏ/dàn đèn.
* **Đặt sân thông minh (Smart Booking Modal):**
  * Chọn thời lượng trận đấu linh hoạt: **60 phút (1 tiếng)**, **90 phút (1.5 tiếng)**, **120 phút (2 tiếng)**.
  * Tự động tính toán giờ kết thúc (`end_time`).
  * **Hệ thống tính giá động (Dynamic Pricing Engine):** Tự động áp dụng hệ số Giờ Vàng chiều tối (1.25x) và hệ số Cuối tuần Thứ 7 / CN (1.35x). Tự động phân rã tính đúng giá cho ca vắt ngang qua 2 khung giờ khác nhau (VD: 17:00 - 19:00).
* **Chọn dịch vụ tiện ích đi kèm (Add-on Services):**
  * Tích chọn nước giải khát (Nước suối Lavie, Nước tăng lực RedBull, Revive, Pocari Sweat) và phụ kiện (Áo bib phân đội, Bóng thi đấu).
  * Điều chỉnh số lượng tăng/giảm, tự động cộng dồn vào tổng tiền thanh toán tạm tính.
* **Khóa giữ chỗ tự động (Pessimistic Hold Slot):** Ngay khi khách mở popup đặt sân, ô giờ trên bảng lịch của tất cả người khác lập tức chuyển sang màu Vàng giữ chỗ trong 5 phút.

---

### 3. Vé Điện Tử & Thanh Toán Ngân Hàng Tự Động (Smart Ticket & VietQR)
* **Vé điện tử thông minh (Smart Electronic Ticket):**
  * Cung cấp mã vé độc nhất: `BOOKING_<ID>`.
  * Hiển thị mã vạch **QR Code Check-in** trực quan trên cả Web và Mobile App.
  * Hiển thị chi tiết: Tên sân, loại sân (5 người / 7 người), ngày thi đấu, khung giờ đá, tổng tiền và trạng thái thanh toán.
* **Thanh toán VietQR động chuẩn ngân hàng (Phase 18):**
  * Tích hợp chuẩn VietQR Quick Link liên ngân hàng (không hiển thị tên ngân hàng cụ thể cho khách).
  * Nút bấm **"THANH TOÁN VIETQR"** sinh mã QR động chứa sẵn: Số tài khoản chủ sân, Tên chủ tài khoản, Số tiền chính xác cần trả, Nội dung chuyển khoản chuẩn hóa `BOOKING_<ID>`.
  * Khách chỉ cần mở bất kỳ ứng dụng ngân hàng hoặc ví điện tử nào quét mã là thông tin tự động điền 100%, không lo chuyển nhầm số tài khoản.
  * Nút bấm sao chép nhanh STK, Số tiền và Nội dung chuyển khoản vào Clipboard.
* **Hủy đơn đặt sân chủ động:** Khách hàng có thể tự hủy đơn đặt sân trước giờ bóng lăn theo quy định. Hệ thống tự động giải phóng khung giờ trên lịch.
* **Đánh giá & Bình luận sau trận:**
  * Khi trận đấu kết thúc (`completed`), khách hàng có thể chấm điểm sao (1 đến 5 sao) và để lại nhận xét về chất lượng mặt cỏ, bóng, ánh sáng đèn.

---

### 4. Sàn Ghép Trận & Bản Đồ Kèo Phủi Trực Quan (Interactive Matchmaking Map)
* **Bản đồ ghép trận tương tác OpenStreetMap / Leaflet (Phase 21+):**
  * Chuyển đổi linh hoạt giữa **🗺️ Bản Đồ Trực Quan (Map View)** và **📋 Danh Sách Thẻ (List View)**.
  * Tự động ghim các Marker trực quan trên bản đồ địa lý theo tọa độ GPS:
    * 🟢 **Marker ⚽ (Xanh Lá):** Đội tìm đối thủ giao lưu (Đội vs Đội).
    * 🟠 **Marker 🏃 (Cam/Vàng):** Đội tuyển quân, tuyển thủ môn, tìm người đá ghép.
  * Khi click vào Marker trên bản đồ: Popup hiển thị đầy đủ thông tin: Loại sân (Sân 5 / Sân 7 / Sân 11), Kèo cưa tiền sân, Trình độ, Nút dẫn đường qua Google Maps, Nút gọi điện thoại và Nút sao chép số Zalo 1-chạm (không mở web tránh lỗi chặn link).
* **Luồng đăng kèo tự do - Không cần đặt sân trước, Không gò bó ngày giờ:**
  * **Chọn Loại Sân Bóng:** Lựa chọn nhanh giữa `[Sân 5]`, `[Sân 7]`, `[Sân 11]`, `[Futsal]` mà không bắt buộc phải chọn một sân cố định trong hệ thống.
  * **Địa chỉ / Link Google Maps:** Nhập địa chỉ hoặc dán link Google Maps (VD: `https://maps.app.goo.gl/...` hoặc tọa độ GPS). Hỗ trợ nút **"📍 Lấy vị trí GPS hiện tại của tôi"** để tự động ghim vị trí lên bản đồ tức thì.
  * **Không bắt buộc ngày/giờ đá:** Cầu thủ có thể đăng tìm đối tự do, hai bên liên hệ trao đổi chốt giờ linh hoạt sau.
  * **Kèo cưa tiền sân:** *Chia đôi (50/50)*, *Thua chịu 100%*, *Thua chịu 60/40*, *Chủ nhà bao sân*, *Chia tiền đầu người*, *Đá miễn phí*.
  * **Trình độ:** *Vui vẻ / Dưỡng sinh (Không xoạc)*, *Trung bình*, *Khá / Bắt bóng nhanh*, *Bán chuyên / Phủi cứng*.
  * **Thông tin liên hệ & Kết nối 1-chạm:** Tên liên hệ, SĐT (gọi ngay qua `tel:`), Số điện thoại Zalo (trang bị nút Copy SĐT 1-chạm dán vào Zalo tìm kiếm nhanh, loại bỏ hoàn toàn link Facebook), và Lời nhắn / Giới thiệu đội bóng.
* **Đóng bài & Quản lý bài đăng:** Chủ bài đăng hoặc Admin/Staff có thể bấm **"🔒 Đã Tìm Thấy Đối"** hoặc **"🗑️ Xóa Bài"** để bảo vệ tính riêng tư.

---

## III. CHI TIẾT CHỨC NĂNG DÀNH CHO NHÂN VIÊN LỄ TÂN (STAFF)
*(Vận hành trên Web Staff Dashboard dành riêng cho màn hình máy tính bàn tại quầy lễ tân)*

### 1. Bàn Điều Hành Trực Ban Thời Gian Thực (Interactive Desk Timeline)
* **Ma trận lịch sân trực ban thời gian thực:**
  * Lễ tân theo dõi toàn bộ các sân theo từng cột và từng mốc 30 phút.
  * Cập nhật tức thì khi có biến động thông qua WebSocket mà không cần bấm F5 tải lại trang.
* **Đặt sân trực tiếp tại bàn (Desk Booking):**
  * Dành cho khách vãng lai đến đặt trực tiếp tại quầy hoặc gọi điện đặt sân qua hotline.
  * Lễ tân click trực tiếp vào ô giờ trống, nhập tên khách, SĐT và chọn thời lượng (60p, 90p, 120p).
  * Đơn đặt tại bàn được tự động chuyển thẳng sang trạng thái **Đã duyệt (`confirmed`)**.

### 2. Quét Mã QR Check-in Đón Khách (Webcam & Scanner)
* **Quét mã QR bằng Webcam máy tính / Laptop:**
  * Tích hợp thư viện `html5-qrcode` bật trực tiếp camera máy tính.
  * Hướng camera vào màn hình điện thoại của khách $\rightarrow$ Tự động đọc chuỗi `BOOKING_<ID>` $\rightarrow$ Phát hiện đơn $\rightarrow$ Chuyển trạng thái đơn sang **"Đang đá" (`checked_in`)** trong vòng 1 giây.
* **Check-in thủ công:** Ô nhập mã vé nhanh trên thanh công cụ hỗ trợ lễ tân gõ mã vé và bấm Check-in tức thì.
* **Phát sóng real-time:** Sự kiện đón khách được bắn qua Socket.io, đổi màu ô giờ trên bảng lịch của tất cả các màn hình khác sang màu Cyan (Đang đá).

### 3. POS Quầy Dịch Vụ Nước Uống & Trang Phục (Add-on Services POS)
* Bán lẻ trực tiếp tại quầy hoặc gán dịch vụ phát sinh vào hóa đơn của sân đang đá.
* Danh mục: Nước ngọt, nước khoáng, nước bù điện giải, thuê áo bib, thuê bóng, giày đá bóng.
* Hệ thống tự động tính lại tổng tiền thanh toán cuối cùng.

### 4. Gia Hạn Giờ Đá Hiệp Phụ (In-game Extension Flow - Phase 14)
* Khi trận đấu sắp hết giờ, nếu khách có nhu cầu đá thêm, lễ tân bấm nút **"Gia Hạn"** ngay trên đơn.
* **Các mốc gia hạn linh hoạt:** **+30 phút**, **+60 phút (1 tiếng)**, **+90 phút (1.5 tiếng)**, **+120 phút (2 tiếng)**.
* **Thuật toán kiểm tra xung đột:**
  * Nếu khung giờ tiếp theo còn trống: Hệ thống tự động kéo dài `end_time`, tính thêm tiền theo bảng giá giờ tương ứng và ghi chú vào hóa đơn.
  * Nếu khung giờ tiếp theo đã có người đặt trước: Hệ thống tự động báo lỗi xung đột và **đưa ra danh sách các sân bóng khác đang rảnh cùng giờ** để lễ tân gợi ý khách chuyển sân.

### 5. Thu Tiền & Hoàn Tất Trận Đấu
* **Cập nhật trạng thái thanh toán:** Chuyển đổi linh hoạt giữa: *Chưa thanh toán* (`unpaid`) $\rightarrow$ *Đã đặt cọc* (`deposited`) $\rightarrow$ *Đã thanh toán 100%* (`paid`).
* **Hiện mã VietQR quầy thu ngân:** Mở popup VietQR động có sẵn số tiền còn thiếu để khách quét mã chuyển khoản tại quầy.
* **Hoàn tất ca đá (`completed`):** Kết thúc trận đấu, giải phóng sân cỏ để đón ca tiếp theo.

---

## IV. CHI TIẾT CHỨC NĂNG DÀNH CHO QUẢN TRỊ VIÊN / CHỦ SÂN (ADMIN)
*(Hỗ trợ cả trên Web Admin Dashboard và Mobile App Flutter)*

### 1. Trung Tâm Điều Hành & Phân Tích Doanh Thu (Executive Analytics Dashboard)
* **Bảng tổng quan tài chính tự động (KPI Cards):**
  * Tổng doanh thu toàn thời gian.
  * Doanh thu thực tế hôm nay.
  * Tổng số lượt đặt sân & Tổng số ca đá đã hoàn tất.
  * Tỷ lệ đơn chờ duyệt, đơn đang đá và đơn bị hủy.
* **Bộ lọc doanh thu đa chiều thông minh (Dynamic Revenue Filter):**
  * Lọc theo: *Hôm nay*, *Ngày bất kỳ*, *Theo tháng trong năm*, *Theo năm*, *Toàn thời gian*.
  * Các chỉ số doanh thu và giá trị đơn trung bình (`AOV`) tự động tính toán lại tức thì.
* **Biểu đồ biến động doanh thu 7 ngày gần nhất (Bar Chart):**
  * Trực quan hóa doanh số từng ngày trong tuần, làm nổi bật cột doanh thu của ngày hôm nay.
* **Phân tích hiệu suất theo 4 ca trong ngày:**
  * Đo lường tỷ trọng doanh thu của Ca Sáng, Ca Chiều, Ca Tối Giờ Vàng và Ca Đêm Muộn.

### 2. Quản Lý Danh Sách Đơn Đặt Sân (Bookings Master Management)
* **Bộ lọc đơn toàn diện:**
  * Lọc theo trạng thái: *Tất cả*, *Chờ duyệt*, *Đã duyệt*, *Đang đá*, *Hoàn tất*, *Đã hủy*.
  * Lọc theo ngày thi đấu (DatePicker).
  * Thanh tìm kiếm đa năng: Tìm theo Tên khách, Số điện thoại, Mã đơn (`#ID`), Tên sân bóng.
* **Điều khiển vòng đời đơn đặt sân (Lifecycle Action Buttons):**
  * Chờ duyệt: Nút **"Duyệt đơn"** (xác nhận lịch) / **"Từ chối"** (hủy đơn).
  * Đã duyệt: Nút **"Vào đá (Check-in)"** / **"Hủy đơn"**.
  * Đang đá: Nút **"Gia hạn"** (đá thêm giờ) / **"Hoàn thành đơn"**.
* **Camera QR Scanner trên Mobile Admin (Phase 20):**
  * Nút mở camera quét mã QR tích hợp trên AppBar ứng dụng Flutter (`admin_qr_scanner_screen.dart`).
  * Chủ sân đi dạo quanh sân cỏ chỉ cần cầm điện thoại quét mã trên vé của khách để đón khách vào sân ngay lập tức mà không cần ngồi máy tính bàn.
  * Tích hợp danh sách chạm 1-chạm để test đón khách nhanh trên máy ảo.

### 3. Quản Lý Danh Mục Sân Bóng & Trạng Thái Bảo Trì (Pitches Management)
* **Danh sách sân bóng:** Hiển thị danh mục sân 5, sân 7 kèm đơn giá cơ bản và ảnh đại diện.
* **Công tắc bật/tắt bảo dưỡng sân (Maintenance Toggle):**
  * Gạt công tắc chuyển sân sang trạng thái **Bảo trì (`maintenance`)**.
  * Ngay lập tức toàn bộ cột giờ của sân đó trên Web và Mobile chuyển sang màu vàng nhạt có biểu tượng 🛠️ BẢO TRÌ, ngăn chặn khách hàng đặt vào khung giờ sửa chữa cỏ/đèn.
* **Thêm mới & Chỉnh sửa sân:** Cập nhật tên sân, phân loại sân, giá giờ cơ bản, upload ảnh đại diện Base64 và album hình ảnh chi tiết.

### 4. Quản Lý Ca Trực Ban Nhân Viên (Staff Shift Management)
* Xem danh sách nhân viên trực ban kèm ca làm việc được phân công (Ca sáng: 05:00 - 14:00; Ca chiều/tối: 14:00 - 23:00).
* Giám sát nhân viên nào đang chịu trách nhiệm trực ban trong khung giờ hiện tại.

### 5. Cấu Hình Khung Giờ & Bảng Giá Động (Time Slot & Pricing Rules)
* Xem và quản lý quy định 4 ca hoạt động trong ngày.
* Quản lý hệ số nhân giá giờ cao điểm (`price_multiplier`) và hệ số nhân cuối tuần (`weekend_multiplier`).

### 6. Quản Lý Kèo Ghép Trận & Tuyển Quân Toàn Hệ Thống (Matchmaking Master CMS)
* **Tab quản trị tập trung `🤝 Quản Lý Ghép Trận` trên Web Admin Dashboard:**
  * Bảng thống kê tóm tắt 4 chỉ số: *Tổng bài đăng*, *Kèo đang mở tìm đối*, *Kèo đã ghép xong*, *Kèo đã đóng/hết hạn*.
  * **Bộ lọc & Tìm kiếm bài đăng đa năng:**
    * Lọc theo trạng thái: *Tất cả*, *🟢 Đang tìm đối*, *🔒 Đã tìm thấy đối*, *⏳ Đã đóng / Hết hạn*.
    * Lọc theo loại kèo: *Tất cả*, *⚽ Tìm đối thủ (Đội vs Đội)*, *🏃 Tuyển quân / Đá ghép*.
    * Thanh tìm kiếm tức thời theo: Tên người đăng, Số điện thoại, Tiêu đề hoặc Tên sân bóng.
  * **Quyền hạn can thiệp kiểm duyệt của Quản Trị Viên:**
    * Nút **`[🔒 Khóa / Đóng Kèo]`**: Chủ động chuyển trạng thái bài đăng sang *Đã tìm thấy đối* để dập tắt các bài đăng đã chốt hoặc nghi ngờ làm phiền người dùng.
    * Nút **`[🗑️ Xóa Bài]`**: Xóa vĩnh viễn khỏi cơ sở dữ liệu các bài đăng vi phạm chính sách, bài đăng spam hoặc thông tin rác.
    * Nút **`[🗺️ Xem Bản Đồ Kèo]`**: Dẫn thẳng sang màn hình Bản đồ tương tác Leaflet để xem vị trí trực quan của các bài đăng.

### 7. Cấu Hình Tài Khoản Thanh Toán & Mã QR Động (Payment & QR Settings CMS)
* **Tab quản trị `💳 Cấu Hình Thanh Toán` trên Web Admin Dashboard:**
  * **Tùy biến tài khoản nhận tiền:** Cập nhật Tên chủ tài khoản (Người thụ hưởng), Số tài khoản nhận tiền.
  * **Mã ngân hàng phía Backend:** Lựa chọn mã ngân hàng để hệ thống sinh mã VietQR tự động chính xác (MB, VCB, VietinBank, Techcombank, VPBank, ACB...).
  * **Bảo mật giao diện khách hàng:** Không hiển thị tên ngân hàng cụ thể ra ngoài giao diện khách hàng (Web & Mobile) theo đúng chính sách bảo mật thông tin riêng.
  * **Tùy chọn tải ảnh QR tùy chỉnh:** Cho phép dán link hình ảnh mã QR riêng (ảnh tài khoản cá nhân, mã MoMo, VietQR tĩnh) nếu chủ sân muốn dùng ảnh của mình thay vì mã sinh tự động.
  * **Lời dặn thanh toán:** Soạn thảo hướng dẫn chuyển khoản hiển thị dưới mã QR cho khách.
  * **Live Preview:** Xem trước giao diện người dùng nhìn thấy ngay trên trang quản trị theo thời gian thực.

---

## V. CÁC QUY TẮC NGHIỆP VỤ CỐT LÕI (5 BUSINESS RULES)

Hệ thống bắt buộc tuân thủ 5 quy tắc nghiệp vụ nghiêm ngặt cả ở Client lẫn Backend:

```mermaid
flowchart TD
    Req[Khách Hàng Gửi Yêu Cầu Đặt Sân] --> BR1{BR-01: Ngày/Giờ Có Trong Quá Khứ?}
    BR1 -- Có --> Err1[Từ chối: Không cho đặt trong quá khứ 400]
    BR1 -- Không --> BR2{BR-02: start_time < end_time?}
    BR2 -- Không --> Err2[Từ chối: Giờ bắt đầu phải nhỏ hơn giờ kết thúc 400]
    BR2 -- Có --> BR5{BR-05: Thời lượng >= 60p & mốc chẵn 30p?}
    BR5 -- Không --> Err5[Từ chối: Tối thiểu 60 phút và mốc chẵn 30p 400]
    BR5 -- Có --> BR3{BR-03: Giờ mở cửa 05h-23h & Tránh giờ trưa 11h-14h?}
    BR3 -- Không --> Err3[Từ chối: Nằm ngoài giờ mở cửa hoặc dính giờ nghỉ trưa 400]
    BR3 -- Có --> Lock[Khởi Tạo Transaction MySQL + Khóa Bi Quan SELECT ... FOR UPDATE]
    Lock --> BR4{BR-04: Có đơn khác bị giao thoa thời gian?}
    BR4 -- Có --> Err4[Từ chối: Khung giờ đã bị người khác đặt trước 409 Conflict]
    BR4 -- Không --> Success[Tạo Đơn Thành Công + Phát Broadcast Socket.io]
```

1. **`BR-BOOKING-01` (Không cho phép đặt sân trong quá khứ):** Ngày và giờ bắt đầu đặt sân phải lớn hơn thời điểm hiện tại của máy chủ.
2. **`BR-BOOKING-02` (Ràng buộc thứ tự giờ):** Giờ bắt đầu (`start_time`) bắt buộc phải nhỏ hơn giờ kết thúc (`end_time`).
3. **`BR-BOOKING-03` (Giờ hoạt động & Giờ nghỉ trưa):** Sân bóng chỉ mở cửa từ `05:00` đến `23:00`. Chặn đứng toàn bộ các đơn đặt nằm trong hoặc vắt ngang qua khung giờ nghỉ trưa của nhân viên sân cỏ (`11:00 - 14:00`).
4. **`BR-BOOKING-04` (Chống trùng giờ tuyệt đối bằng Khóa Bi Quan):** Sử dụng MySQL ACID Transaction kết hợp lệnh `SELECT ... FOR UPDATE` và Composite Index `(pitch_id, booking_date, start_time, end_time)`. Khi 30 người cùng bấm đặt 1 sân tại cùng 1 giây, chỉ duy nhất 1 người thành công, 29 người còn lại nhận mã lỗi xung đột `409 Conflict`.
5. **`BR-BOOKING-05` (Thời lượng đặt sân tối thiểu):** Thời lượng đặt sân tối thiểu là **60 phút (1 tiếng)**. Mốc thời gian bắt đầu và kết thúc phải là số chẵn chia hết cho **30 phút** (Ví dụ: `17:00`, `17:30`, `18:00`; chặn các mốc lẻ như `17:15`, `18:40`).

---

## VI. BẢNG MA TRẬN SO SÁNH TÍNH NĂNG (WEB VS MOBILE APP)

| Nhóm Chức Năng | Tính Năng Chi Tiết | Nền Tảng Web | Nền Tảng Mobile App | Ghi Chú Nghiệp Vụ |
| :--- | :--- | :---: | :---: | :--- |
| **Xác thực** | Đăng ký tài khoản SĐT | ✅ | ✅ | Đồng bộ chung bảng `customers` |
| | Đăng nhập & Lưu phiên JWT | ✅ | ✅ | Lưu `localStorage` / `SharedPreferences` |
| | Quên mật khẩu qua Mock OTP | ✅ | ✅ | Tích hợp nút điền nhanh 1-chạm demo |
| | Đổi mật khẩu chủ động | ✅ | ✅ | Modal đổi mật khẩu trong phiên |
| **Đặt sân** | Xem ma trận lịch 30 phút theo ca | ✅ | ✅ | Phân biệt màu sắc trực quan |
| | Giữ chỗ tạm thời 5 phút | ✅ | ✅ | Real-time Socket.io TTL |
| | Chọn thời lượng 60p, 90p, 120p | ✅ | ✅ | Tự động tính tiền ca vắt ngang |
| | Chọn dịch vụ nước uống, áo bib | ✅ | ✅ | Cộng dồn hóa đơn tạm tính |
| **Vé & Thanh toán**| Xem vé điện tử & Mã QR Check-in | ✅ | ✅ | Render mã `BOOKING_<ID>` |
| | Thanh toán VietQR động liên ngân hàng | ✅ | ✅ | Không hiển thị tên ngân hàng cụ thể |
| | Đánh giá sao (1-5 sao) & Bình luận | ✅ | ✅ | Hiển thị sau khi hoàn tất trận |
| **Sàn ghép trận**| Tạo kèo tìm đối từ đơn đặt sân | ✅ | ✅ | Gắn huy hiệu "Sân Đã Đặt Trước" |
| | Sao chép số Zalo 1-chạm (Copy Clipboard) | ✅ | ✅ | Copy SĐT dán vào Zalo tìm kiếm kết bạn |
| | Kết nối Gọi điện thoại 1-chạm | ✅ | ✅ | Mở ứng dụng điện thoại |
| | Đóng kèo khi đã tìm thấy đối | ✅ | ✅ | Vô hiệu hóa nút liên hệ |
| **Bàn Lễ Tân** | Timeline trực ban thời gian thực | ✅ | ❌ *(Chuyển hướng)* | Phân công làm việc trên Web quầy |
| | Đặt sân tại bàn cho khách vãng lai | ✅ | ❌ | Ghi nhận đơn trực tiếp tại quầy |
| | Quét QR Check-in bằng Webcam | ✅ | ❌ | Sử dụng webcam máy tính bàn |
| | Bán nước & Dịch vụ POS tại chỗ | ✅ | ❌ | Thêm dịch vụ vào hóa đơn |
| | Gia hạn hiệp phụ (+30p, +60p, +90p) | ✅ | ❌ | Có thuật toán gợi ý sân trống thay thế |
| **Chủ sân (Admin)**| Bảng điều hành doanh thu đa chiều | ✅ | ✅ | Biểu đồ 7 ngày & 4 ca hoạt động |
| | Camera QR Scanner check-in đón khách | ❌ *(Dùng Webcam)* | ✅ *(Camera điện thoại)* | Chủ sân quét vé khi đi dạo quanh sân |
| | Quản lý & Gạt công tắc bảo trì sân | ✅ | ✅ | Khóa slot tức thì |
| | Quản lý ca trực ban nhân viên | ✅ | ✅ | Giám sát nhân sự |
| | Quản lý & Kiểm duyệt kèo ghép trận | ✅ | ❌ | Khóa kèo & Xóa bài vi phạm |
| | Cấu hình tài khoản thanh toán & Mã QR | ✅ | ❌ | Cấu hình STK, chủ TK, ảnh QR, ghi chú |

---

## VII. DANH MỤC SỰ KIỆN THỜI GIAN THỰC (SOCKET.IO EVENT MATRIX)

| Tên Sự Kiện (Event) | Nơi Phát (Emitter) | Nơi Nhận (Listener) | Mục Đích & Hiệu Ứng Giao Diện |
| :--- | :--- | :--- | :--- |
| `join_date` / `leave_date` | Web / Mobile Client | Backend Socket Server | Khách tham gia/rời khỏi phòng xem lịch của ngày thi đấu cụ thể. |
| `slot_locked` | Backend (khi khách mở form) | Toàn bộ Client đang xem ngày đó | Ô giờ lập tức chuyển sang màu **Vàng (GIỮ CHỖ)** kèm thời hạn TTL 5 phút. |
| `slot_unlocked` | Backend (khi khách đóng form / hết 5p) | Toàn bộ Client | Ô giờ giải phóng, chuyển lại màu **Xanh lá (+ TRỐNG)**. |
| `booking_created` | Backend (khi tạo đơn thành công) | Toàn bộ Client & Bàn lễ tân | Ô giờ chuyển sang màu **Đỏ (ĐÃ KÍN)**, danh sách bàn lễ tân cập nhật đơn mới. |
| `booking_cancelled` | Backend (khi đơn bị hủy) | Toàn bộ Client & Bàn lễ tân | Ô giờ chuyển về trạng thái trống, giải phóng lịch sân ngay tức khắc. |
| `check_in_success` | Backend (khi quét QR thành công) | Khách hàng & Bàn lễ tân | Vé điện tử và slot bàn trực ban nhảy trạng thái sang **Cyan (Đang đá)**. |
| `booking_extended` | Backend (khi gia hạn thành công) | Khách hàng & Bàn lễ tân | Kéo dài thêm các ô giờ tiếp theo và cập nhật tổng tiền thanh toán mới. |
| `pitch_status_changed` | Backend (khi Admin gạt bảo trì) | Toàn bộ Client | Sân chuyển trạng thái sang **Bảo trì (🛠️ Khóa)** hoặc hoạt động trở lại. |

---

> 📌 **Tài liệu tham khảo liên quan:**
> - Báo cáo hiện trạng & Phạm vi bàn giao: [`docs/01-current-state-and-mvp.md`](file:///d:/vsXanh/football-field-booking/docs/01-current-state-and-mvp.md)
> - Kiến trúc hệ thống & Sơ đồ CSDL: [`docs/02-architecture.md`](file:///d:/vsXanh/football-field-booking/docs/02-architecture.md)
> - Lộ trình phân rã công việc: [`docs/03-roadmap-tasks.md`](file:///d:/vsXanh/football-field-booking/docs/03-roadmap-tasks.md)
> - Bộ kịch bản kiểm thử chi tiết 132 test cases: [`docs/04-web-e2e-testing-checklist.md`](file:///d:/vsXanh/football-field-booking/docs/04-web-e2e-testing-checklist.md)
> - Ma trận đầu việc Master: [`TASKS.md`](file:///d:/vsXanh/football-field-booking/TASKS.md)
