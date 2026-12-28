# Phòng trọ TP.HCM (bản demo)

Next.js, TypeScript, Tailwind CSS, PostgreSQL. Supabase chỉ là nơi thuê PostgreSQL, xem [docs/kien-truc.md](docs/kien-truc.md).

## Chạy trên máy

Cần Node.js 22 trở lên.

1. `npm install`
2. Tạo dự án trên Supabase, chọn vùng Singapore. Nếu có tùy chọn Data API thì tắt đi.
3. Chép `.env.example` thành `.env.local`. Bấm **Connect** trên Supabase để lấy hai chuỗi kết nối:
   - Transaction pooler (cổng 6543) cho `DATABASE_URL`
   - Session pooler (cổng 5432) cho `DATABASE_MIGRATION_URL`
   - Thêm `?sslmode=require` vào cuối. Mật khẩu có ký tự như `@`, `#`, `/` thì phải mã hóa URL, hoặc đặt mật khẩu chỉ gồm chữ và số.
   - Điền `AUTH_SECRET` bằng kết quả của `openssl rand -base64 32`
4. `npm run db:migrate`
5. `npm run db:seed`
6. `npm run dev`, rồi mở http://localhost:3000

## Đưa lên mạng

1. Đẩy code lên GitHub.
2. Trên Netlify, chọn nhập dự án từ GitHub. Cấu hình build đã có trong `netlify.toml`.
3. Thêm biến môi trường `DATABASE_URL` và `AUTH_SECRET` (tạo khóa mới, khác khóa trên máy). Không cần đưa `DATABASE_MIGRATION_URL` lên Netlify.
   Để gửi được thư xác nhận email và đặt lại mật khẩu, thêm `APP_URL` (địa chỉ trang web), `SMTP_URL` và `MAIL_FROM`.
   Để chủ trọ tải ảnh lên được, thêm `IMAGE_BASE_URL` và các biến `S3_*`.
4. Deploy. Từ đó, mỗi lần đẩy code lên nhánh chính, web tự cập nhật.

Khi có migration mới, chạy `npm run db:migrate` trên máy trước khi đẩy code.

## Lệnh khác

| Lệnh | Việc |
|---|---|
| `npm test` | Chạy test. Đặt `TEST_DATABASE_URL` (cơ sở dữ liệu riêng cho test) để chạy cả phần PostgreSQL |
| `npm run lint` | Kiểm tra code và ranh giới vendor |
| `npm run admin:grant -- email` | Cấp quyền admin cho một tài khoản đã xác nhận email. Admin vẫn đăng tin được như chủ trọ |
| `npm run db:generate` | Tạo migration sau khi sửa `schema.ts` |
| `npm run streets:sync` | Lấy lại tên đường của từng khu vực từ OpenStreetMap |
| `npm run schools:sync` | Lấy lại danh sách trường ở TP.HCM từ OpenStreetMap |
| `npm run areas:sync` | Lấy lại danh sách phường, xã hiện hành từ provinces.open-api.vn |
| `npm run db:clear-sample` | Xóa dữ liệu mẫu, giữ dữ liệu thật |
