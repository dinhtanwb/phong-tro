import { execFile } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, expect, test } from "vitest";

// Thay lệnh gh bằng bản giả: chỉ ghi lại cách gọi, không đụng tới GitHub.
const folder = mkdtempSync(join(tmpdir(), "kiem-tra-web-"));
const log = join(folder, "log");
let health = 200;
const server = createServer((request, response) => response.writeHead(request.url === "/api/tinh-trang" ? health : 200).end());

beforeAll(async () => {
  writeFileSync(join(folder, "gh"), '#!/bin/sh\necho "$1 $2 $3" >> "$LOG"\n[ "$2" = list ] && printf "%s" "$OPEN"\nexit 0\n');
  chmodSync(join(folder, "gh"), 0o755);
  await new Promise<void>((done) => { server.listen(0, "127.0.0.1", done); });
});
afterAll(() => {
  server.close();
  rmSync(folder, { recursive: true });
});

async function run(status: number, open: string) {
  health = status;
  writeFileSync(log, "");
  await promisify(execFile)("bash", ["scripts/check-site.sh"], {
    env: { ...process.env, PATH: `${folder}:${process.env.PATH}`, LOG: log, OPEN: open, RETRY_SECONDS: "0", SITE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}` },
  });
  return readFileSync(log, "utf8").trim().split("\n").slice(1);
}

test("chỉ báo một lần khi web hỏng, tự đóng khi web chạy lại", async () => {
  expect(await run(200, "")).toEqual([]);
  expect(await run(503, "")).toEqual(["issue create --title"]);
  expect(await run(503, "7")).toEqual([]);
  expect(await run(200, "7")).toEqual(["issue close 7"]);
});
