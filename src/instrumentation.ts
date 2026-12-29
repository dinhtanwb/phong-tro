import type { Instrumentation } from "next";

/** Lỗi không ai bắt, ví dụ dựng trang bị hỏng. Next.js đã tự ghi vào log của máy chủ. */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, { routePath }) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { saveError } = await import("./server/report-error");
  await saveError("server", `Mở ${routePath}`, error);
};
