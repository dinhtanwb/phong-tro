#!/usr/bin/env bash
# Sao lưu cơ sở dữ liệu thành một tệp đã mã hóa. Cần Docker và openssl.
# Dùng: BACKUP_DATABASE_URL=... BACKUP_PASSWORD=... scripts/backup.sh <tệp>
set -euo pipefail

out="${1:?Thiếu tên tệp cần tạo}"
: "${BACKUP_DATABASE_URL:?Thiếu BACKUP_DATABASE_URL}"
if [ "${#BACKUP_PASSWORD}" -lt 20 ]; then echo "BACKUP_PASSWORD phải có ít nhất 20 ký tự." >&2; exit 1; fi

# Phiên đăng nhập và mã trong thư chỉ có ích trong thời gian ngắn, và để lộ thì nguy hiểm, nên không sao lưu.
# Bản pg_dump phải cùng đời hoặc mới hơn máy chủ. Lên PostgreSQL 18 thì đổi số ở đây và trong restore.sh.
docker run --rm --network host -e BACKUP_DATABASE_URL postgres:17 sh -c '
  pg_dump --format=custom --schema=app --schema=drizzle --no-owner --no-privileges \
    --exclude-table-data=app.sessions --exclude-table-data=app.verifications --exclude-table-data=app.rate_limits \
    "$BACKUP_DATABASE_URL"' |
  openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -pass env:BACKUP_PASSWORD -out "$out"

echo "Đã sao lưu: $(wc -c < "$out" | tr -d ' ') byte."
