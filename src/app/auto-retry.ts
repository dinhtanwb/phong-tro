const DELAYS_MS = [2_000, 5_000, 15_000];
/** Lỗi cách nhau lâu hơn mức này là sự cố mới, đếm lại từ đầu. */
const NEW_INCIDENT_MS = 60_000;

export type Failures = { count: number; at: number };
export const NO_FAILURES: Failures = { count: 0, at: 0 };

export const addFailure = (previous: Failures, now: number): Failures => ({ count: now - previous.at > NEW_INCIDENT_MS ? 1 : previous.count + 1, at: now });

/** Chờ bao lâu rồi tự thử lại. null là thôi, để không dồn thêm yêu cầu vào máy chủ đang gặp sự cố. */
export const retryDelay = ({ count }: Failures): number | null => DELAYS_MS[count - 1] ?? null;
