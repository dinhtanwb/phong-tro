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
2. Trên Vercel, chọn **Add New > Project** rồi nhập dự án từ GitHub. Để nguyên các mục Build.
3. Thêm biến môi trường trước lần deploy đầu, theo `.env.example`:
   - Bắt buộc: `DATABASE_URL` (Transaction pooler, cổng 6543) và `AUTH_SECRET` (khác khóa trên máy). Chuyển từ nơi cũ sang thì dùng lại khóa của trang cũ.
   - Gửi thư xác nhận email và đặt lại mật khẩu: `APP_URL` (địa chỉ trang web), `SMTP_URL` và `MAIL_FROM`.
   - Chủ trọ tải ảnh lên: `IMAGE_BASE_URL` và các biến `S3_*`. Đổi `IMAGE_BASE_URL` thì phải build lại, vì phần thu nhỏ ảnh đọc biến này lúc build.
   - Chủ trọ xác thực số điện thoại: `VERIFY_PHONE`, số Zalo của admin để nhận mã. Có tin nhắn thì tìm số đó ở trang Người dùng, khớp mã thì bấm "Xác thực số".
   - Không đưa `DATABASE_MIGRATION_URL` lên, biến này chỉ dùng trên máy.
4. Deploy. Lần đầu chưa biết địa chỉ trang thì sau khi deploy điền `APP_URL`, rồi bấm **Redeploy** để biến có hiệu lực.

Từ đó, mỗi lần đẩy code lên nhánh chính, web tự cập nhật. Các nhánh khác có bản xem trước riêng.

`vercel.json` đặt máy chủ ở Sydney (`syd1`), cùng nơi với cơ sở dữ liệu. Cơ sở dữ liệu ở vùng khác thì sửa lại cho khớp, ví dụ `sin1` cho Singapore, nếu không trang sẽ chậm.
Gói miễn phí của Vercel chỉ dành cho mục đích cá nhân, phi thương mại.

`netlify.toml` giữ lại để trang cũ trên Netlify còn chạy trong lúc chuyển. Trang mới ổn thì xóa.

Khi có migration mới, chạy `npm run db:migrate` trên máy trước khi đẩy code.

## Sao lưu

Mỗi đêm, GitHub Actions (`.github/workflows/sao-luu.yml`) chép cơ sở dữ liệu, mã hóa rồi cất vào một vùng chứa S3 riêng, giữ 30 ngày. Cài một lần:

1. Tạo một vùng chứa S3 mới, ví dụ trên Cloudflare R2. **Không bật đọc công khai**, và không dùng chung với vùng chứa ảnh. Tạo khóa truy cập chỉ có quyền đọc, ghi, xóa trong vùng chứa này.
2. Trên GitHub, vào **Settings > Secrets and variables > Actions**, thêm:

| Tên | Giá trị |
|---|---|
| `BACKUP_DATABASE_URL` | Giống `DATABASE_MIGRATION_URL` (Session pooler, cổng 5432) |
| `BACKUP_PASSWORD` | Kết quả của `openssl rand -base64 32`. Cất thêm một bản ở nơi khác: mất mật khẩu này thì không mở được bản sao lưu nào |
| `BACKUP_S3_ENDPOINT`, `BACKUP_S3_BUCKET` | Địa chỉ và tên vùng chứa |
| `BACKUP_S3_ACCESS_KEY_ID`, `BACKUP_S3_SECRET_ACCESS_KEY` | Khóa truy cập |

3. Vào **Actions > Sao lưu > Run workflow** để chạy thử.

Lần chạy nào lỗi thì GitHub gửi email cho bạn. GitHub tự tắt lịch chạy nếu kho code không có thay đổi nào trong 60 ngày, khi đó vào **Actions** bật lại.
Bản sao lưu không gồm tệp ảnh, phiên đăng nhập và mã trong thư. Khôi phục xong thì mọi người phải đăng nhập lại.

Mỗi đêm bản vừa cất được tải lại và khôi phục thử vào một cơ sở dữ liệu tạm, không mở được thì lần chạy đó báo lỗi.

**Khi cần khôi phục thật**, máy phải có Docker:

1. Tạo một cơ sở dữ liệu PostgreSQL mới, trống. Script không ghi đè lên nơi đã có dữ liệu.
2. Tải tệp `.enc` của ngày cần lấy từ vùng chứa sao lưu.
3. `RESTORE_DATABASE_URL="..." BACKUP_PASSWORD="..." scripts/restore.sh 2026-12-29.enc`
4. `RESTORE_DATABASE_URL="..." npx tsx scripts/check-restore.ts`
5. Đổi `DATABASE_URL` trên Vercel sang cơ sở dữ liệu mới rồi **Redeploy**.

## Cảnh báo khi web ngừng hoạt động

Khoảng 15 phút một lần, GitHub Actions (`.github/workflows/kiem-tra-web.yml`) mở trang chủ và `/api/tinh-trang`. Hỏng ba lần liền thì mở một issue tên "Web ngừng hoạt động", GitHub gửi email cho người theo dõi kho code. Web chạy lại thì issue tự đóng.

- Đổi tên miền: thêm biến `SITE_URL` ở **Settings > Secrets and variables > Actions > Variables**.
- GitHub có thể chạy trễ vài phút đến vài chục phút. Cần biết ngay thì cho thêm một dịch vụ theo dõi bên ngoài gọi `/api/tinh-trang`: 200 là tốt, 503 là hỏng.
- Xem chi tiết hỏng ở đâu: đăng nhập admin, vào **Tình trạng hệ thống** và **Lỗi hệ thống**.

## Lệnh khác

| Lệnh | Việc |
|---|---|
| `npm test` | Chạy test. Đặt `TEST_DATABASE_URL` (cơ sở dữ liệu riêng cho test) để chạy cả phần PostgreSQL |
| `npm run test:e2e` | Mở web bằng Chrome để thử trọn luồng và đo tốc độ. Cần `npm run build` trước, và `E2E_DATABASE_URL` trỏ tới một PostgreSQL trống trên máy |
| `npm run lint` | Kiểm tra code và ranh giới vendor |
| `npm run admin:grant -- email` | Cấp quyền admin cho một tài khoản đã xác nhận email. Admin vẫn đăng tin được như chủ trọ |
| `npm run db:generate` | Tạo migration sau khi sửa `schema.ts` |
| `npm run streets:sync` | Lấy lại tên đường, vị trí đường và số nhà của từng khu vực từ OpenStreetMap |
| `npm run schools:sync` | Lấy lại danh sách trường ở TP.HCM từ OpenStreetMap |
| `npm run areas:sync` | Lấy lại danh sách phường, xã hiện hành từ provinces.open-api.vn |
| `npm run db:clear-sample` | Xóa dữ liệu mẫu, giữ dữ liệu thật |
