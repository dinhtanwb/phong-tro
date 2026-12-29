#!/usr/bin/env bash
# Kiểm tra web còn chạy không. Hỏng thì mở một issue (GitHub gửi email một lần), chạy lại được thì tự đóng.
# Dùng: SITE_URL=https://... scripts/check-site.sh. Cần gh đã đăng nhập.
set -euo pipefail
: "${SITE_URL:?Thiếu SITE_URL}"
TITLE="Web ngừng hoạt động"

# Thử 3 lần cách nhau, để mạng chập chờn một lúc không thành báo động giả.
check() {
  local path="$1" code=""
  for attempt in 1 2 3; do
    code=$(curl -sS -o /dev/null -m 20 -w '%{http_code}' "${SITE_URL%/}$path" 2>/dev/null) || code="không kết nối được"
    if [ "$code" = 200 ]; then return 0; fi
    if [ "$attempt" -lt 3 ]; then sleep "${RETRY_SECONDS:-20}"; fi
  done
  echo "- \`$path\`: $code"
}

problems="$(check /; check /api/tinh-trang)"
open="$(gh issue list --state open --author "app/github-actions" --limit 100 --json number,title --jq ".[] | select(.title == \"$TITLE\") | .number" | head -1)"

if [ -n "$problems" ]; then
  echo "Web đang hỏng:"; echo "$problems"
  if [ -z "$open" ]; then
    gh issue create --title "$TITLE" --body "$(printf 'Kiểm tra tự động không mở được:\n\n%s\n\nXem trang Tình trạng hệ thống (/tinh-trang) và log trên Vercel. Issue này tự đóng khi web chạy lại.' "$problems")"
  fi
else
  echo "Web đang chạy tốt."
  if [ -n "$open" ]; then gh issue close "$open" --comment "Web đã chạy lại."; fi
fi
