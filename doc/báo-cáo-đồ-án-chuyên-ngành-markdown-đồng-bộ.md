<!-- HƯỚNG DẪN CHO AI AGENT (ANTIGRAVITY):

* Quét source code hiện tại trong workspace và đối chiếu với tài liệu này.
* Tìm các thẻ \[AGENT_SYNC: ...\] để điền thông tin mới, cập nhật bảng biểu, đường dẫn file, hoặc bổ sung tính năng mới từ project.
* Giữ nguyên văn phong học thuật, trang trọng bằng tiếng Việt. -->

# ĐỒ ÁN CHUYÊN NGÀNH

**BỘ GIÁO DỤC VÀ ĐÀO TẠO**\
**TRƯỜNG ĐẠI HỌC CÔNG NGHỆ TP. HỒ CHÍ MINH (HUTECH)**

* **Đề tài:** App đặt sân bóng đá
* **Ngành:** CÔNG NGHỆ THÔNG TIN
* **Chuyên ngành:** CÔNG NGHỆ PHẦN MỀM
* **Giảng viên hướng dẫn:** Trần Thị Vân Anh
* **Sinh viên thực hiện:**
  * Lê Nguyễn Gia Huy – MSSV: 2380614596
  * Nguyễn Trương Quốc Huy – MSSV: 2380600863
* **Lớp:** 23DTHC4
* **Địa điểm & Năm:** TP. Hồ Chí Minh, 2026

---

## DANH SÁCH CÁC TỪ VIẾT TẮT

| Chữ viết tắt | Tiếng Anh | Tiếng Việt |
| :--- | :--- | :--- |
| **ACID** | Atomicity, Consistency, Isolation, Durability | Tính nguyên tử, nhất quán, cô lập và bền vững (giao dịch CSDL) |
| **API** | Application Programming Interface | Giao diện lập trình ứng dụng |
| **CCU** | Concurrent Users | Số lượng người dùng truy cập đồng thời |
| **CORS** | Cross-Origin Resource Sharing | Cơ chế chia sẻ tài nguyên khác nguồn gốc |
| **CRUD** | Create, Read, Update, Delete | Thêm, Xem, Sửa, Xóa dữ liệu |
| **CSDL** | Database | Cơ sở dữ liệu |
| **E2E** | End-to-End | Kiểm thử đầu cuối (toàn diện quy trình) |
| **ENUM** | Enumeration | Kiểu dữ liệu liệt kê |
| **ERD** | Entity Relationship Diagram | Sơ đồ thực thể kết hợp |
| **F&B** | Food and Beverage | Dịch vụ ăn uống và giải khát |
| **FCM** | Firebase Cloud Messaging | Dịch vụ gửi thông báo đẩy của Firebase |
| **FK** | Foreign Key | Khóa ngoại |
| **HTTP / HTTPS** | Hypertext Transfer Protocol (Secure) | Giao thức truyền tải siêu văn bản (bảo mật) |
| **IDE** | Integrated Development Environment | Môi trường phát triển tích hợp |
| **JSON** | JavaScript Object Notation | Định dạng trao đổi dữ liệu JSON |
| **JWT** | JSON Web Token | Chuỗi mã hóa xác thực phiên người dùng |
| **OTP** | One-Time Password | Mật khẩu xác thực dùng một lần |
| **PK** | Primary Key | Khóa chính |
| **QR** | Quick Response | Mã phản hồi nhanh |
| **REST** | Representational State Transfer | Kiến trúc chuyển giao trạng thái đại diện |
| **SaaS** | Software as a Service | Phần mềm dạng dịch vụ |
| **SMS** | Short Message Service | Dịch vụ tin nhắn ngắn |
| **SQL** | Structured Query Language | Ngôn ngữ truy vấn có cấu trúc |
| **TTL** | Time To Live | Thời gian tồn tại của dữ liệu tạm thời |
| **UC** | Use Case | Ca sử dụng |
| **UI / UX** | User Interface / User Experience | Giao diện người dùng / Trải nghiệm người dùng |
| **UML** | Unified Modeling Language | Ngôn ngữ mô hình hóa thống nhất |
| **Base64** | Binary-to-Text Encoding | Chuẩn mã hóa dữ liệu nhị phân (hình ảnh) sang chuỗi văn bản |
| **CDP** | Chrome DevTools Protocol | Giao thức điều khiển trình duyệt Chrome phục vụ kiểm thử E2E |
| **GPS** | Global Positioning System | Hệ thống định vị tọa độ địa lý sân bóng trên bản đồ |
| **RAM** | Random Access Memory | Bộ nhớ truy cập ngẫu nhiên (lưu trạng thái giữ chỗ và cache sân liên kết) |
| **VIP** | Very Important Person | Hạng hội viên cao cấp nhất trong hệ thống 4 bậc |

---

## LỜI MỞ ĐẦU

Trong bối cảnh chuyển đổi số diễn ra mạnh mẽ trên mọi lĩnh vực đời sống và dịch vụ, việc ứng dụng công nghệ thông tin vào quản lý vận hành các cơ sở thể thao cộng đồng ngày càng trở nên cấp thiết. Tại Việt Nam, bóng đá phong trào trên các cụm sân cỏ nhân tạo (sân 5 người, sân 7 người, sân 11 người) thu hút đông đảo học sinh, sinh viên và người đi làm tham gia mỗi ngày. Tuy nhiên, thực tế cho thấy phần lớn các chủ sân hiện nay vẫn quản lý lịch đặt sân bằng sổ sách ghi chép thủ công, bảng tính rời rạc hoặc trao đổi qua điện thoại và tin nhắn mạng xã hội.

Phương thức quản lý thủ công này bộc lộ nhiều bất cập rõ rệt khi lượng khách tăng cao vào các khung giờ vàng buổi tối và dịp cuối tuần. Chủ sân và nhân viên lễ tân thường xuyên gặp khó khăn trong việc cập nhật tức thời trạng thái trống của từng sân, dễ dẫn đến tình trạng nhận trùng lịch cho hai đội bóng cùng một khung giờ. Bên cạnh đó, việc tính tiền thuê sân vắt qua nhiều ca có mức giá khác nhau, cộng dồn dịch vụ đi kèm (nước uống, áo tập, trọng tài...) và đối soát chuyển khoản tiền cọc mất nhiều thời gian, dễ phát sinh sai sót. Ở chiều ngược lại, người chơi bóng đá cũng gặp bất tiện khi phải gọi điện hỏi từng sân để tìm giờ trống, thiếu công cụ quản lý vé đặt sân minh bạch và gặp khó khăn khi muốn tìm kiếm đối thủ giao hữu có cùng trình độ, khu vực để chia sẻ chi phí thuê sân.

Nhận thấy tính cấp thiết của bài toán thực tế này, nhóm thực hiện lựa chọn đề tài Đồ án Chuyên ngành: **“Xây dựng Hệ thống Quản lý và Đặt sân bóng đá trực tuyến đa nền tảng tích hợp tìm đối thủ và thanh toán QR”**. Hệ thống được thiết kế theo mô hình đồng bộ thời gian thực (Real-time) giữa nền tảng Web (ReactJS) và ứng dụng di động (Flutter) thông qua máy chủ Node.js, WebSocket (Socket.IO) và hệ quản trị cơ sở dữ liệu MySQL.

Mục tiêu của đồ án không chỉ dừng lại ở việc số hóa thao tác đặt sân cơ bản, mà còn giải quyết triệt để bài toán xung đột đặt trùng lịch bằng cơ chế giữ chỗ tạm thời kết hợp khóa giao dịch cơ sở dữ liệu, tích hợp thanh toán chuyển khoản không tiền mặt qua ảnh mã QR của chủ sân (khách hàng ghi số điện thoại vào nội dung chuyển tiền để đối soát), phát hành vé điện tử mã QR hỗ trợ kiểm soát ra vào sân, đồng thời xây dựng cộng đồng tìm kèo giao hữu trực quan giúp gắn kết người chơi.

Báo cáo đồ án được tổ chức thành 4 chương chính như sau:

* **Chương 1 – Tổng quan đề tài:** Trình bày đặt vấn đề, lý do chọn đề tài, mục tiêu, đối tượng, phạm vi nghiên cứu và phân tích giải pháp đề xuất.
* **Chương 2 – Phân tích và thiết kế hệ thống:** Phân tích yêu cầu chức năng và phi chức năng, xây dựng sơ đồ Use Case, đặc tả chi tiết các ca sử dụng, thiết kế luồng nghiệp vụ, kiến trúc tổng thể và cơ sở dữ liệu quan hệ.
* **Chương 3 – Triển khai và xây dựng hệ thống:** Trình bày công nghệ sử dụng, cấu trúc tổ chức mã nguồn, giải pháp kỹ thuật xử lý đồng thời và tính giá đa ca, kết quả giao diện thực tế trên Web và Mobile App cùng quy trình kiểm thử hệ thống.
* **Chương 4 – Kết luận và hướng phát triển:** Tổng kết những kết quả đạt được, chỉ ra những hạn chế còn tồn tại và đề xuất hướng mở rộng hệ thống trong tương lai.

---

## CHƯƠNG 1: TỔNG QUAN ĐỀ TÀI

### 1.1. Đặt vấn đề và Lý do chọn đề tài

#### 1.1.1. Thực trạng quản lý tại các cụm sân bóng đá mini

Qua khảo sát quy trình hoạt động thực tế tại một số cụm sân bóng đá cỏ nhân tạo trên địa bàn TP. Hồ Chí Minh, quy trình đặt sân và quản lý hiện nay chủ yếu diễn ra qua các kênh truyền thống như gọi điện trực tiếp cho quản lý sân, nhắn tin qua Zalo/Facebook hoặc khách vãng lai đến đặt trực tiếp tại quầy. Toàn bộ lịch đặt sân được ghi nhận vào sổ tay hoặc file Excel trên một máy tính duy nhất tại quầy lễ tân.

Khi quy mô cụm sân mở rộng từ 4 đến 8 sân với nhiều loại hình (sân 5, sân 7, sân 11) và nhiều khung giờ hoạt động từ 05:00 sáng đến 23:00 đêm, cách làm thủ công này gây ra nhiều điểm nghẽn vận hành nghiêm trọng: nhân viên không thể cập nhật trạng thái trống cho khách ngay lập tức khi đang bận tiếp khách tại quầy; việc bàn giao ca trực giữa các nhân viên dễ dẫn đến sót lịch hoặc nhầm lẫn thông tin khách đã đặt cọc.

#### 1.1.2. Lý do chọn đề tài

Từ thực trạng trên, việc xây dựng một hệ thống quản lý và đặt sân bóng đá trực tuyến đa nền tảng mang lại giá trị thiết thực cho cả đơn vị kinh doanh sân bóng lẫn cộng đồng người chơi:

1. **Tự động hóa và minh bạch hóa quy trình đặt sân:** Người chơi có thể chủ động tra cứu lịch trống theo thời gian thực trên điện thoại hoặc trình duyệt Web, xem rõ bảng giá từng khung giờ và tự thao tác đặt sân mọi lúc, mọi nơi.
2. **Ngăn chặn xung đột dữ liệu giờ cao điểm:** Ứng dụng công nghệ truyền thông thời gian thực (WebSocket) và cơ chế khóa giao dịch cơ sở dữ liệu để loại bỏ hoàn toàn tình trạng hai người đặt trùng một sân trong cùng một khung giờ.
3. **Thúc đẩy thanh toán không tiền mặt và kiểm soát ra vào bằng mã QR:** Tích hợp chuẩn thanh toán giúp khách chuyển khoản nhanh, đúng số tiền, giảm thiểu sai sót khi đối soát; đồng thời sử dụng vé điện tử mã QR giúp nhân viên check-in nhanh chóng tại quầy.
4. **Kết nối cộng đồng người chơi bóng đá:** Tích hợp tính năng tìm đối thủ giao hữu ngay trên hệ thống đặt sân giúp các đội bóng dễ dàng ghép kèo, nâng cao tỷ lệ lấp đầy sân cho chủ đầu tư.

### 1.2. Mục tiêu và Phạm vi nghiên cứu

#### 1.2.1. Mục tiêu của đề tài

Đề tài tập trung hoàn thành các mục tiêu cụ thể sau:

* Xây dựng hệ thống hoạt động đồng bộ thời gian thực trên cả hai nền tảng **Web (ReactJS)** và **Mobile App (Flutter)** kết nối chung một hệ thống **Backend API (Node.js/Express + Socket.IO)** và cơ sở dữ liệu **MySQL**.
* Cài đặt cơ chế giữ chỗ tạm thời (Hold Slot có thời hạn 5 phút) kết hợp khóa giao dịch cơ sở dữ liệu (`FOR UPDATE`) để đảm bảo tính toàn vẹn dữ liệu khi có nhiều người dùng truy cập đồng thời.
* Xây dựng thuật toán tính giá thuê sân linh hoạt theo từng block 30 phút, tự động phân tách đơn giá ngày thường/cuối tuần và các khung giờ cao điểm (giờ vàng).
* Tích hợp quy trình thanh toán QR, phát hành **Vé điện tử mã QR** (hỗ trợ lưu trữ ngoại tuyến trên ứng dụng di động), hỗ trợ **gia hạn trận đấu** linh hoạt và **cộng đồng tìm đối thủ giao hữu** tích hợp bản đồ số, quản lý tiền cọc và điểm uy tín (Reputation Score).
* Xây dựng **mô hình Sân Gộp / Sân Liên Kết 2 chiều (Linked Pitches)** với cơ chế khóa chéo chống Deadlock, tự động đồng bộ trạng thái trống/khóa giữa sân lớn (sân gộp) và các sân con thành phần.
* Phát triển **Động cơ Hội viên 4 bậc (Membership Engine)** tự động tính tổng chi tiêu theo chu kỳ, thăng hạng tức thì, xét duyệt giữ hạng/hạ bậc định kỳ và tự động áp dụng chiết khấu khi đặt sân.
* Xây dựng phân hệ **Thông báo sự kiện (Events)** và **Cấu hình cụm sân / Giờ hoạt động linh hoạt** phát sóng đồng bộ thời gian thực từ Admin lên cả Web và Mobile App.

#### 1.2.2. Đối tượng sử dụng và phạm vi hệ thống

Hệ thống phục vụ 3 nhóm đối tượng người dùng với phân quyền rõ ràng:

* **Khách hàng (Customer):** Đăng ký tài khoản bằng số điện thoại, đăng nhập, khôi phục mật khẩu bằng mã OTP, xem danh sách sân và bảng giá, đặt sân trực tuyến, áp dụng mã khuyến mãi, chọn dịch vụ tiện ích đi kèm, thanh toán QR, lưu và xuất trình vé điện tử QR, gia hạn giờ đá, dời lịch/hủy đơn, đánh giá chất lượng sân và đăng tin/bắt kèo tìm đối thủ.
* **Nhân viên trực sân (Staff):** Theo dõi sơ đồ trạng thái các sân trong ngày, thực hiện đặt sân tại quầy cho khách vãng lai, quét mã QR check-in vé của khách khi đến sân, thao tác gia hạn giờ đá cho trận đang diễn ra và hỗ trợ đặt lại mật khẩu cho khách hàng.
* **Quản trị viên / Chủ sân (Admin):** Quản lý danh mục sân bóng và thư viện hình ảnh, cấu hình bảng giá theo ca, quản lý 4 nhóm dịch vụ tiện ích (ăn uống, dụng cụ, y tế, sự kiện), tạo chương trình khuyến mãi, quản lý tài khoản và ca trực nhân viên, cấu hình tài khoản ngân hàng nhận QR và xem báo cáo doanh thu, tỷ lệ lấp đầy sân.

### 1.3. Khảo sát hiện trạng và Giải pháp đề xuất

#### 1.3.1. Hạn chế của quy trình quản lý truyền thống

Quy trình đặt sân truyền thống tồn tại bốn nhược điểm chính: không có khả năng đồng bộ tức thời giữa nhiều kênh tiếp nhận đặt sân; phụ thuộc hoàn toàn vào thao tác ghi chép thủ công của nhân viên trực quầy; thiếu cơ chế giữ chỗ tạm thời trong lúc khách hàng đang thực hiện chuyển khoản đặt cọc; và không có công cụ thống kê tự động doanh thu theo từng sân, từng ca hay dịch vụ đi kèm.

#### 1.3.2. Giải pháp công nghệ đề xuất

*Bảng 1.1: So sánh quy trình quản lý sân bóng truyền thống và hệ thống đề xuất*

| Tiêu chí | Quy trình quản lý truyền thống | Giải pháp của hệ thống đề xuất |
| :--- | :--- | :--- |
| **Tra cứu lịch trống** | Gọi điện hoặc nhắn tin hỏi chủ sân, phản hồi chậm. | Xem trực tiếp ma trận khung giờ 30 phút theo ngày, cập nhật real-time qua Socket.IO. |
| **Chống trùng lịch** | Dễ ghi trùng lịch khi nhiều khách đặt cùng lúc. | Khóa giữ chỗ tạm thời 5 phút (màu vàng) + khóa Transaction `FOR UPDATE` trong MySQL. |
| **Tính giá & Khuyến mãi** | Tính nhẩm thủ công theo từng ca, dễ sai sót khi đá vắt ca. | Tự động tính tiền theo từng block 30 phút vắt qua nhiều ca, hệ số cuối tuần và mã giảm giá. |
| **Quản lý tiện ích** | Ghi chép rời rạc tiền nước uống, áo tập, bóng, trọng tài ra giấy; dễ tính sót khi thanh toán. | Danh mục hóa rõ ràng 4 nhóm tiện ích ngay lúc đặt sân, tự động cộng dồn vào hóa đơn và tách bạch doanh thu. |
| **Thanh toán & Check-in** | Chuyển khoản thủ công, đối soát tin nhắn, không có vé điện tử. | Hiển thị ảnh QR của chủ sân kèm tổng tiền và hướng dẫn khách ghi SĐT vào nội dung chuyển khoản; cấp vé điện tử QR (xem offline) và quét camera check-in. |
| **Tìm đối thủ giao lưu** | Đăng bài rời rạc trên các hội nhóm mạng xã hội. | Đăng tin tìm đối gắn trực tiếp với đơn đặt sân, lọc theo trình độ, cách chia tiền và bản đồ. |

### Tóm tắt chương 1

Chương 1 đã trình bày tổng quan về bài toán quản lý và đặt sân bóng đá mini trong thực tế, chỉ ra những bất cập của mô hình vận hành thủ công hiện nay và xác định rõ mục tiêu, đối tượng sử dụng cũng như phạm vi của đề tài. Trên cơ sở đó, nhóm thực hiện đã đề xuất giải pháp xây dựng hệ thống đặt sân trực tuyến đa nền tảng đồng bộ thời gian thực kết hợp thanh toán QR, vé điện tử mã QR và cộng đồng tìm đối thủ làm nền tảng cho bước phân tích và thiết kế chi tiết ở Chương 2.

---

## CHƯƠNG 2: PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

### 2.1. Phân tích yêu cầu hệ thống

#### 2.1.1. Yêu cầu chức năng

Hệ thống được phân rã thành 8 phân hệ chức năng chính:

1. **Quản lý tài khoản, xác thực và phân quyền:** Hỗ trợ đăng ký tài khoản khách hàng, đăng nhập hợp nhất tự động nhận diện vai trò (`customer`, `staff`, `admin`), đổi mật khẩu chủ động trong phiên, khôi phục mật khẩu qua mã OTP 6 chữ số, quản lý khóa/mở tài khoản khách hàng và phân ca trực nhân viên.
2. **Quản lý sân bóng, sân liên kết và cấu hình cụm sân:** Cho phép quản trị viên thêm, sửa, cập nhật trạng thái hoạt động, thông số kỹ thuật riêng của từng sân (`spec_size`, `spec_grass`, `spec_lighting`, `spec_netting`), tải lên thư viện hình ảnh, cấu hình **Sân Gộp / Sân Liên Kết 2 chiều (`pitch_links`)**, cấu hình thông tin địa chỉ cụm sân, tọa độ Google Maps, giờ đóng/mở cửa linh hoạt (`venue_settings`) và thiết lập bảng giá theo loại sân, ngày (`weekday`/`weekend`) và ca thi đấu.
3. **Đặt sân, giữ chỗ và gia hạn thời gian thực:** Hiển thị lưới khung giờ 30 phút theo từng ngày; hỗ trợ tạm giữ chỗ theo đúng thời lượng trận đấu (tự động khóa chéo sân gộp/sân con); đặt sân trực tuyến hoặc đặt tại quầy; hỗ trợ dời lịch, hủy đơn và gia hạn thời gian thi đấu ngay khi trận đấu đang diễn ra.
4. **Thanh toán QR và vé điện tử check-in:** Cho phép quản trị viên tải lên ảnh mã QR của chủ sân, cấu hình thông tin tài khoản thụ hưởng và mẫu nội dung chuyển khoản mặc định theo số điện thoại khách hàng (`payment_settings`); hiển thị ảnh QR chủ sân kèm nút sao chép số tài khoản, tổng tiền và số điện thoại chuyển khoản; cập nhật trạng thái thanh toán (`unpaid`, `deposited`, `paid`); phát hành vé điện tử mã QR và cho phép nhân viên/quản trị viên quét mã bằng camera trên cả Web và Mobile để check-in.
5. **Quản lý dịch vụ tiện ích, khuyến mãi và đánh giá:** Phân loại và quản lý danh mục các dịch vụ tiện ích đi kèm theo 4 nhóm nghiệp vụ: dụng cụ cho thuê, ăn uống & giải khát, y tế thể thao, nhân sự sự kiện. Cho phép khách hàng chọn số lượng dịch vụ ngay khi đặt sân hoặc nhân viên bổ sung tại quầy, tự động cộng dồn chi phí vào đơn hàng; đồng thời hỗ trợ quản lý mã khuyến mãi và đánh giá chất lượng sân.
6. **Sàn ghép trận giao hữu minh bạch (Matchmaking):** Hỗ trợ hai hình thức đăng kèo (`team_vs_team` tìm đối và `need_players` tuyển lẻ), hiển thị vị trí sân trên bản đồ khu vực (Leaflet), quản lý chỉ tiêu số lượng người tham gia (`slots_needed`), theo dõi trạng thái tiền cọc (`none`, `pending`, `submitted`, `confirmed`) và hệ thống **chấm điểm uy tín (`reputation_score`)** chống bùng kèo.
7. **Hệ thống Hội viên 4 bậc & Chăm sóc khách hàng tự động:** Cho phép quản trị viên cấu hình 4 hạng hội viên (`standard`, `silver`, `gold`, `vip`) theo mốc chi tiêu (`min_spend`), chỉ tiêu giữ hạng (`retain_spend`), chu kỳ hiệu lực (`duration_days`) và tỷ lệ chiết khấu (`discount_percent`). Hệ thống tự động thăng hạng, xét duyệt định kỳ, áp dụng giảm giá tự động khi đặt sân và hiển thị thống kê chi tiêu/lịch sử thi đấu cá nhân trên Mobile App.
8. **Quản lý Thông báo sự kiện & Báo cáo quản trị đa nền tảng:** Cho phép quản trị viên tạo, ghim, bật/tắt thông báo sự kiện (`event`, `tournament`, `promotion`, `maintenance`, `notice`) phát sóng tức thì qua Socket.IO lên Web và Mobile; theo dõi báo cáo doanh thu chi tiết tách bạch tiền sân/dịch vụ (`AdminRevenueDetailPanel`) và vận hành nhanh trên phân hệ Admin di động của ứng dụng Flutter.

#### 2.1.2. Yêu cầu phi chức năng

* **Tính đồng bộ thời gian thực (Real-time):** Trạng thái ô giờ (trống, đang giữ chỗ, đã đặt) phải được cập nhật đồng bộ giữa trình duyệt Web và ứng dụng di động trong thời gian dưới 1 giây thông qua kênh WebSocket.
* **Tính toàn vẹn và chống xung đột (Concurrency):** Đảm bảo tuyệt đối không xảy ra tình trạng đặt trùng một khung giờ trên cùng một sân ngay cả khi có hàng chục yêu cầu gửi đến đồng thời.
* **Tính sẵn sàng ngoại tuyến (Offline Availability):** Ứng dụng di động phải lưu bộ nhớ đệm vé điện tử gần nhất để khách hàng vẫn xuất trình được mã QR check-in ngay cả khi khu vực sân bóng mất kết nối Internet.
* **Bảo mật thông tin:** Mật khẩu người dùng phải được mã hóa một chiều bằng thuật toán bcrypt; các API quản trị phải được bảo vệ bằng cơ chế xác thực JWT Token và kiểm tra phân quyền chặt chẽ.

### 2.2. Mô hình hóa chức năng và Đặc tả Use Case

#### 2.2.1. Sơ đồ Use Case hệ thống

Hệ thống bao gồm 3 tác nhân chính là Khách hàng (Customer), Nhân viên (Staff) và Quản trị viên (Admin) tương tác với các nhóm chức năng như được minh họa trong Hình 2.1 và Hình 2.2.

> *\[Hình 2.1: Sơ đồ Use Case tổng quát của hệ thống\]*\
> *\[Hình 2.2: Sơ đồ Use Case chi tiết phân hệ Đặt sân, Thanh toán QR và Tìm đối thủ\]*

#### 2.2.2. Bảng đặc tả các Use Case chính

##### Bảng 2.1: Đặc tả Use Case UC-01 – Đăng ký và Đăng nhập hợp nhất (Universal Login)

| Thuộc tính | Nội dung mô tả |
| :--- | :--- |
| **Mã & Tên Use Case** | UC-01: Đăng ký và Đăng nhập hợp nhất (Universal Login) |
| **Tác nhân** | Khách hàng, Nhân viên, Quản trị viên |
| **Mô tả tóm tắt** | Cho phép người dùng đăng nhập qua một giao diện duy nhất bằng số điện thoại hoặc tên tài khoản; hệ thống tự động nhận diện vai trò và điều hướng vào đúng phân hệ làm việc. |
| **Tiền điều kiện** | Người dùng chưa đăng nhập vào hệ thống và thiết bị có kết nối mạng. |
| **Luồng sự kiện chính** | 1\. Người dùng chọn chức năng Đăng nhập (hoặc Đăng ký nếu là khách hàng mới).<br>2. Nếu đăng ký: nhập họ tên, số điện thoại, mật khẩu; hệ thống kiểm tra trùng lặp số điện thoại trong bảng `customers`, mã hóa mật khẩu bằng bcrypt và tạo tài khoản mới.<br>3. Nếu đăng nhập: nhập số điện thoại/tên đăng nhập và mật khẩu; hệ thống xác thực thông tin trong bảng `customers` hoặc `users`, sinh mã JWT Token và chuyển hướng: Admin → `/admin`, Staff → `/staff`, Khách hàng → `/booking`. |
| **Luồng ngoại lệ** | Sai tên đăng nhập/số điện thoại hoặc sai mật khẩu; số điện thoại đã tồn tại khi đăng ký; tài khoản bị vô hiệu hóa (`is_active = 0`). |
| **Hậu điều kiện** | Người dùng đăng nhập thành công và được cấp quyền truy cập tương ứng với vai trò. |

##### Bảng 2.2: Đặc tả Use Case UC-02 – Xem lịch trống và Tạm giữ chỗ (Hold Slot) theo thời gian thực

| Thuộc tính | Nội dung mô tả |
| :--- | :--- |
| **Mã & Tên Use Case** | UC-02: Xem lịch trống và Tạm giữ chỗ (Hold Slot) theo thời gian thực |
| **Tác nhân** | Khách hàng, Nhân viên, Hệ thống đồng bộ thời gian thực |
| **Mô tả tóm tắt** | Hiển thị lưới khung giờ 30 phút của các sân theo từng ngày và khóa tạm thời màu vàng các ô giờ người dùng đang chọn trong 5 phút để tránh người khác đặt trùng. |
| **Tiền điều kiện** | Có ít nhất một sân bóng đang ở trạng thái hoạt động. |
| **Luồng sự kiện chính** | 1\. Người dùng chọn ngày thi đấu; ứng dụng kết nối vào kênh đồng bộ của ngày đó và tải dữ liệu lịch đặt cùng danh sách ô đang giữ chỗ.<br>2. Người dùng chọn thời lượng trận đấu (60, 90 hoặc 120 phút) và nhấp vào khung giờ bắt đầu.<br>3. Ứng dụng gửi yêu cầu giữ chỗ kèm thời gian bắt đầu và kết thúc; máy chủ tự động giải phóng các ô cũ mà thiết bị này đang giữ trước đó, lưu khóa tạm mới trong 5 phút và phát tín hiệu cập nhật trạng thái màu vàng tới tất cả thiết bị khác. |
| **Luồng ngoại lệ** | Khung giờ đã có người đặt hoặc đang được thiết bị khác giữ; người dùng giảm thời lượng thuê khiến hệ thống tự động giải phóng các ô dư phía sau; hết 5 phút chưa xác nhận đặt thì hệ thống tự động trả ô về trạng thái trống màu xanh. |
| **Hậu điều kiện** | Các khung giờ được giữ độc quyền tạm thời để người dùng hoàn tất thủ tục đặt sân. |

##### Bảng 2.3: Đặc tả Use Case UC-03 – Tạo đơn đặt sân, khuyến mãi và dịch vụ

| Thuộc tính | Nội dung mô tả |
| :--- | :--- |
| **Mã & Tên Use Case** | UC-03: Tạo đơn đặt sân, áp dụng khuyến mãi và dịch vụ tiện ích |
| **Tác nhân** | Khách hàng, Nhân viên đặt sân tại quầy |
| **Mô tả tóm tắt** | Tạo đơn đặt sân chính thức trong cơ sở dữ liệu với cơ chế chống xung đột đồng thời, tính tiền tự động theo từng khung 30 phút, áp dụng mã giảm giá và chọn các dịch vụ tiện ích đi kèm. |
| **Tiền điều kiện** | Khung giờ chọn không trùng với bất kỳ đơn hợp lệ nào khác trên cùng sân và ngày. |
| **Luồng sự kiện chính** | 1\. Người dùng nhập họ tên, số điện thoại liên hệ, tùy chọn nhập mã khuyến mãi và chọn số lượng các dịch vụ tiện ích đi kèm (nước uống, áo tập, bóng, trọng tài...).<br>2. Máy chủ mở giao dịch cơ sở dữ liệu và thực hiện khóa kiểm tra trùng giờ để đảm bảo không có hai yêu cầu nào ghi đè cùng lúc.<br>3. Hệ thống tính tổng tiền sân theo từng đoạn 30 phút, cộng tiền dịch vụ tiện ích, trừ chiết khấu khuyến mãi, lưu dữ liệu đơn đặt sân và chi tiết dịch vụ, ghi nhận thông báo và cập nhật lịch đặt tức thì tới toàn bộ người dùng. |
| **Luồng ngoại lệ** | Xung đột đặt trùng lịch đồng thời khiến giao dịch đến sau bị từ chối; mã khuyến mãi hết hạn hoặc chưa đạt giá trị đơn tối thiểu. |
| **Hậu điều kiện** | Đơn đặt sân cùng danh sách tiện ích được lưu vào cơ sở dữ liệu và lưới lịch chuyển sang trạng thái đã đặt màu đỏ trên toàn hệ thống. |

##### Bảng 2.4: Đặc tả Use Case UC-04 – Thanh toán QR và Cấp vé điện tử QR

| Thuộc tính | Nội dung mô tả |
| :--- | :--- |
| **Mã & Tên Use Case** | UC-04: Thanh toán mã QR và Cấp vé điện tử |
| **Tác nhân** | Khách hàng, Hệ thống |
| **Mô tả tóm tắt** | Hiển thị ảnh mã QR của chủ sân kèm tổng tiền, hướng dẫn khách hàng ghi số điện thoại vào nội dung chuyển khoản và cấp thẻ vé điện tử mã QR hỗ trợ lưu trữ ngoại tuyến trên ứng dụng di động. |
| **Tiền điều kiện** | Đơn đặt sân đã được khởi tạo thành công trên hệ thống và chủ sân đã cấu hình thông tin/ảnh QR thanh toán. |
| **Luồng sự kiện chính** | 1\. Hệ thống hiển thị ảnh mã QR do chủ sân tải lên (`qr_image_url`), thông tin chủ tài khoản, số tài khoản, tổng số tiền cần thanh toán và nội dung chuyển khoản gợi ý là số điện thoại đặt sân của khách hàng (kèm nút Sao chép).<br>2. Khách hàng quét ảnh QR bằng ứng dụng ngân hàng, nhập số tiền và ghi số điện thoại đặt sân vào nội dung chuyển khoản để nhân viên/chủ sân đối soát.<br>3. Nhân viên hoặc quản trị viên xác nhận trạng thái thanh toán (đã đặt cọc hoặc đã thanh toán đủ), hệ thống cập nhật đơn sang đã xác nhận, hiển thị vé điện tử mã QR và lưu bản sao vé vào bộ nhớ cục bộ trên thiết bị di động. |
| **Luồng ngoại lệ** | Khách hủy thao tác thanh toán hoặc đơn bị hủy tự động khi quá thời hạn giữ chỗ. |
| **Hậu điều kiện** | Khách hàng nhận được vé điện tử hợp lệ để làm thủ tục nhận sân khi đến thi đấu. |

##### Bảng 2.5: Đặc tả Use Case UC-05 – Gia hạn trận đấu (Extend Match)

| Thuộc tính | Nội dung mô tả |
| :--- | :--- |
| **Mã & Tên Use Case** | UC-05: Gia hạn trận đấu |
| **Tác nhân** | Khách hàng, Nhân viên, Quản trị viên |
| **Mô tả tóm tắt** | Kéo dài thời gian thi đấu của trận đang diễn ra thêm 30, 60, 90, 120 phút hoặc số phút tùy chọn. |
| **Tiền điều kiện** | Đơn đặt sân đang ở trạng thái đã nhận sân và thi đấu. |
| **Luồng sự kiện chính** | 1\. Người dùng chọn chức năng Gia hạn và chọn mốc thời gian muốn đá thêm.<br>2. Máy chủ kiểm tra các khung giờ nối tiếp trên cùng sân bằng khóa giao dịch cơ sở dữ liệu.<br>3. Nếu khung giờ kế tiếp còn trống: hệ thống cập nhật thời gian kết thúc mới, cộng phụ phí khung giờ mở rộng vào tổng tiền đơn hàng và phát tín hiệu khóa các ô giờ vừa mở rộng trên toàn bộ hệ thống. |
| **Luồng ngoại lệ** | Khung giờ kế tiếp của sân hiện tại đã có khách đặt trước nên hệ thống từ chối gia hạn trên sân cũ và gợi ý danh sách các sân khác đang trống cùng khung giờ. |
| **Hậu điều kiện** | Thời gian kết thúc và tổng chi phí đơn đặt sân được cập nhật đồng bộ. |

##### Bảng 2.6: Đặc tả Use Case UC-06 – Quét mã QR Check-in tại quầy

| Thuộc tính | Nội dung mô tả |
| :--- | :--- |
| **Mã & Tên Use Case** | UC-06: Quét mã QR nhận sân tại quầy |
| **Tác nhân** | Nhân viên, Quản trị viên |
| **Mô tả tóm tắt** | Sử dụng máy ảnh trên ứng dụng Web hoặc di động để quét mã QR trên vé điện tử của khách khi đến sân nhằm xác nhận thủ tục nhận sân. |
| **Tiền điều kiện** | Nhân viên hoặc Quản trị viên đã đăng nhập và cấp quyền truy cập máy ảnh cho ứng dụng. |
| **Luồng sự kiện chính** | 1\. Nhân viên mở giao diện quét mã QR và hướng máy ảnh vào vé điện tử của khách hàng.<br>2. Hệ thống giải mã thông tin đơn đặt sân, kiểm tra tính hợp lệ và cập nhật trạng thái đơn sang đã nhận sân.<br>3. Hệ thống phát tín hiệu cập nhật đồng bộ trạng thái vé sang đang thi đấu. |
| **Luồng ngoại lệ** | Mã QR không hợp lệ, không tìm thấy đơn đặt sân hoặc đơn đã bị hủy trước đó. |
| **Hậu điều kiện** | Lượt nhận sân được ghi nhận chính xác trên hệ thống. |

##### Bảng 2.7: Đặc tả Use Case UC-07 – Đăng tin và Bắt kèo tìm đối thủ giao hữu (Matchmaking)

| Thuộc tính | Nội dung mô tả |
| :--- | :--- |
| **Mã & Tên Use Case** | UC-07: Đăng tin và Bắt kèo tìm đối thủ giao hữu |
| **Tác nhân** | Khách hàng |
| **Mô tả tóm tắt** | Cho phép chủ đơn đặt sân đăng tin tìm đối thủ giao hữu và cho phép đội bóng khác gửi yêu cầu nhận kèo. |
| **Tiền điều kiện** | Chủ kèo có đơn đặt sân hợp lệ và chưa bị hủy. |
| **Luồng sự kiện chính** | 1\. Chủ kèo chọn đơn đặt sân, nhập trình độ đội bóng, hình thức chia tiền sân (chia đôi 50-50, đội thua trả hết hoặc chủ sân bao) và mô tả chi tiết; hệ thống lưu tin tìm đối ở trạng thái đang mở.<br>2. Người chơi khác xem danh sách kèo mở hoặc bản đồ khu vực và gửi thông tin liên hệ để nhận kèo.<br>3. Hệ thống cập nhật trạng thái kèo sang đã chốt đối, lưu thời điểm chốt kèo và gửi thông báo xác nhận cho cả hai bên. |
| **Luồng ngoại lệ** | Kèo đã có đội khác nhận trước hoặc đơn đặt sân gốc bị hủy. |
| **Hậu điều kiện** | Hai đội bóng được kết nối thông tin liên hệ để tiến hành thi đấu giao hữu. |

##### Bảng 2.8: Đặc tả Use Case UC-08 – Quản lý Sân Gộp / Sân Liên Kết 2 chiều và Chống xung đột khóa chéo

| Thuộc tính | Nội dung mô tả |
| :--- | :--- |
| **Mã & Tên Use Case** | UC-08: Quản lý Sân Gộp / Sân Liên Kết 2 chiều và Chống xung đột khóa chéo |
| **Tác nhân** | Quản trị viên, Khách hàng, Nhân viên, Hệ thống đồng bộ thời gian thực |
| **Mô tả tóm tắt** | Thiết lập quan hệ cha–con giữa sân lớn (sân gộp, ví dụ Sân 7) và các sân nhỏ cấu thành (ví dụ Sân 5A, 5B), đồng thời tự động khóa chéo lịch đặt và trạng thái giữ chỗ giữa các sân liên kết. |
| **Tiền điều kiện** | Các sân thành phần và sân gộp đã được khởi tạo trong bảng `pitches`. |
| **Luồng sự kiện chính** | 1\. Quản trị viên chọn sân gộp và gán danh sách các sân con liên kết; hệ thống lưu quan hệ vào bảng `pitch_links` và làm mới bộ nhớ đệm RAM (`refreshPitchLinksCache`).<br>2. Khi khách hàng hoặc nhân viên giữ chỗ/đặt sân trên một sân con, hệ thống tự động suy diễn tập sân xung đột (`conflictPitchIds`) gồm sân đó và sân cha liên kết (và ngược lại khi đặt sân cha sẽ khóa toàn bộ các sân con).<br>3. Hệ thống sắp xếp tập mã sân xung đột tăng dần để thực hiện khóa giao dịch `FOR UPDATE` chống Deadlock và phát tín hiệu khóa đồng loạt tới toàn bộ người dùng. |
| **Luồng ngoại lệ** | Một trong các sân con đã có đơn đặt ở khung giờ yêu cầu khiến yêu cầu đặt sân gộp bị từ chối với mã lỗi xung đột (`HTTP 409`). |
| **Hậu điều kiện** | Trạng thái trống/đang giữ/đã đặt được đồng bộ nhất quán 2 chiều giữa sân gộp và các sân con. |

##### Bảng 2.9: Đặc tả Use Case UC-09 – Đánh giá tự động Hạng Hội viên 4 bậc và Áp dụng chiết khấu

| Thuộc tính | Nội dung mô tả |
| :--- | :--- |
| **Mã & Tên Use Case** | UC-09: Đánh giá tự động Hạng Hội viên 4 bậc và Áp dụng chiết khấu |
| **Tác nhân** | Khách hàng, Quản trị viên, Hệ thống nền định kỳ |
| **Mô tả tóm tắt** | Tự động tổng hợp chi tiêu thực tế của khách hàng để thăng hạng hội viên (`standard`, `silver`, `gold`, `vip`), xét duyệt gia hạn/hạ bậc khi hết chu kỳ và tự động áp dụng phần trăm giảm giá khi tạo đơn đặt sân. |
| **Tiền điều kiện** | Bảng quy tắc `membership_tiers` đã được cấu hình ngưỡng chi tiêu (`min_spend`), chỉ tiêu giữ hạng (`retain_spend`), thời hạn (`duration_days`) và mức chiết khấu (`discount_percent`). |
| **Luồng sự kiện chính** | 1\. Sau khi đơn đặt sân được check-in, hoàn thành hoặc thanh toán đủ, động cơ `evaluateCustomerMembership` tính tổng chi tiêu (tiền sân + dịch vụ) trong chu kỳ hiện tại.<br>2. Nếu đạt mốc `min_spend` của hạng cao hơn, hệ thống lập tức thăng hạng, mở chu kỳ hiệu lực mới và phát sóng sự kiện `customer_membership_updated` qua Socket.IO.<br>3. Khi khách hàng đặt sân mới, hệ thống tự động tra cứu hạng hội viên hiện tại và trừ phần trăm ưu đãi tương ứng vào tổng tiền đơn hàng.<br>4. Định kỳ mỗi 6 giờ, hệ thống quét các tài khoản hết hạn chu kỳ (`NOW() > tier_expires_at`) để gia hạn nếu đạt `retain_spend` hoặc hạ 1 bậc liền kề. |
| **Luồng ngoại lệ** | Đơn đặt sân bị hủy không được tính vào tổng chi tiêu tích lũy; quản trị viên có thể chủ động điều chỉnh quy tắc và kích hoạt đồng bộ lại toàn bộ khách hàng (`/api/auth/membership-tiers/recalculate`). |
| **Hậu điều kiện** | Hạng hội viên, chu kỳ hiệu lực và quyền lợi chiết khấu của khách hàng luôn được cập nhật chính xác. |

##### Bảng 2.10: Đặc tả Use Case UC-10 – Quản lý Thông báo sự kiện và Sàn ghép trận có Tiền cọc & Điểm uy tín

| Thuộc tính | Nội dung mô tả |
| :--- | :--- |
| **Mã & Tên Use Case** | UC-10: Quản lý Thông báo sự kiện và Sàn ghép trận có Tiền cọc & Điểm uy tín |
| **Tác nhân** | Quản trị viên, Khách hàng |
| **Mô tả tóm tắt** | Cho phép quản trị viên phát hành thông báo sự kiện/giải đấu đồng bộ đa nền tảng và cho phép người chơi tham gia sàn ghép trận minh bạch với cơ chế xác nhận tiền cọc và chấm điểm uy tín sau trận. |
| **Tiền điều kiện** | Người dùng đã đăng nhập đúng vai trò (Admin để quản lý sự kiện; Customer để đăng/nhận kèo). |
| **Luồng sự kiện chính** | 1\. Đối với Sự kiện: Admin tạo bài đăng kèm ảnh minh họa, phân loại (`event`, `tournament`, `promotion`, `maintenance`, `notice`), ngày hiệu lực và tùy chọn ghim đầu trang; hệ thống lưu bảng `events` và phát sự kiện `events_updated` tới Web và Mobile.<br>2. Đối với Sàn ghép trận: Chủ kèo tạo bài đăng tìm đối hoặc tuyển người kèm số slot cần tuyển (`slots_needed`), mức cọc (`deposit_amount`) và tọa độ bản đồ; người chơi khác gửi yêu cầu tham gia (`match_participants`) và cập nhật trạng thái đã chuyển cọc.<br>3. Sau trận đấu, chủ kèo xác nhận trạng thái hoàn thành (`completed`) hoặc bùng kèo (`no_show`) để hệ thống tự động cộng/trừ điểm uy tín (`reputation_score` trong khoảng 0–100) của người tham gia. |
| **Luồng ngoại lệ** | Sự kiện hết ngày hiệu lực (`end_date < CURDATE()`) tự động ẩn khỏi giao diện khách hàng; kèo đã đủ số lượng slot sẽ tự động chuyển trạng thái `matched` và chặn đăng ký thêm. |
| **Hậu điều kiện** | Thông báo sự kiện hiển thị đồng bộ trên Web & Mobile; trạng thái kèo, tiền cọc và điểm uy tín người chơi được ghi nhận minh bạch. |

### 2.3. Thiết kế luồng nghiệp vụ và Kiến trúc hệ thống

#### 2.3.1. Sơ đồ tuần tự và sơ đồ hoạt động

Để làm rõ sự tương tác giữa Client (Web/Mobile), Socket.IO Server, REST API và Cơ sở dữ liệu MySQL trong các tình huống quan trọng:

> *\[Hình 2.3: Sơ đồ tuần tự (Sequence Diagram) quy trình Giữ chỗ, Đặt sân và Thanh toán QR\]*\
> *\[Hình 2.4: Sơ đồ hoạt động (Activity Diagram) quy trình Gia hạn trận đấu và Check-in mã QR\]*

#### 2.3.2. Kiến trúc tổng thể hệ thống

Hệ thống được thiết kế theo mô hình kiến trúc Client–Server 3 tầng tách biệt rõ trách nhiệm xử lý:

* **Tầng trình diễn (Presentation Layer):** Bao gồm ứng dụng Web và ứng dụng di động, giao tiếp với máy chủ thông qua giao thức HTTP/HTTPS cho các thao tác dữ liệu và WebSocket cho các sự kiện thời gian thực.
* **Tầng xử lý nghiệp vụ (Application Layer):** Máy chủ Node.js + Express đảm nhiệm xác thực người dùng bằng JWT, phân quyền truy cập, tính toán đơn giá thuê sân theo block 30 phút, điều phối bộ nhớ tạm giữ chỗ và phát sóng sự kiện theo từng phòng ngày.
* **Tầng lưu trữ dữ liệu (Data Layer):** Hệ quản trị cơ sở dữ liệu quan hệ MySQL sử dụng storage engine InnoDB hỗ trợ giao dịch ACID và khóa dòng/khoảng chỉ mục.

### 2.4. Thiết kế cơ sở dữ liệu

#### 2.4.1. Sơ đồ thực thể kết hợp (ERD)

Cơ sở dữ liệu `football_booking_db` được chuẩn hóa gồm **22 bảng dữ liệu** (bao gồm 15 bảng cốt lõi trong tập tin khởi tạo `backend/database/football_booking_db.sql` và 7 bảng mở rộng được tự động khởi tạo, đồng bộ cấu trúc khi khởi chạy máy chủ trong `backend/config/db.js`). Các bảng liên kết chặt chẽ thông qua hệ thống khóa chính (PK), khóa ngoại (FK) và các chỉ mục tổ hợp (`idx_booking_date_status`, `idx_pitch_date_status`, `idx_notif_recipient_read`, `idx_events_active_pinned`) nhằm tối ưu tốc độ truy vấn kiểm tra lịch trống và thông báo thời gian thực.

> *\[Hình 2.6a: Sơ đồ ERD phân hệ Đặt sân, Sân liên kết, Thanh toán, Dịch vụ & Khuyến mãi\]*\
> *\[Hình 2.6b: Sơ đồ ERD phân hệ Hội viên, Sàn ghép trận, Đánh giá, Sự kiện & Thông báo\]*

#### 2.4.2. Mô tả chi tiết các bảng dữ liệu

*Bảng 2.11: Mô tả chi tiết 22 bảng dữ liệu trong cơ sở dữ liệu `football_booking_db`*

| STT | Tên bảng | Mô tả chức năng | Các trường thuộc tính chính |
| :--- | :--- | :--- | :--- |
| 1 | `customers` | Lưu thông tin tài khoản khách hàng, hạng hội viên và điểm uy tín. | `id` (PK), `phone` (UNIQUE), `password`, `full_name`, `avatar_url`, `is_active`, `membership_tier`, `tier_started_at`, `tier_expires_at`, `reputation_score`, `created_at` |
| 2 | `users` | Lưu tài khoản quản trị viên và nhân viên trực sân. | `id` (PK), `username` (UNIQUE), `password`, `full_name`, `role` (`admin`/`staff`), `is_active`, `shift_assigned`, `created_at` |
| 3 | `pitches` | Lưu danh sách các sân bóng và thông số kỹ thuật riêng từng sân. | `id` (PK), `name`, `type`, `price_default`, `status`, `avatar_url`, `spec_size`, `spec_grass`, `spec_lighting`, `spec_netting` |
| 4 | `pitch_images` | Lưu thư viện hình ảnh chi tiết của từng sân. | `id` (PK), `pitch_id` (FK), `image_url`, `caption`, `created_at` |
| 5 | `pitch_links` | Lưu quan hệ Sân Gộp / Sân Liên Kết 2 chiều (cha–con). | `parent_pitch_id` (PK, FK), `child_pitch_id` (PK, FK) |
| 6 | `bookings` | Bảng trung tâm lưu thông tin các đơn đặt sân. | `id` (PK), `customer_id` (FK), `pitch_id` (FK), `booking_date`, `start_time`, `end_time`, `customer_name`, `customer_phone`, `total_price`, `promotion_id` (FK), `discount_amount`, `status`, `payment_status`, `created_by_user_id` (FK), `note`, `created_at` |
| 7 | `services` | Lưu danh mục các dịch vụ tiện ích tại sân. | `id` (PK), `name`, `category` (`drink`/`fnb`, `rental`, `medical`, `event`), `price`, `unit`, `is_active`, `created_at` |
| 8 | `booking_services` | Lưu chi tiết dịch vụ đi kèm theo từng đơn đặt sân. | `id` (PK), `booking_id` (FK), `service_id` (FK), `quantity`, `unit_price`, `created_at` |
| 9 | `promotions` | Lưu các chương trình và mã khuyến mãi. | `id` (PK), `title`, `code` (UNIQUE), `discount_type`, `discount_value`, `min_order_amount`, `start_date`, `end_date`, `is_active`, `created_at` |
| 10 | `pricing_rules` | Quy tắc đơn giá theo loại sân, khung giờ và ngày. | `id` (PK), `day_type` (`weekday`/`weekend`), `start_time`, `end_time`, `pitch_type`, `hourly_rate` |
| 11 | `time_slot_rules` | Quy tắc phân ca và hệ số nhân giá giờ cao điểm. | `id` (PK), `shift_name`, `start_time`, `end_time`, `price_multiplier`, `weekend_multiplier`, `note` |
| 12 | `time_slots` | Danh sách các khung giờ chuẩn và hệ số giá. | `id` (PK), `start_time`, `end_time`, `price_multiplier` |
| 13 | `match_requests` | Lưu tin tìm đối thủ cơ bản gắn trực tiếp với đơn đặt sân. | `id` (PK), `booking_id` (UNIQUE FK), `host_name`, `host_phone`, `skill_level`, `split_cost`, `status`, `challenger_name`, `challenger_phone`, `matched_at` |
| 14 | `match_posts` | Bảng nâng cấp Sàn ghép trận & tuyển người trên bản đồ số. | `id` (PK), `customer_id`, `booking_id`, `pitch_id`, `pitch_type`, `post_type` (`team_vs_team`/`need_players`), `title`, `match_date`, `start_time`, `end_time`, `pitch_name`, `pitch_address`, `google_maps_url`, `latitude`, `longitude`, `price_share_type`, `skill_level`, `positions_needed`, `slots_needed`, `deposit_amount`, `deposit_info`, `contact_name`, `contact_phone`, `zalo_link`, `facebook_link`, `status` |
| 15 | `match_participants` | Lưu danh sách người tham gia kèo, trạng thái cọc và biến động uy tín. | `id` (PK), `post_id` (FK), `customer_id`, `participant_name`, `participant_phone`, `note`, `deposit_status`, `status` (`joined`/`cancelled`/`no_show`/`completed`), `reputation_delta`, `created_at`, `updated_at` |
| 16 | `reviews` | Lưu đánh giá sao (1–5) gắn theo từng đơn đặt sân. | `id` (PK), `booking_id` (UNIQUE FK), `pitch_id` (FK), `customer_name`, `customer_phone`, `rating`, `comment`, `created_at` |
| 17 | `pitch_reviews` | Lưu nhận xét, đánh giá công khai theo từng sân bóng. | `id` (PK), `pitch_id` (FK), `customer_name`, `customer_phone`, `rating`, `comment`, `created_at` |
| 18 | `notifications` | Lưu thông báo thời gian thực gửi tới khách hàng và nhân viên/quản trị. | `id` (PK), `recipient_type` (`customer`/`admin_staff`), `phone_number`, `title`, `message`, `type`, `reference_id`, `is_read`, `created_at` |
| 19 | `membership_tiers` | Lưu cấu hình động 4 bậc hội viên và chính sách chiết khấu. | `tier_key` (PK), `display_name`, `min_matches`, `min_spend`, `retain_spend`, `duration_days`, `discount_percent`, `sort_order`, `updated_at` |
| 20 | `payment_settings` | Lưu cấu hình tài khoản ngân hàng, ảnh mã QR của chủ sân và mẫu nội dung chuyển khoản (`{phone}`). | `id` (PK), `account_name`, `account_number`, `bank_code`, `qr_image_url`, `instructions`, `content_template`, `updated_at` |
| 21 | `venue_settings` | Lưu thông tin địa chỉ cụm sân, link Google Maps và giờ hoạt động. | `id` (PK), `venue_name`, `address`, `google_maps_url`, `open_time`, `close_time`, `updated_at` |
| 22 | `events` | Lưu thông báo sự kiện, giải đấu, khuyến mãi, bảo trì phát sóng đa nền tảng. | `id` (PK), `title`, `content`, `event_type`, `image_url`, `start_date`, `end_date`, `is_pinned`, `is_active`, `created_by`, `created_at`, `updated_at` |

### Tóm tắt chương 2

Chương 2 đã hoàn thiện quá trình phân tích yêu cầu chức năng (8 phân hệ), phi chức năng và mô hình hóa hệ thống thông qua sơ đồ Use Case, 10 bảng đặc tả chi tiết các nghiệp vụ cốt lõi, sơ đồ tuần tự, sơ đồ hoạt động và kiến trúc 3 tầng. Đồng thời, cơ sở dữ liệu quan hệ `football_booking_db` gồm 22 bảng chuẩn hóa (15 bảng lõi và 7 bảng mở rộng tự động đồng bộ) đã được thiết kế đầy đủ làm nền tảng triển khai mã nguồn ở Chương 3.

---

## CHƯƠNG 3: TRIỂN KHAI VÀ XÂY DỰNG HỆ THỐNG

### 3.1. Công nghệ và Công cụ phát triển

#### 3.1.1. Công nghệ và công cụ sử dụng

*Bảng 3.1: Công nghệ và thư viện sử dụng trong hệ thống*

| Thành phần | Công nghệ / Thư viện sử dụng | Vai trò trong hệ thống |
| :--- | :--- | :--- |
| **Backend Core** | Node.js, Express `^4.19.2`, `mysql2/promise` `^3.10.1`, `dotenv` `^16.4.5`, `cors` `^2.8.5` | Xây dựng RESTful API, xử lý giao dịch CSDL bất đồng bộ, khóa Transaction và tự động đồng bộ schema. |
| **Real-time Engine** | `socket.io` `^4.8.4`, `socket.io-client` `^4.8.4` (Web), `socket_io_client` `^3.0.2` (Mobile) | Đồng bộ trạng thái giữ chỗ (Hold slot), khóa chéo sân liên kết, đặt sân, check-in, hội viên và sự kiện tức thì giữa Web & Mobile. |
| **Bảo mật & Upload** | `bcryptjs` `^2.4.3`, `jsonwebtoken` `^9.0.2`, `multer` `^2.4.0` | Mã hóa mật khẩu, xác thực phiên đa vai trò và tải ảnh sân bóng/sự kiện (hỗ trợ lưu file tĩnh và inline Base64 ≤ 500KB). |
| **Cơ sở dữ liệu** | MySQL / MariaDB (InnoDB) | Lưu trữ 22 bảng dữ liệu quan hệ, đánh chỉ mục kép tối ưu truy vấn lịch đặt sân và hỗ trợ `max_allowed_packet = 64MB`. |
| **Frontend Web** | React `^18.3.1`, Vite `^5.3.1`, `react-router-dom` `^6.24.1`, `axios` `^1.7.2`, `html5-qrcode` `^2.3.8`, `qrcode.react` `^3.1.0`, `leaflet` `^1.9.4` | Xây dựng giao diện người dùng, dashboard quản trị, hiển thị bản đồ ghép trận, sinh mã QR vé điện tử check-in và quét mã QR qua webcam. |
| **Mobile App** | Flutter (Dart SDK `^3.13.3`), `provider` `^6.1.5+1`, `dio` `^5.11.1`, `shared_preferences` `^2.5.6`, `flutter_dotenv` `^5.2.1`, `qr_flutter` `^4.1.0`, `cached_network_image` `^4.0.4`, `intl` `^0.20.3`, `url_launcher` `^6.3.0` | Ứng dụng di động đa nền tảng cho Khách hàng, Nhân viên và Quản trị viên; quản lý trạng thái, lưu vé QR offline, định dạng tiền tệ/ngày giờ và mở liên kết bản đồ/gọi điện. |

#### 3.1.2. Cấu trúc tổ chức thư mục dự án

Mã nguồn dự án được tổ chức khoa học thành 3 phân hệ chính cùng thư mục tài liệu và kịch bản kiểm thử tự động:

* **`backend/`:** Chứa máy chủ khởi chạy (`server.js`), bộ điều phối WebSocket (`socket.js`), cấu hình kết nối & tự động khởi tạo bảng CSDL (`config/db.js`), 8 bộ điều khiển nghiệp vụ (`controllers/` gồm `authController`, `bookingController`, `eventController`, `matchmakingController`, `notificationController`, `paymentSettingsController`, `pitchController`, `serviceController`), 8 tệp định tuyến tương ứng (`routes/`), lớp dịch vụ chuyên biệt (`services/` gồm `membershipService.js`, `pitchLinkService.js`, `notificationService.js`), middleware xác thực/upload (`middlewares/` gồm `authMiddleware.js`, `uploadMiddleware.js`) và file khởi tạo CSDL (`database/football_booking_db.sql`).

  > *\[Hình 3.1: Cấu trúc thư mục backend\]*
* **`frontend/`:** Chứa ứng dụng Web React (`src/`) với tầng gọi API (`api/axiosClient.js`), ngữ cảnh toàn cục (`context/` gồm `SocketContext.jsx`, `ConfirmContext.jsx`), 8 trang chức năng (`pages/` gồm `HomePage`, `CustomerAuthPage`, `CustomerBookingPage`, `CustomerHistoryPage`, `MatchmakingPage`, `LoginPage`, `StaffDashboard`, `AdminDashboard`), 14 thành phần giao diện nghiệp vụ (`components/` gồm `PaymentQRModal`, `QrCameraScannerModal`, `ExtendBookingModal`, `RescheduleBookingModal`, `MatchmakingMap`, `WeekStrip`, `AdminEventsPanel`, `AdminRevenueDetailPanel`, `PitchDetailModal`, `NotificationBell`, `ChangePasswordModal`, `ForgotPasswordModal`, `Navbar`, `LoginNavbar`) và bộ thành phần thiết kế chuẩn UI 3.0 Swiss (`components/common/` gồm `EditorialBadge`, `EditorialButton`, `MatchdayTicketStub`, `PrecisionDigitalPass`, `SwissBadge`, `SwissButton`).

  > *\[Hình 3.2: Cấu trúc thư mục frontend\]*
* **`mobile_app/`:** Chứa ứng dụng Flutter (`lib/`) với tầng lõi (`core/` gồm `api_client.dart`, `api_endpoints.dart`, `socket_service.dart`, `app_colors.dart`, `constants.dart`), mô hình dữ liệu (`models/` gồm `booking_model`, `match_post_model`, `pitch_model`, `user_model`), quản lý trạng thái (`providers/` gồm `auth_provider`, `booking_provider`, `pitch_provider`), 17 màn hình chức năng (`screens/` phục vụ cả Khách hàng, Nhân viên và Quản trị viên như `home_screen`, `booking_screen`, `my_bookings_screen`, `ticket_detail_screen`, `customer_stats_screen`, `matchmaking_screen`, `pitch_detail_screen`, `notifications_screen`, `login_screen`, `register_screen`, `forgot_password_screen`, `main_tab_screen`, `staff_notice_screen`, `admin_dashboard_screen`, `admin_bookings_screen`, `admin_pitches_screen`, `admin_qr_scanner_screen`) và bộ widget tái sử dụng (`widgets/` gồm `digital_pass_card`, `swiss_slot_cell`, `swiss_app_bar`, `swiss_badge`, `swiss_button`, `app_image`).

  > *\[Hình 3.3: Cấu trúc thư mục mobile_app\]*
* **`scripts/` & `docs/`:** Thư mục `docs/` chứa bộ tài liệu kiến trúc, đặc tả chức năng, kịch bản demo và tài liệu thiết kế UI 3.0; thư mục `scripts/` chứa 14 kịch bản Node.js gồm 12 kịch bản kiểm thử tự động (`test_*.js`) và 2 kịch bản tiện ích dữ liệu (`seed_demo_data.js`, `migrate_images_to_base64.js`).

  > *\[Hình 3.4: Cấu trúc thư mục scripts/docs\]*

### 3.2. Cài đặt các giải pháp kỹ thuật trọng tâm

#### 3.2.1. Cơ chế tạm giữ chỗ thời gian thực và chống đặt trùng

Để giải quyết bài toán xung đột khi nhiều người dùng cùng thao tác chọn một sân vào giờ cao điểm, hệ thống kết hợp hai lớp bảo vệ:

1. **Lớp khóa mềm trên WebSocket (`socket.js`):** Khi người dùng chọn khung giờ theo thời lượng (ví dụ 90 phút tương ứng 3 ô 30 phút), ứng dụng gửi sự kiện `hold_slot` kèm `startTime` và `endTime`. Máy chủ tự động giải phóng mọi ô giờ cũ mà thiết bị này đang giữ trước đó (chống kẹt ô vàng khi bấm nhanh), lưu thông tin giữ chỗ mới vào bộ nhớ với thời gian sống `TTL = 5 phút` và phát sóng `slot_locked` để tô vàng các ô giờ này trên mọi thiết bị khác. Khi người dùng giảm thời lượng thuê, máy chủ tự động tính toán phần thời gian dư bị cắt giảm và phát `slot_unlocked` trả lại màu xanh ngay lập tức.
2. **Lớp khóa cứng mức CSDL (`bookingController.js`):** Khi xác nhận tạo đơn, Backend mở giao dịch `BEGIN TRANSACTION` và thực hiện câu lệnh truy vấn kiểm tra trùng giờ kèm mệnh đề `FOR UPDATE` trên chỉ mục `idx_pitch_date_status`. Cơ chế khóa bi quan của InnoDB buộc các giao dịch đồng thời phải xếp hàng tuần tự, đảm bảo chỉ một giao dịch hợp lệ duy nhất được ghi nhận thành công (`HTTP 201`), các yêu cầu trùng lặp còn lại bị từ chối với mã lỗi xung đột (`HTTP 409`).

#### 3.2.2. Thuật toán tính giá thuê sân đa ca theo block 30 phút

Thay vì áp dụng cứng một mức giá cho toàn bộ trận đấu, thuật toán tính tiền chia khoảng thời gian từ `start_time` đến `end_time` thành từng đoạn 30 phút liên tiếp. Với mỗi đoạn 30 phút, hệ thống xác định ngày đặt là ngày thường hay cuối tuần và đối chiếu với bảng quy tắc giá để cộng dồn đơn giá chính xác. Cách tiếp cận này giúp hệ thống tính tiền chuẩn xác tuyệt đối đối với các trận đấu đá vắt qua hai khung giờ có mức giá khác nhau (ví dụ đá từ 16:30 đến 18:00, trong đó 16:30–17:30 tính giá ca chiều và 17:30–18:00 tính giá giờ vàng buổi tối), đồng thời đảm bảo sự thống nhất số liệu giữa Backend, Web và Mobile App.

#### 3.2.3. Quản lý danh mục dịch vụ tiện ích và tính phí tự động

Trong cơ sở dữ liệu, hệ thống thiết kế bảng danh mục dịch vụ liên kết nhiều – nhiều với bảng đơn đặt sân thông qua bảng chi tiết dịch vụ đơn hàng, giúp lưu trữ chính xác đơn giá tại thời điểm giao dịch kể cả khi chủ sân điều chỉnh bảng giá về sau.

* **Về phía Quản trị viên:** Cho phép thêm mới, cập nhật đơn giá, đơn vị tính, phân loại theo 4 nhóm dịch vụ (ăn uống, dụng cụ, y tế, sự kiện) và bật hoặc tắt trạng thái hiển thị của từng món khi hết hàng.
* **Về phía Khách hàng và Nhân viên trực sân:** Khi tạo đơn đặt sân trên ứng dụng Web hoặc di động, người dùng có thể lọc nhanh tiện ích theo từng nhóm và điều chỉnh số lượng cần thuê. Hệ thống tự động tính tổng tiền tiện ích, cộng gộp với tiền thuê sân (sau khi trừ chiết khấu khuyến mãi nếu có) để hiển thị chính xác tổng số tiền cần thanh toán trên cửa sổ ảnh QR của chủ sân một lần duy nhất, đồng thời tách bạch số liệu doanh thu tiền sân và doanh thu dịch vụ trên bảng điều khiển quản trị.

#### 3.2.4. Mô hình Sân Gộp / Sân Liên Kết 2 chiều và Chống Deadlock (`pitchLinkService.js`)

Trong thực tế kinh doanh sân cỏ nhân tạo, nhiều cụm sân thiết kế sân lớn (ví dụ Sân 7) bằng cách ghép 2–3 sân nhỏ liền kề (ví dụ Sân 5A, 5B). Để đảm bảo đặt sân lớn sẽ tự động khóa lịch các sân con và ngược lại mà không gây tắc nghẽn cơ sở dữ liệu, hệ thống áp dụng hai kỹ thuật đồng thời:

1. **Khóa bi quan theo thứ tự tăng dần chống Deadlock:** Hàm `getConflictPitchIds()` truy xuất toàn bộ tập mã sân liên quan (sân đang đặt, các sân con và các sân cha) rồi luôn sắp xếp tăng dần (`sort((a, b) => a - b)`). Trong `bookingController.js`, giao dịch thực hiện `SELECT ... FROM pitches WHERE id IN (?) ORDER BY id ASC FOR UPDATE` trước khi kiểm tra trùng giờ, đảm bảo mọi luồng đồng thời luôn xin khóa theo cùng một thứ tự xác định, triệt tiêu hoàn toàn nguy cơ Deadlock trong InnoDB.
2. **RAM Cache đồng bộ WebSocket tức thì:** `pitchLinkService.js` duy trì hai bảng ánh xạ nhẹ trên RAM (`cachedChildrenByParent` và `cachedParentsByChild`) được nạp lúc khởi động máy chủ và tự động làm mới khi Admin thay đổi cấu hình liên kết. Nhờ đó, `socket.js` có thể kiểm tra xung đột giữ chỗ và phát sóng `slot_locked`/`slot_unlocked` đồng loạt cho toàn bộ các sân liên kết trong thời gian tính bằng mili-giây mà không cần truy vấn CSDL ở mỗi thao tác bấm chọn khung giờ.

#### 3.2.5. Động cơ Hội viên 4 bậc tự động (`membershipService.js`) và Điểm uy tín ghép trận (`matchmakingController.js`)

* **Động cơ Hội viên 4 bậc theo chu kỳ chi tiêu:** Hệ thống đánh giá hạng hội viên (`standard`, `silver`, `gold`, `vip`) dựa trên tổng chi tiêu thực tế (tiền thuê sân cộng dịch vụ đi kèm) của các đơn hợp lệ trong chu kỳ hiệu lực (`duration_days`, mặc định 90 ngày). Khi khách hàng đạt ngưỡng `min_spend` của hạng cao hơn, `evaluateCustomerMembership()` lập tức thăng hạng, mở chu kỳ mới và phát sự kiện Socket.IO `customer_membership_updated`. Ngoài ra, tác vụ định kỳ chạy mỗi 6 giờ (`checkAllExpiredMemberships()`) sẽ tự động gia hạn chu kỳ nếu khách đạt chỉ tiêu giữ hạng (`retain_spend`), hoặc hạ đúng 1 bậc liền kề nếu chưa đạt.
* **Minh bạch hóa Sàn ghép trận bằng Tiền cọc và Điểm uy tín:** Trên bảng `match_posts` và `match_participants`, mỗi bài đăng tìm đối hoặc tuyển người cho phép chỉ định số lượng tuyển (`slots_needed`), số tiền cọc (`deposit_amount`) và theo dõi luồng xác nhận cọc (`pending` → `submitted` → `confirmed`). Sau trận đấu, chủ kèo xác nhận trạng thái hoàn thành (`completed`) hoặc bỏ kèo (`no_show`) để hàm `adjustCustomerReputation()` tự động cập nhật điểm uy tín (`reputation_score` giới hạn từ 0 đến 100) của người chơi, giúp cộng đồng nhận diện mức độ đáng tin cậy trước khi ghép trận.

### 3.3. Kết quả giao diện các phân hệ chính

#### 3.3.1. Phân hệ Khách hàng trên Web và Mobile App

* **Trang chủ & Đăng nhập thông minh:** Hiển thị tổng quan cụm sân, bảng giá tham khảo, khuyến mãi và khung đăng nhập nhanh tự động phân luồng theo vai trò, kèm tính năng khôi phục mật khẩu qua mã OTP 6 chữ số.
* **Ma trận đặt sân thời gian thực & Thanh toán QR:** Hiển thị lịch 14 ngày, lưới ô giờ 30 phút phân biệt rõ bằng màu sắc (Xanh: trống, Vàng: đang có người giữ, Đỏ: đã đặt) và cửa sổ thanh toán hiển thị ảnh mã QR của chủ sân kèm tổng tiền, nút sao chép số tài khoản và nội dung chuyển khoản theo số điện thoại khách hàng.
* **Vé điện tử mã QR (Digital Pass) & Quản lý lịch đặt:** Khách hàng xem chi tiết vé trận đấu kèm mã QR để check-in, hỗ trợ thao tác dời lịch, gia hạn thêm giờ đá hoặc hủy đơn. Trên Mobile App, vé điện tử được lưu cache cục bộ để vẫn mở được mã QR khi mất kết nối Internet tại sân.
* **Cộng đồng Tìm đối thủ giao hữu:** Cho phép đăng tin tìm đối trực tiếp từ đơn đặt sân, lọc kèo theo trình độ, hình thức chia tiền và xem vị trí sân trên bản đồ.

> *\[Hình 3.5: Giao diện Trang chủ và Trang Đăng nhập hợp nhất / Quên mật khẩu OTP\]*\
> *\[Hình 3.6: Giao diện Ma trận chọn khung giờ đặt sân và Cửa sổ thanh toán QR trên Web\]*\
> *\[Hình 3.7: Giao diện Đặt sân, Vé điện tử mã QR (Digital Pass) và chế độ Offline trên Mobile App\]*\
> *\[Hình 3.8: Giao diện Cộng đồng Tìm đối thủ giao hữu và Bản đồ khu vực\]*

#### 3.3.2. Phân hệ Nhân viên và Quản trị viên (Staff & Admin Dashboard)

* **Bàn Lễ Tân (Staff Dashboard):** Theo dõi trạng thái toàn bộ các sân theo thời gian thực, hỗ trợ đặt sân nhanh cho khách vãng lai tại quầy, quét mã QR qua camera (để check-in và bấm nút gia hạn giờ đá `+30p`, `+60p`, `+90p`, `+120p`) cho trận đang diễn ra.
* **Bảng điều khiển Quản trị (Admin Dashboard):** Quản lý danh sách sân bóng và hình ảnh, cấu hình quy tắc giá theo ca, quản lý 4 nhóm dịch vụ tiện ích (`rental`, `fnb`, `medical`, `event`), tạo mã khuyến mãi, phân ca trực nhân viên và theo dõi biểu đồ doanh thu, tỷ lệ lấp đầy sân.

> *\[Hình 3.9: Giao diện Bàn Lễ Tân và Chức năng Quét mã QR Check-in qua Camera\]*\
> *\[Hình 3.10: Giao diện Quản trị Admin Dashboard, Quản lý dịch vụ và Báo cáo doanh thu\]*

### 3.4. Kiểm thử hệ thống

#### 3.4.1. Kịch bản kiểm thử chức năng và đồng thời

Nhóm thực hiện đã xây dựng bộ kịch bản kiểm thử tự động bằng Node.js trong thư mục `scripts/` kết hợp kiểm thử đầu cuối (End-to-End) trên trình duyệt thực tế nhằm đánh giá độ ổn định, tính chính xác của thuật toán tính giá và khả năng chịu tải đồng thời của hệ thống.

#### 3.4.2. Đánh giá kết quả kiểm thử

*Bảng 3.2: Kết quả kiểm thử các kịch bản nghiệp vụ và đồng thời*

| Mã kiểm thử | Kịch bản kiểm thử | File thực thi | Kết quả |
| :--- | :--- | :--- | :--- |
| **TC-01** | Kiểm thử 5 quy tắc nghiệp vụ đặt sân & tính tiền đa ca | `scripts/test_booking_rules.js` | Đạt (Tính tiền chính xác, chặn đặt giờ quá khứ và ngoài giờ mở cửa) |
| **TC-02** | Kiểm thử xung đột đồng thời (30 request đặt cùng 1 slot) | `scripts/test_concurrency_race_condition.js` | Đạt (Chỉ 1 đơn thành công `HTTP 201`, 29 đơn trùng bị từ chối `HTTP 409`) |
| **TC-03** | Kiểm thử đồng bộ WebSocket giữ chỗ, nhả chỗ & trạng thái sân | `scripts/test_socket_realtime.js` | Đạt (Cập nhật trạng thái ô giờ tức thì giữa các thiết bị) |
| **TC-04** | Kiểm thử luồng chéo đa nền tảng (Mobile đặt → Web duyệt & QR) | `scripts/test_cross_platform_flow.js` | Đạt (Dữ liệu đồng bộ xuyên suốt 2 nền tảng) |
| **TC-05** | Kiểm thử chịu tải API kiểm tra lịch trống (Stress Test 100 CCU) | `scripts/test_stress_check_availability.js` | Đạt (Phản hồi ổn định nhờ đánh chỉ mục kép) |
| **TC-06** | Kiểm thử toàn diện giao diện người dùng Web trên Chrome thật (CDP E2E) | `scripts/test_real_web_ui_e2e.js` | Đạt (Hoàn thành đầy đủ các luồng khách hàng, nhân viên, quản trị viên; không lỗi runtime) |
| **TC-07** | Kiểm thử giữ đủ số slot liên tiếp theo thời lượng (60/90/120 phút) | `scripts/test_phase7_duration_hold.js` | Đạt (Khóa đúng số ô 30 phút tương ứng trên toàn bộ thiết bị) |
| **TC-08** | Kiểm thử nhả slot dư khi giảm thời lượng & thao tác Bàn Lễ Tân | `scripts/test_phase8_fixes.js` | Đạt (Tự động phát `slot_unlocked` trả lại các ô dư phía sau tức thì) |
| **TC-09** | Kiểm thử bấm chọn slot nhanh liên tục chống kẹt ô giữ chỗ | `scripts/test_rapid_slot_selection.js` | Đạt (Tự động giải phóng ô cũ trước khi giữ ô mới, không bị kẹt ô vàng) |
| **TC-10** | Kiểm thử Đăng nhập hợp nhất đa vai trò (Universal Login) | `scripts/test_phase10_universal_login.js` | Đạt (Tự động nhận diện chính xác `customer`, `staff`, `admin` và cấp JWT) |
| **TC-11** | Bộ kiểm thử xác minh tự động toàn diện (E2E, Dịch vụ & Concurrency) | `scripts/test_automated_verification_suite.js` | Đạt (Vượt qua toàn bộ ca kiểm thử xác thực, đặt sân, tiện ích và đồng bộ) |

### Tóm tắt chương 3

Chương 3 đã trình bày chi tiết quá trình triển khai xây dựng hệ thống trên cả ba thành phần Backend (Node.js/Socket.IO/MySQL), Web Frontend (ReactJS) và Mobile App (Flutter). Các giải pháp kỹ thuật trọng tâm như khóa giữ chỗ thời gian thực, khóa giao dịch chống xung đột đồng thời, mô hình Sân Gộp / Sân Liên Kết 2 chiều chống Deadlock, thuật toán tính giá đa ca 30 phút, động cơ Hội viên 4 bậc, thanh toán qua ảnh QR chủ sân, vé điện tử QR ngoại tuyến và sàn ghép trận tích hợp điểm uy tín đều đã được cài đặt hoàn chỉnh và kiểm chứng thông qua 11 kịch bản kiểm thử tự động.

---

## CHƯƠNG 4: KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

### 4.1. Kết quả đạt được

Qua quá trình nghiên cứu, phân tích thiết kế và triển khai xây dựng, đề tài đã hoàn thành toàn bộ các mục tiêu đề ra ban đầu:

* Xây dựng thành công hệ thống quản lý và đặt sân bóng đá trực tuyến đa nền tảng hoạt động ổn định, đồng bộ dữ liệu thời gian thực giữa ứng dụng Web và ứng dụng di động.
* Giải quyết triệt để bài toán đặt trùng lịch giờ cao điểm và bài toán **Sân Gộp / Sân Liên Kết 2 chiều** bằng cơ chế tạm giữ chỗ trên WebSocket (kèm RAM cache) kết hợp khóa giao dịch cơ sở dữ liệu `ORDER BY id ASC FOR UPDATE` của MySQL chống Deadlock.
* Số hóa hoàn chỉnh quy trình vận hành cụm sân bao gồm tính tiền linh hoạt theo ca, động cơ **Hội viên 4 bậc tự động** theo chu kỳ chi tiêu, thanh toán chuyển khoản qua ảnh QR của chủ sân kèm đối soát theo số điện thoại khách hàng, phát hành và quét mã QR check-in vé điện tử (hỗ trợ xem offline trên điện thoại), gia hạn trận đấu một chạm, phát sóng thông báo sự kiện đa nền tảng và **Sàn ghép trận giao hữu minh bạch** tích hợp bản đồ, tiền cọc và điểm uy tín.

### 4.2. Hạn chế còn tồn tại

* Quy trình thanh toán QR hiện dừng ở bước hiển thị ảnh mã QR của chủ sân kèm hướng dẫn khách hàng ghi số điện thoại vào nội dung chuyển khoản và xác nhận giao dịch thủ công trên hệ thống, chưa tích hợp Webhook nhận biến động số dư tự động từ ngân hàng thương mại.
* Hệ thống hiện thiết kế tối ưu cho mô hình một cụm sân (nhiều sân con và sân gộp), chưa hỗ trợ kiến trúc đa chủ sở hữu độc lập (Multi-tenant SaaS) cho nhiều đơn vị kinh doanh sân khác nhau trên cùng một hệ thống.
* Tính năng xác thực OTP khôi phục mật khẩu đang sử dụng cơ chế mô phỏng phục vụ kiểm thử và trình diễn đồ án, chưa kết nối tổng đài SMS Brandname thực tế.

### 4.3. Hướng phát triển trong tương lai

* **Tích hợp cổng thanh toán tự động (Payment Webhook):** Kết nối API/Webhook từ các dịch vụ trung gian ngân hàng (như Sepay, Casso) hoặc ví điện tử (MoMo, VNPay) để tự động xác nhận trạng thái đã thanh toán ngay khi khách hàng chuyển khoản thành công.
* **Mở rộng kiến trúc Multi-tenant SaaS:** Nâng cấp cấu trúc cơ sở dữ liệu và phân quyền để cho phép nhiều chủ cụm sân đăng ký tài khoản quản trị độc lập, tự cấu hình danh sách sân, bảng giá và theo dõi doanh thu riêng biệt trên cùng một nền tảng.
* **Tích hợp thông báo đẩy (Push Notification) và Gợi ý ghép kèo thông minh:** Tích hợp Firebase Cloud Messaging (FCM) để gửi thông báo nhắc lịch thi đấu tự động trước giờ bóng lăn, đồng thời khai thác dữ liệu điểm uy tín (`reputation_score`) và lịch sử đặt sân để đề xuất đối thủ có trình độ và khung giờ phù hợp nhất.

### Tóm tắt chương 4

Chương 4 đã tổng kết các kết quả nổi bật mà đề tài đạt được, thẳng thắn nhìn nhận những hạn chế kỹ thuật còn tồn tại trong phạm vi đồ án và đề xuất lộ trình nâng cấp hệ thống theo hướng tự động hóa thanh toán và mở rộng đa cụm sân trong tương lai.

---

## KẾT LUẬN

Đề tài đã giải quyết hiệu quả bài toán thực tiễn trong công tác quản lý, vận hành sân bóng đá mini cũng như nâng cao trải nghiệm đặt sân và kết nối cộng đồng cho người chơi thể thao. Việc kết hợp hài hòa giữa kiến trúc RESTful API, giao tiếp thời gian thực Socket.IO, cơ sở dữ liệu quan hệ MySQL có khóa chống xung đột đồng thời cùng giao diện đồng nhất trên cả Web (ReactJS) và Mobile (Flutter) đã tạo nên một sản phẩm phần mềm có tính ứng dụng cao, sẵn sàng triển khai vào thực tế.

---

## TÀI LIỆU THAM KHẢO

1. Banks, A. & Porcello, E. (2020). *Learning React: Modern Patterns for Developing React Apps* (2nd ed.). O'Reilly Media.
2. Cantelon, M., Harter, M., Holowaychuk, T. J., & Rajlich, N. (2017). *Node.js in Action* (2nd ed.). Manning Publications.
3. Schwartz, B., Zaitsev, P., & Tkachenko, V. (2012). *High Performance MySQL: Optimization, Backups, and Replication* (3rd ed.). O'Reilly Media.
4. Windmill, E. (2020). *Flutter in Action*. Manning Publications.
5. https://nodejs.org/en/docs (Tài liệu chính thức của Node.js).
6. https://socket.io/docs/v4 (Tài liệu hướng dẫn tích hợp Socket.IO Real-time Engine).
7. https://react.dev (Tài liệu chính thức của thư viện ReactJS).
8. https://docs.flutter.dev (Tài liệu phát triển ứng dụng đa nền tảng Flutter).
9. https://dev.mysql.com/doc (Tài liệu tham khảo hệ quản trị cơ sở dữ liệu MySQL).