# Project Knowledge Base (`project-knowledge/`)

> **Tên dự án:** Hệ Thống Quản Lý & Đặt Sân Bóng Đá Đa Nền Tảng (`football-field-booking`)  
> **Loại dự án:** Full-Stack Multi-Platform Software (Node.js/Express + MySQL + Socket.io, React/Vite Web SPA, Flutter Mobile App)  
> **Ngày cập nhật gần nhất:** 2026-11-19  
> **KB Version:** `1.3` (UPDATE SCAN)

---

## 1. Cấu Trúc Thư Mục Tri Thức & Cách Sử Dụng

Thư mục `project-knowledge/` là **Single-Source-of-Truth** (nguồn sự thật duy nhất) dựa trên bằng chứng mã nguồn và tài liệu dự án:

1. **[`PROJECT_INVENTORY.md`](./PROJECT_INVENTORY.md):** Trả lời câu hỏi *"Dự án hiện đang có những gì?"* — liệt kê 22 nhóm thành phần (`INV-001`..`INV-022`) gồm Backend API routes, Database, Socket.io, Frontend Web, Mobile App, QA Scripts và Release Packaging.
2. **[`PROJECT_BACKLOG.md`](./PROJECT_BACKLOG.md):** Trả lời câu hỏi *"Phải làm những gì?"* — hợp nhất 87 đầu việc (`TASK-001`..`TASK-087`) từ `TASKS.md`, `docs/03-roadmap-tasks.md`, `ui-redesign-map/*` và `Guide/todo.md`, giữ nguyên ID gốc và ghi rõ các khoảng trống (`Gaps`).
3. **[`PROJECT_PROGRESS.md`](./PROJECT_PROGRESS.md):** Trả lời câu hỏi *"Dự án đã đi đến đâu?"* — thống kê số lượng đếm trực tiếp từ Backlog, công thức phần trăm, danh sách mâu thuẫn (`Discrepancies`), rủi ro và hành động tiếp theo.
4. **[`README.md`](./README.md):** Tài liệu này — siêu dữ liệu, nguồn đã phân tích, giới hạn phân tích và bảng chú giải mã trạng thái.

---

## 2. Nguồn Dữ Liệu Đã Phân Tích (Analyzed Sources)

| Nhóm nguồn | Tệp / Lệnh đã đọc | Phương pháp đọc | Trạng thái |
| :--- | :--- | :--- | :--- |
| Manifests | `backend/package.json`, `frontend/package.json`, `mobile_app/pubspec.yaml` | Đọc trực tiếp (`read_file`) | Read |
| Backend Core & Routes | `backend/server.js`, `backend/socket.js` (L1–120), `backend/config/db.js`, `backend/routes/*.js` (6 files) | Đọc trực tiếp (`read_file`) | Read |
| Frontend Core | `frontend/src/App.jsx`, `frontend/src/api/axiosClient.js`, `frontend/src/context/SocketContext.jsx`, `frontend/vite.config.js` | Đọc trực tiếp (`read_file`) | Read |
| Mobile Core & Screens | `mobile_app/lib/main.dart`, `mobile_app/lib/screens/admin_qr_scanner_screen.dart` (L1–60) | Đọc trực tiếp (`read_file`) | Read |
| Database Schema | `Guide/football_booking_db.sql` (trích xuất `CREATE TABLE`) | Grep (`Select-String`) | Read |
| Roadmaps & Backlogs | `TASKS.md` (toàn văn), `docs/03-roadmap-tasks.md` (toàn văn), `docs/01-current-state-and-mvp.md`, `ui-redesign-map/04-IMPLEMENTATION-ROADMAP.md`, `ui-redesign-map/07-MOBILE-APP-ROADMAP.md`, `Guide/todo.md` (L1–150) | Đọc trực tiếp (`read_file`) | Read |
| Git & Workspace Tree | `git status --short`, `git log -n 30`, liệt kê cây thư mục `backend/`, `frontend/src/`, `mobile_app/lib/`, `docs/`, `Guide/`, `scripts/`, `ui-redesign-map/` | Read-only shell commands | Read |

---

## 3. Nguồn Không Truy Cập / Không Ghi Nội Dung (Inaccessible & Excluded Sources)

- **Tài liệu tham chiếu của Skill không tồn tại:** `.antigravity/skills/universal-project-knowledge-manager/references/templates.md` và `references/project-types.md` không có trong thư mục skill; cấu trúc 4 file KB được tạo trực tiếp theo đúng quy chuẩn trong `SKILL.md`.
- **Tệp bí mật / môi trường (Excluded by Security Rule):** `backend/.env`, `frontend/.env`, `mobile_app/assets/env/.env` chỉ được xác nhận tồn tại, **tuyệt đối không sao chép giá trị credentials/tokens/URLs** vào KB.
- **Thư mục bỏ qua khi quét:** `node_modules/`, `backend/node_modules/`, `frontend/node_modules/`, `frontend/dist/`, `.git/`, `mobile_app/build/`, `mobile_app/.dart_tool/`, và mã boilerplate native (`android/`, `ios/`, `windows/`, `linux/`, `macos/`).

---

## 4. Nội Dung Chưa Được Kiểm Chứng Trực Tiếp (Unverified Content)

1. **Thực thi bộ test tự động (`scripts/test_*.js`):** Không chạy lại MySQL/Backend server và 12 script test trong phiên INITIAL SCAN này; kết quả `42/42 PASS` và `22/22 E2E PASS` được trích dẫn từ `ui-redesign-map/04-IMPLEMENTATION-ROADMAP.md:84-85` và `TASKS.md:329`.
2. **Runtime Mobile App trên điện thoại thật:** Chưa chạy `flutter analyze` hoặc `flutter build apk` sau 6 file mobile vừa chỉnh sửa cục bộ (chưa commit).
3. **Các tài liệu chưa đọc toàn văn (chỉ xác nhận tồn tại):** `CONTRACT.md`, `HUONG_DAN_CAI_DAT.txt`, `docs/00-system-features-catalog.md`, `docs/02-architecture.md`, `docs/04-web-e2e-testing-checklist.md`, `Guide/Document.md`, `Guide/map.md`, `ui-redesign-map/00..03,05,06*.md`.

---

## 5. Thay Đổi Trong Bản Cập Nhật Này (Changes in v1.3)
- **2026-11-19 (v1.3 — UPDATE SCAN):**
  - Chốt phạm vi `TASK-058` (`INV-018`): không cài `mobile_scanner`, chuyển từ `PARTIAL` $\rightarrow$ `COMPLETED` (`84/87 = 96.6%`).
  - Tạm hoãn Phase 22 (`TASK-072..074`, `INV-022`) sang trạng thái `PLANNED` chờ người dùng kiểm thử ổn định.
  - Lưu 2 commit mốc an toàn trên nhánh `main` (không push, loại trừ `mobile_app/assets/env/.env`).
- **2026-11-19 (v1.2 — UPDATE SCAN):**
  - Tổ chức lại thư mục dự án theo Phương án 1: chuyển `CONTRACT.md`, `TASKS.md`, `HUONG_DAN_CAI_DAT.txt` và `ui-redesign-map/` (đổi tên `ui-redesign-3.0/`) vào `docs/`; chuyển `football_booking_db.sql` vào `backend/database/`; xóa thư mục `Guide/` và `ui-redesign-map/` ở root.
  - Cập nhật đường dẫn tham chiếu trong `docs/01-current-state-and-mvp.md` và toàn bộ 4 file `project-knowledge/`.
- **2026-11-19 (v1.1 — UPDATE SCAN):**
  - Đã xóa 7 file tài liệu nháp cũ trong `Guide/` (`todo.md`, `Document.md`, `map.md`, `t_i_li_u_c_u_tr_c_roles_screens.md`, `huongdancau.txt`, `kịch bản chức năng ghép trận.txt`, `vị trí chức năng.txt`), giữ nguyên `Guide/football_booking_db.sql`.
  - Đồng bộ `CONTRACT.md` (v2.1.0), `TASKS.md`, `docs/01-current-state-and-mvp.md` và `docs/03-roadmap-tasks.md`.
  - Giảm số mục `CONFLICTED` trong `PROJECT_BACKLOG.md` từ 9 xuống **0** (`87/87 CONFIRMED`).
- **2026-11-19 (v1.0 — INITIAL SCAN):** Khởi tạo toàn bộ 4 tệp Knowledge Base lần đầu (`PROJECT_INVENTORY.md`, `PROJECT_BACKLOG.md`, `PROJECT_PROGRESS.md`, `README.md`) với 22 mục kiểm kê, 87 đầu việc hợp nhất và 5 sai lệch tài liệu/mã nguồn được phát hiện.

---

## 6. Giới Hạn Phân Tích (Limits of Analysis)
- Phân tích tập trung vào cấu trúc tổng thể, manifests, toàn bộ backend API routes, lược đồ DB, các tệp roadmap/backlog chính và mẫu kiểm tra điểm nóng (`admin_qr_scanner_screen.dart`). Không đọc từng dòng toàn bộ các trang React/Flutter lớn (ví dụ `AdminDashboard.jsx` > 3600 dòng, `StaffDashboard.jsx` > 2700 dòng).

---

## 7. Bảng Chú Giải Trạng Thái & Độ Tin Cậy (Status & Confidence Legend)

### Status Codes
- `COMPLETED`: Hoàn thành và có bằng chứng rõ ràng (tài liệu chính thức đánh dấu xong kèm mã nguồn/kết quả test).
- `IN_PROGRESS`: Đang triển khai dở dang.
- `PARTIAL`: Có một phần chức năng/giao diện nhưng thiếu thành phần cốt lõi so với đặc tả.
- `PLANNED`: Đã có kế hoạch nhưng chưa bắt đầu.
- `NOT_STARTED`: Đầu việc trong backlog chưa thực hiện.
- `BLOCKED`: Đang bị chặn bởi yếu tố kỹ thuật hoặc phụ thuộc ngoài.
- `NEEDS_VERIFICATION`: Mã nguồn tồn tại nhưng chưa có bằng chứng chạy kiểm thử sau lần sửa mới nhất.
- `UNKNOWN`: Không đủ thông tin xác định.
- `CANCELLED`: Đã hủy theo xác nhận từ nguồn chính thức.

### Confidence Codes
- `CONFIRMED`: Có bằng chứng trực tiếp từ mã nguồn, git commit hoặc tài liệu nhất quán.
- `INFERRED`: Suy luận hợp lý từ ngữ cảnh nhưng chưa xác nhận chính thức.
- `PROPOSED`: Đề xuất/nhận định thêm của AI (không phải dữ liệu gốc của dự án).
- `CONFLICTED`: Các nguồn dữ liệu (hoặc tài liệu vs mã nguồn) mâu thuẫn nhau — cần người phụ trách quyết định.
- `UNKNOWN`: Chưa đủ căn cứ đánh giá.
