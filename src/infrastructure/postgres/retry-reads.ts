/** Kết nối đứt giữa chừng hoặc máy chủ dữ liệu vừa khởi động lại: kết nối mới thường dùng được ngay. */
const LOST_CONNECTION = new Set(["CONNECTION_CLOSED", "CONNECTION_DESTROYED", "ECONNRESET", "ECONNREFUSED", "EPIPE", "57P01", "57P03", "08000", "08003", "08006"]);

/** Drizzle bọc lỗi gốc trong `cause`. */
export function isLostConnection(error: unknown): boolean {
  for (let current = error; current instanceof Error; current = current.cause) {
    if ("code" in current && LOST_CONNECTION.has(String(current.code))) return true;
  }
  return false;
}

/** Đọc lại một lần khi mất kết nối. Chỉ dùng cho phần chỉ đọc: lệnh ghi mà chạy lại thì có thể ghi hai lần. */
export function retryReads<T extends object>(reads: T, delayMs = 250): T {
  return new Proxy(reads, {
    get(target, key, receiver) {
      const read: unknown = Reflect.get(target, key, receiver);
      if (typeof read !== "function") return read;
      return async (...args: unknown[]) => {
        try {
          return await read.apply(target, args);
        } catch (error) {
          if (!isLostConnection(error)) throw error;
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          return await read.apply(target, args);
        }
      };
    },
  });
}
