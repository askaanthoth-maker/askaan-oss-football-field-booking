# Hướng Dẫn Deploy Lên Railway Bằng 1 Dockerfile Gộp

Dự án đã được đóng gói **Frontend React + Backend Node.js/Socket.IO** vào **1 `Dockerfile` duy nhất ở thư mục gốc** (`Dockerfile` + `railway.json`). Bạn chỉ cần tạo **2 service** trên Railway: **MySQL** và **App**.

---

## Bước 1: Tạo Project & Database MySQL trên Railway
1. Đăng nhập [railway.app](https://railway.app) → **New Project** → **Add a Database → MySQL**.
2. Mở service **MySQL** → tab **Connect** để lấy thông tin kết nối public (`MYSQL_PUBLIC_URL` hoặc Host, Port, User, Password, Database `railway`).
3. Dùng MySQL Workbench / DBeaver / HeidiSQL kết nối vào MySQL Railway và import file:
   * `backend/database/railway_import.sql`
   *(Đã gỡ sẵn `CREATE DATABASE` và `USE football_booking_db;` để import thẳng vào database `railway` mặc định).*
4. 7 bảng mở rộng (`match_posts`, `match_participants`, `payment_settings`, `membership_tiers`, `venue_settings`, `pitch_links`, `events`) sẽ tự động được tạo khi App khởi chạy lần đầu.

---

## Bước 2: Deploy Service App (Gộp Web + API + Socket.IO)
1. Trong cùng Project Railway → **+ New → GitHub Repo** → chọn repository của bạn.
2. **KHÔNG cần chỉnh Root Directory** (để mặc định thư mục gốc `/` — Railway sẽ tự nhận `railway.json` và build bằng `Dockerfile`).
3. Vào tab **Variables** của service App và thêm đúng 2–3 biến sau:
   ```env
   MYSQL_URL=${{MySQL.MYSQL_URL}}
   JWT_SECRET=thay_bang_chuoi_bi_mat_ngau_nhien_dai_it_nhat_32_ky_tu
   SYNC_DEFAULT_PASSWORDS=false
   ```
   *(Nếu muốn giữ mật khẩu demo `123456` tự động reset mỗi lần khởi động thì bỏ dòng `SYNC_DEFAULT_PASSWORDS=false`).*
   *(Không cần khai báo `VITE_API_BASE_URL` hay `PORT` — Frontend tự gọi `/api` cùng domain và Railway tự cấp `PORT`).*
4. Vào **Settings → Networking → Generate Domain** để lấy link công khai, ví dụ:
   `https://football-app-production.up.railway.app`
5. Mở trực tiếp link đó trên trình duyệt để dùng Web App, và mở `https://<domain>/health` để kiểm tra `{"status":"ok",...}`.

---

## Bước 3: Kết nối Mobile App (Flutter)
Mở `mobile_app/assets/env/.env` và sửa đúng 1 dòng:
```env
API_BASE_URL=https://football-app-production.up.railway.app/api
```
Sau đó chạy hoặc build lại APK (`flutter build apk --release`).

---

## Lưu Ý Sau Khi Deploy
* **Ảnh sân bóng & ảnh QR chủ sân:** Các sân mẫu trong file SQL gốc có đường dẫn `http://localhost:5000/uploads/...`. Sau khi deploy, vào **Admin Dashboard** để upload lại ảnh sân và ảnh mã QR chủ sân (hệ thống tự lưu dạng Base64 trong MySQL nên không bị mất ảnh khi Railway redeploy).
