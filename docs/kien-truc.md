# Kiến trúc: nhà cung cấp phải thay được

## Nguyên tắc

Supabase là nơi thuê PostgreSQL, không phải nền tảng của ứng dụng. Ta chỉ dùng phần có chuẩn chung.

| Nhu cầu | Cách làm | Không dùng |
|---|---|---|
| Dữ liệu | PostgreSQL qua chuỗi kết nối, Drizzle ORM | `supabase-js`, Data API |
| Cấu trúc bảng | File SQL trong `db/migrations` | Sửa bảng bằng tay trên trang quản trị |
| Phân quyền | Kiểm tra trong `src/core`, chạy trên máy chủ | RLS dựa vào `auth.uid()` |
| Đăng nhập | Better Auth, lưu người dùng trong PostgreSQL của mình, chỉ gọi từ máy chủ | Supabase Auth |
| Gửi email | Giao thức SMTP, đổi nhà cung cấp chỉ cần đổi `SMTP_URL` | SDK của dịch vụ email |
| Lưu ảnh (Sprint 2) | Giao thức S3, dữ liệu chỉ lưu khóa ảnh | SDK Storage |
| Thu nhỏ ảnh theo màn hình | `next/image`, tự chạy được ở mọi máy chủ Node. Không thu nhỏ được thì tải ảnh gốc | Địa chỉ ảnh riêng của một nhà cung cấp |
| Thời gian thực, hàm nền | Chưa cần | Realtime, Edge Functions |

## Các lớp

```
src/app             giao diện, chỉ gọi core và container
src/server          container.ts, nơi duy nhất ghép core với nhà cung cấp
src/core            nghiệp vụ và các "port" (interface), không biết đến vendor
src/infrastructure  adapter: PostgreSQL, tài khoản, gửi email, lưu ảnh
```

ESLint báo lỗi nếu `app` hoặc `core` import thư viện của vendor. Import `@supabase/*` bị chặn trong toàn bộ `src` và `scripts`.
CI chạy test trên PostgreSQL gốc, không phải Supabase.

## Bảng nằm trong schema `app`

Data API của Supabase mặc định công khai schema `public`. Để bảng trong `app` thì chúng không lộ qua API đó.
Không thêm `app` vào danh sách schema công khai trên trang quản trị.

## Dịch vụ bên ngoài trên trình duyệt

Trình duyệt chỉ được tải ảnh từ web này, OpenStreetMap và nơi lưu ảnh, và chỉ chạy script của web này (`src/app/browser-security.ts`, `src/proxy.ts`).
Thêm bản đồ khác, công cụ đo lượt truy cập hay nút mạng xã hội thì phải khai báo ở đó, nếu không sẽ bị chặn.

## Đổi nhà cung cấp

**Sang PostgreSQL khác** (Neon, RDS, tự cài):
1. `pg_dump --schema=app --schema=drizzle --no-owner --no-privileges` từ nơi cũ, rồi khôi phục ở nơi mới.
2. Đổi `DATABASE_URL` và `DATABASE_MIGRATION_URL`.
3. Không phải sửa code.

**Sang loại cơ sở dữ liệu khác** (MySQL, MongoDB): viết lại phần trong `src/infrastructure/postgres` theo các port ở `src/core`, rồi thay tại `container.ts`. Phải viết lại migration và chuyển dữ liệu.

## Cái giá phải trả

- Phải tự làm đăng nhập và phân quyền, tốn công hơn dùng sẵn Supabase.
- Không có RLS làm lớp chặn thứ hai. Vì vậy mỗi chức năng sửa dữ liệu phải có test "người khác không sửa được".
