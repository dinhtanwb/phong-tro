import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import type { ErrorLog, ErrorReport, ErrorSource } from "./ports";

const MAX_TASK = 100;
const MAX_MESSAGE = 300;

/** Lỗi gốc nằm sâu nhất. Lớp bọc bên ngoài của Drizzle chép cả dữ liệu người dùng vào câu báo lỗi. */
function rootMessage(error: unknown): string {
  let current = error;
  for (let depth = 0; depth < 5 && current instanceof Error && current.cause instanceof Error; depth++) current = current.cause;
  const text = current instanceof Error ? `${current.name}: ${current.message}` : typeof current === "string" ? current : "không rõ";
  return text.replace(/Failed query:[\s\S]*/, "Failed query");
}

/** Bỏ mọi thứ có thể là của một người: email, số điện thoại, mã, địa chỉ kèm mã bí mật. */
export function cleanMessage(error: unknown): string {
  return rootMessage(error)
    .replace(/[^\s"'<>()=,;]+@[^\s"'<>()=,;]+/g, "[email]")
    .replace(/([?#])[^\s"')]+/g, "$1…")
    .replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi, "[id]")
    .replace(/(?=[\w-]*\d)[\w-]{24,}/g, "[mã]")
    .replace(/\+?\d[\d .-]{7,}\d/g, "[số]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_MESSAGE) || "không rõ";
}

const cleanTask = (task: string) => cleanMessage(task).slice(0, MAX_TASK);

/** Số trong câu báo lỗi thay đổi mỗi lần, ví dụ cổng kết nối, nên không tính khi gom. */
const keyOf = ({ source, task, message }: ErrorReport) => `${source}|${task}|${message}`.replace(/\d+/g, "#");

export function recordError(log: Pick<ErrorLog, "add">, { source, task, error }: { source: ErrorSource; task: string; error: unknown }): Promise<void> {
  const report = { source, task: cleanTask(task), message: cleanMessage(error) };
  return log.add(keyOf(report), report);
}

export async function resolveError(
  log: Pick<ErrorLog, "remove">, actor: Pick<CurrentUser, "role"> | null, key: string,
): Promise<"resolved" | "not_found" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, ["admin"]);
  if (access !== "ok") return access;
  return (await log.remove(key)) ? "resolved" : "not_found";
}
