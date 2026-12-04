# PROJECT PROGRESS — Báo Cáo Tiến Độ Thực Tế

> **Ngày cập nhật:** 2026-12-04 | **Phiên bản KB:** 1.40  
> **Cơ sở tính toán:** Đếm trực tiếp từ bảng 128 đầu việc hợp nhất trong `project-knowledge/PROJECT_BACKLOG.md`.

---

## 1. Tổng Quan Số Liệu (Backlog Counts)

| Status | Count | Ghi chú |
| :--- | :---: | :--- |
| `COMPLETED` | **100** | 100/100 `CONFIRMED` (Phase 1–21B, UI 3.0 Web/Mobile, `TASK-074` Demo Script & 15/41 Pre-Release Backend/Web/QA Fixes đã kiểm chứng PASS) |
| `NEEDS_VERIFICATION` | **26** | `TASK-092`, `TASK-094`, `TASK-095`, `TASK-096`, `TASK-098`, `TASK-099`, `TASK-101`, `TASK-103`, `TASK-104`, `TASK-106`, `TASK-107`, `TASK-108`, `TASK-109`, `TASK-111`, `TASK-112`, `TASK-113`, `TASK-115`, `TASK-116`, `TASK-117`, `TASK-118`, `TASK-119`, `TASK-121`, `TASK-123`, `TASK-125`, `TASK-126`, `TASK-128` (các hạng mục có phần Mobile chờ test trên máy thật) |
| `PLANNED` | **2** | `TASK-072`, `TASK-073` (Phase 22 / Sprint 5 — Docker Compose & Android Release APK, tạm hoãn chờ chốt kiểm thử) |
| `PARTIAL` | **0** | — |
| `NOT_STARTED` | **0** | — |
| `IN_PROGRESS` | **0** | — |
| `BLOCKED` | **0** | — |
| `UNKNOWN` | **0** | — |
| `CANCELLED` | **0** | — |
| **Tổng cộng** | **128** | **Khớp 100% bảng `PROJECT_BACKLOG.md`** |

### Công thức tỷ lệ hoàn thành
- **Theo trạng thái `COMPLETED` trên tổng Backlog hợp nhất:** `100 / 128 = 78.1%` (`CONFIRMED`).
- **Riêng đợt Pre-Release Fixes & Mở Rộng (`TASK-088`..`TASK-128`, 41 tasks):** `15 / 41` đã `COMPLETED`, `26 / 41` có thành phần Mobile App đã hoàn tất code và đang ở trạng thái `NEEDS_VERIFICATION` chờ test trên thiết bị thật.
- **Riêng theo `docs/TASKS.md` (Phase 1 – Phase 22, 74 tasks):** `71 / 74 = 95.9%` hoàn tất; 3 task Phase 22 đang ở trạng thái `PLANNED` (tạm hoãn theo yêu cầu chủ dự án).

---

## 2. Hạng Mục Đã Hoàn Thành (Completed — Có Bằng Chứng)

- **Core Backend, MySQL & Real-time Engine (`TASK-001`..`TASK-009`):** Đã xác minh trực tiếp 6 nhóm API routes (`auth`, `pitches`, `bookings`, `services`, `matchmaking`, `payment-settings`), `backend/socket.js` (Hold-Slot TTL 5p), `backend/config/db.js`.
- **Web Client React/Vite & UI 3.0 Swiss Athletic (`TASK-010`..`TASK-013`, `TASK-075`..`TASK-081`):** Đã xác minh toàn bộ trang & component trong `frontend/src/`, `vite build` đạt 0 lỗi (3.48s), roadmap ghi nhận 42/42 Automated Verification Suite & 22/22 Chrome E2E PASS (`ui-redesign-map/04-IMPLEMENTATION-ROADMAP.md:84-86`).
- **Mobile App Flutter & UI 3.0 Swiss (`TASK-014`..`TASK-017`, `TASK-082`..`TASK-087`):** Đã xác minh màn hình, provider, model và 5 Swiss Widgets trong `mobile_app/lib/`; git commits `b5c2e6f`..`a57dec0` đã hợp nhất vào `main`.
- **Tính năng mở rộng Phase 6 – Phase 21B (`TASK-022`..`TASK-057`, `TASK-059`..`TASK-071`):** Gồm sửa lỗi hold-slot, `.env`, Universal Login, Gia hạn trận đấu, Quên mật khẩu OTP, Quản lý dịch vụ 4 nhóm & chọn dịch vụ online, Sàn ghép trận + bản đồ Leaflet, Tab 7 CMS Ghép trận, Tab 8 Cấu hình thanh toán QR Base64 & Dynamic Content Template, Đổi mật khẩu trong phiên.

---

## 3. Hạng Mục Cần Xác Minh & Tạm Hoãn Chờ Kiểm Thử

### Cần xác minh runtime (`NEEDS_VERIFICATION` — 1 task)
- **`TASK-092` (`ST-05`):** Đồng bộ Cấu hình Thanh toán & Mã QR Web $\leftrightarrow$ App (`ticket_detail_screen.dart`, `api_endpoints.dart`, `digital_pass_card.dart`) — Đã hoàn tất mã nguồn, cần chạy kiểm thử trên điện thoại thật sau khi Admin đổi STK/ảnh QR trên Web.

### Tạm hoãn chờ kiểm thử (`PLANNED` — 3 tasks, Phase 22 / Sprint 5)

*Tạm hoãn theo quyết định chủ dự án ngày 19/11/2026 — sẽ mở triển khai ngay khi kiểm thử thực tế trên Web & Mobile đạt ổn định:*
1. **`TASK-072` (`TASK-P22-01` / `TASK-S5-01`):** Xây dựng cấu hình Docker Compose 1-Click Run (`docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`).
2. **`TASK-073` (`TASK-P22-02` / `TASK-S5-02`):** Đóng gói ứng dụng di động Android Release APK (`app-release.apk`).
3. **`TASK-074` (`TASK-P22-03` / `TASK-S5-03`):** Soạn thảo kịch bản Demo Nghiệm Thu & Tài liệu bàn giao (`docs/05-demo-and-handover-script.md`).

---

## 4. Sai Lệch & Mâu Thuẫn Đã Ghi Nhận (Discrepancies)

*Toàn bộ 5 sai lệch tài liệu được phát hiện ở v1.0 đã được đồng bộ và giải quyết trong bản cập nhật **v1.1 (2026-11-19)**:*
- **Đã xử lý:** Đồng bộ `CONTRACT.md` (v2.1.0), `TASKS.md` (`TASK-P20-01` $\rightarrow$ `[PARTIAL]`), `docs/03-roadmap-tasks.md` (checkbox Sprint 1 `[x]`, Gantt `TASK-S5-01`, AC `TASK-S3-01`), `docs/01-current-state-and-mvp.md` (11 bảng DB & chốt Phase 18–21B), và xóa 7 file tài liệu nháp cũ trong `Guide/`.
- **Số mục `CONFLICTED` hiện tại:** **0**.

---

## 5. Vấn Đề & Rủi Ro (Issues & Risks)

### Rủi ro có nguồn ghi nhận (Sourced)
- **Thay đổi cục bộ chưa commit (`git status`):** Hiện có 9 file đang ở trạng thái modified (`backend/server.js`, `frontend/src/context/SocketContext.jsx`, `frontend/vite.config.js`, `mobile_app/assets/env/.env`, 5 file Dart) chưa được commit vào git. Nếu chuyển nhánh hoặc đóng gói Docker/APK lúc này dễ bị lệch bản build.
- **Lệch kỳ vọng Camera QR Mobile (`TASKS.md:298` vs `pubspec.yaml`):** Nếu hội đồng nghiệm thu kiểm tra quét camera thật trên Mobile Admin, màn hình hiện tại sẽ chỉ hỗ trợ nhập tay/chọn đơn chứ chưa mở camera phần cứng.

### Rủi ro do AI đề xuất lưu ý (`PROPOSED`)
- **Chưa chạy lại bộ test regression sau 9 file sửa gần nhất (`PROPOSED`):** Các kết quả `42/42 PASS` và `22/22 PASS` được ghi nhận tại ngày 17/11/2026 (`ui-redesign-map/04-IMPLEMENTATION-ROADMAP.md:84-85`), trước các sửa đổi cục bộ ngày 18/11/2026 trên `backend/server.js`, `SocketContext.jsx`, `vite.config.js` và 5 file Flutter.
- **Cấu hình Tunnel trong `.env` (`PROPOSED`):** File `frontend/.env` và `mobile_app/assets/env/.env` đang trỏ URL tạm (Quick Tunnel / LAN IP), cần lưu ý cập nhật lại khi đóng gói Docker hoặc build Release APK.

---

## 6. Hành Động Tiếp Theo (Next Actions — Lấy Từ Backlog)

1. **Giai đoạn hiện tại:** Người dùng tự kiểm thử toàn diện hệ thống trên Web & Mobile thật (đặt sân real-time, giữ chỗ, ghép trận, thanh toán chuyển khoản QR, check-in Admin).
2. **Sau khi xác nhận ổn định (Mở lại Phase 22 — `PLANNED`):**
   - **`TASK-072` (`TASK-P22-01` / `TASK-S5-01`):** Tạo `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`.
   - **`TASK-073` (`TASK-P22-02` / `TASK-S5-02`):** Biên dịch `flutter build apk --release`.
   - **`TASK-074` (`TASK-P22-03` / `TASK-S5-03`):** Soạn `docs/05-demo-and-handover-script.md`.

---

## 7. Đánh Giá Tổng Thể (Overall Assessment)

### Sự thật đã kiểm chứng (Facts)
- Toàn bộ 21 phase tính năng nghiệp vụ cốt lõi và mở rộng (Phase 1–21B) cùng 2 chiến dịch nâng cấp UI 3.0 Swiss (Web & Mobile) đã có mã nguồn hiện diện đầy đủ trong workspace và được đánh dấu hoàn thành trong tài liệu lộ trình.
- `frontend` build production thành công (0 lỗi).
- Chỉ còn duy nhất **Phase 22 (3 đầu việc đóng gói Docker, build APK Release và viết kịch bản bàn giao)** chưa thực hiện, cùng **1 sai lệch kỹ thuật** tại `TASK-058` (thiếu `mobile_scanner` trên Mobile).

### Nhận định của AI (AI Assessment — `PROPOSED`)
- Dự án đang ở chặng cuối cùng (Release & Handover). Trước khi bước vào Phase 22, nên (1) commit gọn 9 file đang sửa cục bộ sau khi chạy lại test xác minh trên máy thật, (2) chốt rõ phạm vi `TASK-058` (Camera QR Mobile), và (3) đồng bộ lại các checkbox trong `docs/03-roadmap-tasks.md` để bộ tài liệu bàn giao nhất quán 100%.
