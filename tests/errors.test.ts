import { expect, test, vi } from "vitest";
import { sendErrors } from "@/app/send-errors";
import { cleanMessage, recordError, resolveError } from "@/core/ops/errors";
import type { ErrorReport } from "@/core/ops/ports";

test.each([
  ["trùng email lan.nguyen+1@gmail.com rồi", "trùng email [email] rồi"],
  ["số 0901 234 567 sai", "số [số] sai"],
  ["GET /dat-lai-mat-khau?ma=abcDEF123 hỏng", "GET /dat-lai-mat-khau?… hỏng"],
  ["tin 11111111-1111-4111-8111-111111111111", "tin [id]"],
  ["mã Zm9vYmFyMTIzNDU2Nzg5MGFiY2RlZg", "mã [mã]"],
  ["", "không rõ"],
])("bỏ thông tin cá nhân: %s", (raw, clean) => expect(cleanMessage(raw)).toBe(clean));

test("lỗi truy vấn không kéo theo dữ liệu người dùng", () => {
  const query = 'Failed query: insert into "profiles" values ($1)\nparams: Lan,lan@example.com,bi-mat';
  expect(cleanMessage(new Error(query, { cause: new Error("kết nối đã đóng") }))).toBe("Error: kết nối đã đóng");
  expect(cleanMessage(new Error(query))).toBe("Error: Failed query");
  expect(cleanMessage({ la: 1 })).toBe("không rõ");
  expect(cleanMessage("x".repeat(9999)).length).toBe(300);
});

test("các lần lỗi chỉ khác nhau con số thì gom chung", async () => {
  const add = vi.fn<(key: string, report: ErrorReport) => Promise<void>>(async () => {});
  for (const port of [51234, 51999]) await recordError({ add }, { source: "server", task: "Lưu tin", error: new Error(`mất cổng ${port}`) });
  await recordError({ add }, { source: "browser", task: "Lưu tin", error: "mất cổng 51234" });
  const keys = add.mock.calls.map(([key]) => key);
  expect(keys[0]).toBe(keys[1]);
  expect(keys[2]).not.toBe(keys[0]);
});

test("chỉ admin xóa được lỗi khỏi danh sách", async () => {
  const remove = vi.fn(async () => true);
  expect(await resolveError({ remove }, null, "a")).toBe("sign_in");
  expect(await resolveError({ remove }, { role: "landlord" }, "a")).toBe("wrong_role");
  expect(remove).not.toHaveBeenCalled();
  expect(await resolveError({ remove }, { role: "admin" }, "a")).toBe("resolved");
});

test("trình duyệt chỉ gửi vài lỗi đầu, bỏ qua lỗi của máy chủ và của tiện ích", () => {
  const handlers: Record<string, (event: unknown) => void> = {};
  const sendBeacon = vi.fn((_url: string, _body: string) => true);
  sendErrors({ addEventListener: ((name: string, handler: (event: unknown) => void) => { handlers[name] = handler; }) as never, location: { pathname: "/phong/1" } as Location, navigator: { sendBeacon: sendBeacon as never } });
  handlers.error!({ error: null });
  handlers.error!({ error: Object.assign(new Error("máy chủ"), { digest: "1" }) });
  expect(sendBeacon).not.toHaveBeenCalled();
  for (let i = 0; i < 9; i++) handlers.unhandledrejection!({ reason: new TypeError("hỏng") });
  expect(sendBeacon).toHaveBeenCalledTimes(3);
  expect(JSON.parse(sendBeacon.mock.calls[0]![1])).toEqual({ message: "TypeError: hỏng", path: "/phong/1" });
});
