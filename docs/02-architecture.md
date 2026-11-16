# 02. TÀI LIỆU KIẾN TRÚC HỆ THỐNG & SƠ ĐỒ DỮ LIỆU CHUẨN HÓA
> **Dự án:** Hệ Thống Quản Lý & Đặt Sân Bóng Đá Đa Nền Tảng (Football Field Booking System)  
> **Phiên bản tài liệu:** 1.0.0 | **Ngày ban hành:** 16/11/2026  
> **Chủ trì kỹ thuật:** System Architect  

---

## I. KIẾN TRÚC TỔNG THỂ HỆ THỐNG (SYSTEM ARCHITECTURE)

Hệ thống được thiết kế theo mô hình **Client-Server 3 tầng tập trung (3-Tier Centralized Architecture)**, phân tách rành mạch giữa Tầng hiển thị (Presentation Layer), Tầng xử lý nghiệp vụ & thời gian thực (Application & Real-time Layer) và Tầng lưu trữ dữ liệu (Data Persistence Layer).

```mermaid
flowchart TB
    subgraph Client_Tier["TẦNG KHÁCH HÀNG & GIAO DIỆN (PRESENTATION TIER)"]
        direction TB
        Mobile["Mobile App (Flutter / Dart)\n- Chế độ Khách vãng lai & Đặt sân\n- Vé điện tử Boarding Pass & QR\n- Sàn Ghép Trận & Deep Link Zalo/Phone\n- Admin Mobile Dashboard & Quản lý đơn"]
        WebAdmin["Web Admin Dashboard (React 18 / Vite)\n- Giám sát Doanh thu 5 chế độ\n- CRUD Sân bóng & Album ảnh Base64\n- Biểu giá 4 ca & Xếp ca nhân viên"]
        WebStaff["Web Staff Dashboard (React 18 / Vite)\n- Timeline ma trận sân 30 phút\n- Đặt sân tại quầy (Desk Booking)\n- Quét QR Code qua Webcam Camera\n- Quầy POS xuất dịch vụ tiện ích"]
        WebUser["Web Client Booking & Matchmaking\n- Đặt sân trực tuyến\n- Sàn ghép kèo bóng đá phủi"]
    end

    subgraph Gateway_Service["TẦNG ỨNG DỤNG & THỜI GIAN THỰC (APPLICATION & REAL-TIME TIER)"]
        direction TB
        HTTP_API["Express.js RESTful API Core\n- Auth & Universal Login Router\n- Booking Engine & 5 Business Rules\n- Pitches & Dynamic Pricing Rules\n- Services & Matchmaking Engine"]
        Socket_Hub["Socket.io Real-time Event Hub\n- Channel per date: pitch_channel_{date}\n- Hold Slot TTL Engine (5 mins)\n- Broadcast: Locked, Created, Extended, Checked-in"]
        Lock_Engine["Concurrency & Pessimistic Lock Engine\n- InnoDB Transaction with Gap Lock\n- 'SELECT ... FOR UPDATE' anti-double-booking"]
    end

    subgraph Data_Tier["TẦNG DỮ LIỆU (PERSISTENCE DATA TIER)"]
        MySQL[("MySQL 8.0 / MariaDB InnoDB\n- Connection Pooling (mysql2/promise)\n- Composite Indexes\n- 10 Tables: users, customers, pitches, bookings...")]
    end

    Mobile -->|HTTPS / REST API (Dio)| HTTP_API
    Mobile <-->|WebSocket WSS (socket_io_client)| Socket_Hub
    WebAdmin -->|HTTPS / REST API (Axios)| HTTP_API
    WebAdmin <-->|WebSocket WSS| Socket_Hub
    WebStaff -->|HTTPS / REST API (Axios)| HTTP_API
    WebStaff <-->|WebSocket WSS| Socket_Hub
    WebUser -->|HTTPS / REST API (Axios)| HTTP_API
    WebUser <-->|WebSocket WSS| Socket_Hub

    HTTP_API --> Lock_Engine
    Lock_Engine --> MySQL
    Socket_Hub -.->|Query Slot Snapshot| MySQL
```

---

## II. SƠ ĐỒ TUẦN TỰ NGHIỆP VỤ CỐT LÕI (CORE SEQUENCE DIAGRAMS)

### 1. Luồng Giữ Chỗ & Đặt Sân Trực Tuyến Chống Trùng Giờ (Pessimistic Locking Flow)

Sơ đồ mô tả cơ chế khóa bi quan (`SELECT ... FOR UPDATE`) chống đặt trùng giờ khi 2 khách hàng cùng chọn một khung giờ tại cùng 1 tích tắc.

```mermaid
sequenceDiagram
    autonumber
    actor CustomerA as Khách hàng A (App)
    actor CustomerB as Khách hàng B (Web)
    participant Server as Backend Node.js
    participant Socket as Socket.io Hub
    participant DB as MySQL (InnoDB)

    CustomerA->>Socket: emit('hold_slot', {pitch_id: 1, date, start: '17:30', end: '18:30'})
    Socket-->>CustomerB: broadcast('slot_locked', {pitch_id: 1, slots: ['17:30', '18:00'], color: 'YELLOW'})
    Note over CustomerB: Ô giờ trên màn hình Khách B tự động đổi sang màu Vàng (Đang giữ chỗ)

    par Cả hai cùng gửi lệnh đặt sân cùng 1 mili-giây
        CustomerA->>Server: POST /api/bookings/online
        CustomerB->>Server: POST /api/bookings/online
    end

    activate Server
    Server->>DB: START TRANSACTION
    Server->>DB: SELECT id FROM bookings WHERE pitch_id = 1 AND date = '...' FOR UPDATE
    Note over DB: InnoDB cấp Exclusive Row/Gap Lock cho Transaction A.<br/>Transaction B rơi vào hàng đợi chờ mở khóa.
    
    Server->>DB: INSERT INTO bookings (...) VALUES (...) [Tạo đơn A thành công]
    Server->>DB: COMMIT TRANSACTION
    Server-->>CustomerA: HTTP 201 Created (Vé #ID, Mã QR BOOKING_A)
    Server->>Socket: broadcast('booking_created', {pitch_id: 1, slots, color: 'RED'})
    Socket-->>CustomerB: Ô giờ chuyển sang màu Đỏ (Đã có người đặt)

    Note over DB: Transaction B bắt đầu thực thi sau khi A commit
    Server->>DB: START TRANSACTION
    Server->>DB: SELECT id FROM bookings WHERE pitch_id = 1 AND date = '...' FOR UPDATE
    Note over Server: Phát hiện khung giờ 17:30 - 18:30 đã bị chiếm (BR-BOOKING-04)
    Server->>DB: ROLLBACK TRANSACTION
    Server-->>CustomerB: HTTP 409 Conflict ("[BR-BOOKING-04] Khung giờ này vừa có người đặt trước!")
    deactivate Server
```

---

### 2. Luồng Check-in Đón Khách Bằng Webcam QR Scanner Tại Quầy

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Khách hàng (Đến sân)
    actor Staff as Nhân viên Lễ tân (Web)
    participant WebStaff as Web Staff (Trình duyệt)
    participant Server as Backend API
    participant Socket as Socket.io Hub

    Customer->>Staff: Mở điện thoại xuất trình Mã QR trên Vé điện tử (#ID)
    Staff->>WebStaff: Bấm nút "📷 Quét QR Check-in" mở Webcam máy tính
    WebStaff->>WebStaff: html5-qrcode decode chuỗi "BOOKING_88"
    WebStaff->>Server: PATCH /api/bookings/88/checkin
    Server->>Server: Cập nhật status = 'checked_in'
    Server->>Socket: broadcast('check_in_success', {booking_id: 88, status: 'checked_in'})
    Server-->>WebStaff: HTTP 200 (Check-in thành công)
    
    par Đồng bộ tức thì đa nền tảng
        WebStaff->>WebStaff: Ma trận sân đổi màu slot sang Xanh Dương (Đang đá)
        Socket-->>Customer: Socket event hoặc App Resumed
        Note over Customer: Vé trên Mobile App tự động chuyển sang nhãn "Đang đá" (Cyan)
    end
```

---

## III. LƯỢC ĐỒ CƠ SỞ DỮ LIỆU CHUẨN HÓA (DATABASE ERD & SCHEMA)

Hệ thống sử dụng cơ sở dữ liệu quan hệ MySQL InnoDB với 10 bảng dữ liệu chuẩn hóa:

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : "creates_desk_booking"
    CUSTOMERS ||--o{ BOOKINGS : "places_online"
    CUSTOMERS ||--o{ MATCH_POSTS : "authors"
    CUSTOMERS ||--o{ PITCH_REVIEWS : "writes"
    PITCHES ||--o{ BOOKINGS : "hosts"
    PITCHES ||--o{ PITCH_IMAGES : "has_gallery"
    PITCHES ||--o{ PITCH_REVIEWS : "receives"
    PITCHES ||--o{ MATCH_POSTS : "located_at"
    BOOKINGS ||--o{ BOOKING_SERVICES : "includes"
    BOOKINGS ||--o| MATCH_POSTS : "linked_to"
    SERVICES ||--o{ BOOKING_SERVICES : "is_ordered_as"

    USERS {
        int id PK
        varchar username UK
        varchar password "bcrypt hash"
        varchar full_name
        enum role "admin, staff"
        varchar shift_assigned "morning, afternoon, evening, night"
        tinyint is_active
        timestamp created_at
    }

    CUSTOMERS {
        int id PK
        varchar phone UK
        varchar password "bcrypt hash"
        varchar full_name
        varchar email
        longtext avatar_url "Base64 or URL"
        tinyint is_active
        timestamp created_at
    }

    PITCHES {
        int id PK
        varchar name
        enum type "5, 7"
        decimal price_default
        longtext avatar_url "Base64 data URI"
        enum status "active, maintenance"
        text description
        decimal average_rating
        int total_reviews
        timestamp created_at
    }

    PITCH_IMAGES {
        int id PK
        int pitch_id FK
        longtext image_url "Base64 data URI"
        timestamp created_at
    }

    PITCH_REVIEWS {
        int id PK
        int pitch_id FK
        int customer_id FK
        varchar customer_name
        varchar customer_phone
        int rating "1 to 5"
        text comment
        timestamp created_at
    }

    TIME_SLOT_RULES {
        int id PK
        varchar name "Ca 1 -> Ca 4"
        time start_time
        time end_time
        decimal price_multiplier
        decimal weekend_multiplier
    }

    BOOKINGS {
        int id PK
        int customer_id FK "nullable for desk booking"
        int pitch_id FK
        date booking_date
        time start_time
        time end_time
        varchar customer_name
        varchar customer_phone
        decimal total_price
        enum status "pending, confirmed, checked_in, completed, cancelled"
        enum payment_status "unpaid, deposited, paid"
        int created_by_user_id FK "nullable staff id"
        text note
        timestamp created_at
    }

    SERVICES {
        int id PK
        varchar name
        decimal price
        varchar unit "chai, lon, bo, tran, gio"
        varchar category "rental, fnb, medical, event"
        tinyint is_active
        timestamp created_at
    }

    BOOKING_SERVICES {
        int id PK
        int booking_id FK
        int service_id FK
        int quantity
        decimal unit_price
        timestamp created_at
    }

    MATCH_POSTS {
        int id PK
        int customer_id FK
        int booking_id FK "nullable"
        int pitch_id FK "nullable"
        enum post_type "team_vs_team, need_players"
        varchar title
        date match_date
        time start_time
        time end_time
        varchar pitch_name
        varchar pitch_address
        varchar price_share_type "50_50, 100_percent, 60_40, free"
        varchar skill_level "fun, medium, good, pro"
        varchar positions_needed
        varchar contact_name
        varchar contact_phone
        varchar zalo_link
        varchar facebook_link
        text description
        enum status "open, matched, expired, closed"
        timestamp created_at
    }
```

### Chỉ mục Cơ sở dữ liệu Tối ưu hóa (Database Indexes):
- `idx_booking_date_status` trên bảng `bookings(booking_date, status)`: Tối ưu truy vấn ma trận lịch và dashboard doanh thu.
- `idx_pitch_date_status` trên bảng `bookings(pitch_id, booking_date, status)`: Tối ưu kiểm tra trùng lịch `BR-BOOKING-04` và khóa `FOR UPDATE`.
- `idx_match_date` và `idx_status` trên bảng `match_posts`: Tối ưu bảng tin ghép trận và tiến trình tự động hết hạn (`status = 'expired'`).

---

## IV. MA TRẬN GIAO THỨC REAL-TIME & WEBSOCKET

- **Giao thức:** WebSocket chuẩn Engine.io / Socket.io v4.
- **Kênh lắng nghe (Rooms):** Chia theo định dạng `pitch_channel_{YYYY-MM-DD}` để tối ưu băng thông (chỉ nhận sự kiện của ngày đang xem).

| Tên Event | Hướng phát tín hiệu | Payload chính | Hành vi giao diện tương ứng |
| :--- | :--- | :--- | :--- |
| `subscribe_date` | Client $\rightarrow$ Server | `{ date: "YYYY-MM-DD" }` | Client gia nhập room của ngày được chọn. |
| `leave_date` | Client $\rightarrow$ Server | `{ date: "YYYY-MM-DD" }` | Rời room ngày cũ khi chuyển sang ngày khác. |
| `hold_slot` | Client $\rightarrow$ Server | `{ pitch_id, date, start_time, duration }` | Tạm giữ slot trong 5 phút khi bắt đầu điền form. |
| `release_slot` | Client $\rightarrow$ Server | `{ pitch_id, date, start_time }` | Nhả giữ chỗ khi thoát form hoặc bấm hủy. |
| `slot_locked` | Server $\rightarrow$ Room | `{ pitch_id, slots: [...], hold_until }` | Chuyển màu slot sang **Màu Vàng** (Có người giữ chỗ). |
| `slot_unlocked` | Server $\rightarrow$ Room | `{ pitch_id, slots: [...] }` | Chuyển màu slot về lại **Màu Xanh** (Slot trống). |
| `booking_created` | Server $\rightarrow$ Room | `{ pitch_id, date, start_time, end_time, booking_id }` | Chuyển màu slot sang **Màu Đỏ** (Đã đặt thành công). |
| `booking_cancelled`| Server $\rightarrow$ Room | `{ pitch_id, date, start_time, end_time }` | Chuyển màu slot về lại **Màu Xanh** (Hủy đặt). |
| `check_in_success` | Server $\rightarrow$ Room | `{ booking_id, status: "checked_in" }` | Chuyển màu slot sang **Màu Xanh Dương** (Đang đá). |
| `pitch_status_changed` | Server $\rightarrow$ Global | `{ pitch_id, status: "maintenance" / "active" }` | Khóa toàn bộ lịch sân nếu sân chuyển sang bảo trì. |

---

## V. CHUẨN HÓA MÔI TRƯỜNG & ĐIỀU HƯỚNG MẠNG ĐA THIẾT BỊ

Để hệ thống hoạt động trơn tru trên mọi thiết bị mà không cần sửa code:

```
[Máy tính phát triển / Server Backend] (IP: 192.168.x.x - Port 5000)
    ▲                               ▲
    │                               │
[Trình duyệt Web / Localhost]       [Thiết bị Android]
- API: http://localhost:5000/api    - Máy ảo Emulator: http://10.0.2.2:5000/api
                                    - Điện thoại thật Wi-Fi: http://192.168.x.x:5000/api
```

- **Web Frontend:** Đọc cấu hình từ `frontend/.env` qua tiền tố `VITE_API_BASE_URL` và `VITE_SOCKET_URL`.
- **Mobile Flutter:** Đọc cấu hình từ `mobile_app/assets/env/.env` qua package `flutter_dotenv`, kết hợp cơ chế tự động chuyển đổi thông minh trong [`mobile_app/lib/core/constants.dart`](file:///d:/vsXanh/football-field-booking/mobile_app/lib/core/constants.dart).
