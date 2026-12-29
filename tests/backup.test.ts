import { readFileSync } from "node:fs";
import { getTableName } from "drizzle-orm";
import { expect, test } from "vitest";
import { rateLimits, sessions, verifications } from "@/infrastructure/postgres/schema";

const script = readFileSync("scripts/backup.sh", "utf8");
const workflow = readFileSync(".github/workflows/sao-luu.yml", "utf8");

test("bản sao lưu gồm cả nhật ký migration, bỏ phiên đăng nhập và mã trong thư", () => {
  expect(script).toContain("--schema=app --schema=drizzle");
  const skipped = [...script.matchAll(/--exclude-table-data=app\.(\w+)/g)].map(([, name]) => name);
  expect(skipped.sort()).toEqual([rateLimits, sessions, verifications].map(getTableName).sort());
});

test("bản sao lưu luôn được mã hóa và không nằm ở nơi công khai", () => {
  expect(script).toMatch(/pg_dump[\s\S]+\|\s*openssl enc -aes-256-cbc -pbkdf2/);
  expect(workflow).not.toContain("upload-artifact");
  expect(workflow).not.toContain("pull_request");
});

test("chỉ xóa bản cũ sau khi đã khôi phục thử thành công", () => {
  const order = ["aws s3 cp", "scripts/restore.sh", "check-restore.ts", "aws s3 rm"].map((text) => workflow.indexOf(text));
  expect(order.every((at, index) => at > (order[index - 1] ?? 0))).toBe(true);
  expect(readFileSync("scripts/restore.sh", "utf8")).not.toMatch(/pg_restore[^\n]*--clean/);
});
