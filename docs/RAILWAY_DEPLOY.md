# Hướng Dẫn Deploy Hệ Thống Lên Railway

Hệ thống gồm 3 service trên Railway (**MySQL**, **Backend**, **Frontend**) và ứng dụng **Mobile App (Flutter)** kết nối trực tiếp tới Backend.

---

## Bước 1: Đẩy mã nguồn lên GitHub
Commit và push toàn bộ mã nguồn mới nhất lên repository GitHub (không commit `backend/.env` và `node_modules/`).

---

## Bước 2: Tạo Project & Database MySQL trên Railway
1. Đăng nhập [railway.app](https://railway.app) → **New Project** → **Add a Database → MySQL**.
2. Mở service **MySQL** → tab **Connect** để lấy thông tin kết nối public (`MYSQL_PUBLIC_URL` hoặc Host, Port, User, Password, Database `railway`).
3. Dùng MySQL Workbench / DBeaver / HeidiSQL (hoặc lệnh `mysql`) kết nối vào MySQL Railway và import file:
   * `backend/database/railway_import.sql`
   *(File này đã bỏ sẵn `CREATE DATABASE` và `USE football_booking_db;` để import thẳng vào database `railway` mặc định).*
4. 7 bảng mở rộng (`match_posts`, `match_participants`, `payment_settings`, `membership_tiers`, `venue_settings`, `pitch_links`, `events`) sẽ tự động được tạo khi Backend khởi động lần đầu.

---

## Bước 3: Deploy Service Backend (`backend/`)
1. Trong cùng Project Railway → **+ New → GitHub Repo** → chọn repository của bạn.
2. Vào **Settings** của service Backend:
   * **Root Directory:** `backend`
   * Railway sẽ tự động đọc `backend/railway.json` (`startCommand: "npm start"`, `healthcheckPath: "/health"`).
3. Vào tab **Variables** của Backend và thêm:
   ```env
   MYSQL_URL=${{MySQL.MYSQL_URL}}
   JWT_SECRET=thay_bang_chuoi_bi_mat_ngau_nhien_dai_it_nhat_32_ky_tu
   SYNC_DEFAULT_PASSWORDS=false
   ```
   *(Ghi chú: `backend/config/db.js` hỗ trợ cả `MYSQL_URL` lẫn bộ biến `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME`. Nếu muốn giữ mật khẩu demo `123456` tự động reset mỗi lần khởi động thì bỏ dòng `SYNC_DEFAULT_PASSWORDS=false`).*
4. Vào **Settings → Networking → Generate Domain** để lấy domain công khai của Backend, ví dụ:
   `https://football-backend-production.up.railway.app`
5. Mở `https://<backend-domain>/health` để xác nhận trả về `{"status":"ok",...}`.

---

## Bước 4: Deploy Service Frontend (`frontend/`)
1. Trong cùng Project Railway → **+ New → GitHub Repo** → chọn lại cùng repository.
2. Vào **Settings** của service Frontend:
   * **Root Directory:** `frontend`
   * Railway sẽ tự động đọc `frontend/railway.json` (`npm run build` và `npm start` với `serve -s dist` hỗ trợ React Router SPA không bị 404 khi F5).
3. Vào tab **Variables** của Frontend và thêm:
   ```env
   VITE_API_BASE_URL=https://football-backend-production.up.railway.app/api
   ```
   *(Thay bằng domain Backend tạo ở Bước 3).*
4. Vào **Settings → Networking → Generate Domain** để lấy link Web công khai.

---

## Bước 5: Kết nối Mobile App (Flutter)
1. Mở file `mobile_app/assets/env/.env` và cập nhật:
   ```env
   API_BASE_URL=https://football-backend-production.up.railway.app/api
   ```
2. Build lại ứng dụng (`flutter build apk --release` hoặc chạy debug).

---

## Lưu Ý Sau Khi Deploy
* **Ảnh sân bóng & ảnh QR chủ sân:** Các sân mẫu trong file SQL gốc có đường dẫn `http://localhost:5000/uploads/...`. Sau khi deploy, vào **Admin Dashboard** để upload lại ảnh sân và ảnh mã QR chủ sân (hệ thống sẽ lưu trực tiếp dạng Base64 trong MySQL nên không bị mất ảnh khi Railway redeploy).
* **Tối ưu chi phí:** Nếu muốn tiết kiệm credit Railway, bạn có thể chỉ chạy **MySQL + Backend** trên Railway và deploy thư mục `frontend/` miễn phí lên **Vercel** (với cùng biến môi trường `VITE_API_BASE_URL`).
