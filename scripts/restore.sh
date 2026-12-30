#!/usr/bin/env bash
# Khôi phục một bản sao lưu vào cơ sở dữ liệu trống. Cần Docker và openssl.
# Dùng: RESTORE_DATABASE_URL=... BACKUP_PASSWORD=... scripts/restore.sh <tệp>
set -euo pipefail

file="${1:?Thiếu tên tệp sao lưu}"
: "${RESTORE_DATABASE_URL:?Thiếu RESTORE_DATABASE_URL}" "${BACKUP_PASSWORD:?Thiếu BACKUP_PASSWORD}"

# Không có --clean: nơi khôi phục đã có dữ liệu thì dừng lại, không ghi đè.
# Chỉ in dòng lỗi chính, vì dòng chi tiết có thể chứa dữ liệu của người dùng.
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -pass env:BACKUP_PASSWORD -in "$file" |
  docker run --rm -i --network host -e RESTORE_DATABASE_URL postgres:17 sh -c '
    if pg_restore --no-owner --no-privileges --single-transaction --exit-on-error --dbname "$RESTORE_DATABASE_URL" 2>/tmp/loi; then exit 0; fi
    grep "error:" /tmp/loi | head -5 >&2; exit 1'

echo "Đã khôi phục."
