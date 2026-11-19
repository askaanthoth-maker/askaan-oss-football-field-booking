# CHIẾN LƯỢC BẢO VỆ TOÀN VẸN HỆ THỐNG (ZERO-RISK MIGRATION STRATEGY)
## GIẢI TỎA NỖI LO GÃY HỆ THỐNG KHI THAY ĐỔI GIAO DIỆN

> **Mục tiêu tối thượng**: Đổi mới 100% diện mạo nhưng giữ nguyên 100% độ ổn định, logic nghiệp vụ, tính năng thanh toán, Socket realtime và bộ test tự động.

---

## 🛡️ 4 LỚP BẢO VỆ TUYỆT ĐỐI (THE 4 SAFETY SHIELDS)

### Lớp 1: Phao Cứu Sinh Git (Git Safe Branching & Snapshot)
- Trước khi đụng đến 1 dòng code frontend nào, chúng ta sẽ tạo một nhánh Git riêng biệt:
  ```bash
  git checkout -b feature/ui-editorial-revamp
  ```
- **Ý nghĩa**: Toàn bộ mã nguồn cũ đang chạy ổn định được lưu giữ 100% trên nhánh `main`. 
- Bất cứ lúc nào bạn cảm thấy không an tâm hoặc muốn quay lại nguyên bản cũ, chỉ mất đúng **1 giây** với lệnh `git checkout main`. Không bao giờ có nguy cơ mất code hay hỏng dự án.

---

### Lớp 2: Nguyên Tắc "Đổi Vỏ - Giữ Ruột" (Skinning Only, Keep State & Logic)
Giao diện (UI) và Nghiệp vụ (Logic) được phân tách rõ ràng:

1. **Những thứ TUYỆT ĐỐI KHÔNG ĐƯỢC THAY ĐỔI**:
   - Toàn bộ State hooks (`useState`, `useEffect`, `useContext`, `useRef`).
   - Toàn bộ hàm xử lý sự kiện: `handleBooking()`, `handlePayment()`, `handleExtend()`, `fetchData()`, `onSelectSlot()`.
   - Toàn bộ lời gọi API qua `axiosClient` (`GET /pitches`, `POST /bookings`, `POST /auth/login`).
   - Toàn bộ kết nối Socket.io (`SocketContext`, lắng nghe `slot_locked`, `booking_created`).
   - Giữ nguyên các định danh dữ liệu: `id`, `name`, `data-testid`, các class logic mà test script dựa vào.

2. **Những thứ ĐƯỢC PHÉP THAY ĐỔI**:
   - Thẻ bọc HTML/JSX (div layout, header, footer).
   - Màu sắc CSS, font chữ, độ dày nét viền, khoảng cách padding/margin.
   - Thêm các hiệu ứng trực quan làm đẹp (visual enhancements) mà không chặn luồng bấm click của người dùng.

---

### Lớp 3: Lưới An Toàn Bằng Kiểm Thử Tự Động (Automated Safety Net)
Dự án của bạn đã có một vũ khí cực kỳ mạnh mẽ mà nhiều dự án khác không có: **Hệ thống kiểm thử tự động toàn diện trong thư mục `scripts/`**:

- `scripts/test_automated_verification_suite.js` (Kiểm tra logic đặt sân, giữ chỗ 5 phút, phân quyền)
- `scripts/test_real_web_ui_e2e.js` (Kiểm thử thực tế giao diện Web qua trình duyệt tự động)
- `scripts/test_concurrency_race_condition.js` (Kiểm thử tranh chấp đặt cùng 1 slot)
- `scripts/test_socket_realtime.js` (Kiểm thử cập nhật realtime qua websocket)

**Quy trình chuẩn**:
> Cứ sau khi sửa xong 1 component hoặc 1 trang:  
> 👉 **Chạy ngay bộ test tự động**.  
> Nếu tất cả các test ra kết quả **PASS 100% màu xanh lá** thì mới coi là đạt và tiếp tục sang bước tiếp theo. Nếu có bất kỳ test nào fail, lập tức dừng lại và chỉnh sửa ngay tại chỗ.

---

### Lớp 4: Triển Khai Cuốn Chiếu Từng Trang (Incremental Page-by-Page)
- **Không bao giờ làm kiểu "Big Bang"** (đập phá cùng lúc 7-8 file trang).
- **Thứ tự thực hiện an toàn nhất**:
  1. **Bước 1 (Zero Risk)**: Nạp font `Newsreader`, `Chivo Mono` và các biến CSS màu sắc vào `index.html` & `index.css`. Bước này hoàn toàn không thay đổi logic nào của các file `.jsx`.
  2. **Bước 2 (Thấp rủi ro)**: Nâng cấp `HomePage.jsx` (Trang chủ chủ yếu chỉ hiển thị danh sách và dẫn link sang trang đặt sân, ít logic phức tạp). Bạn mở trình duyệt kiểm tra thấy đẹp, mượt, bấm nút chạy tốt.
  3. **Bước 3 (Trọng tâm)**: Nâng cấp `CustomerBookingPage.jsx` (Trang đặt sân). Giữ nguyên toàn bộ logic giữ slot 5 phút, gọi API cọc. Chạy lại test E2E kiểm chứng.
  4. **Bước 4**: Nâng cấp `CustomerHistoryPage.jsx` (Vé vào sân điện tử).
  5. **Bước 5**: Nâng cấp `StaffDashboard.jsx` & `AdminDashboard.jsx`.

---

## 🤝 CAM KẾT VỚI BẠN:
1. Bạn có toàn quyền kiểm soát: Ở mỗi bước làm xong, tôi sẽ báo cáo chi tiết và để bạn tự tay bấm thử trên trình duyệt.
2. Nếu bạn chưa gật đầu ưng ý ở bước nào, chúng ta sẽ không chuyển sang bước tiếp theo.
3. Nhánh `main` của bạn luôn luôn được bảo toàn nguyên vẹn 100%.
