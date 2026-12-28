# Quy tắc cho công cụ AI viết code

Đọc `docs/PRD.md` và `docs/kien-truc.md` trước khi sửa.

- Supabase chỉ là PostgreSQL thuê ngoài. Không cài hay import `@supabase/*`. Không dùng Supabase Auth, Data API, Realtime, Edge Functions.
- Thư viện vendor chỉ nằm trong `src/infrastructure`. `src/core` không import framework hay vendor.
- Cần khả năng mới từ bên ngoài: thêm port ở `src/core`, adapter ở `src/infrastructure`, rồi ghép tại `src/server/container.ts`.
- Đổi cấu trúc bảng: sửa `schema.ts`, chạy `npm run db:generate`. Không sửa file migration đã chạy.
- Chức năng sửa dữ liệu phải kiểm tra quyền trong core, kèm điều kiện chủ sở hữu trong câu lệnh, và có test người khác không sửa được.
- Lưu khóa ảnh, không lưu URL.
- Theo `docs/ke-hoach-sprint.md`: 1 commit = 1 func (kèm mã func và test), 10-15 func mới mở 1 MR vào `main`. Xong func nào thì đánh dấu func đó.
- Trước khi báo xong: `npm run lint && npm run typecheck && npm test && npm run build`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
