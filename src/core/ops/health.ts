import { cleanMessage } from "./errors";

/** Một phần mà web phụ thuộc vào. `run` ném lỗi nghĩa là phần đó đang hỏng. */
export type HealthProbe<Name extends string = string> = { name: Name; run: () => Promise<unknown> | unknown };

export type HealthCheck<Name extends string = string> = { name: Name; ms: number; isOk: boolean; /** Trống khi chạy tốt. Đã bỏ thông tin cá nhân. */ reason: string };

/** Quá mức này thì người dùng cũng đã coi là hỏng. */
const TIMEOUT_MS = 8_000;

/** Kiểm tra mọi phần cùng lúc. Một phần hỏng hoặc treo không ảnh hưởng phần khác. */
export function checkHealth<Name extends string>(probes: readonly HealthProbe<Name>[], timeoutMs = TIMEOUT_MS): Promise<HealthCheck<Name>[]> {
  return Promise.all(probes.map(async ({ name, run }) => {
    const start = performance.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let reason = "";
    try {
      const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`Không trả lời sau ${timeoutMs / 1000} giây`)), timeoutMs); });
      await Promise.race([(async () => run())(), timeout]);
    } catch (error) {
      reason = cleanMessage(error);
    } finally {
      clearTimeout(timer);
    }
    return { name, ms: Math.round(performance.now() - start), isOk: reason === "", reason };
  }));
}
