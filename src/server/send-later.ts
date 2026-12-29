import "server-only";
import { after } from "next/server";

/** Gửi thư sau khi đã trả lời người dùng. Gửi lỗi thì chỉ ghi log: việc chính đã lưu xong, không được báo là thất bại. */
export function sendLater(send: () => Promise<void>) {
  after(async () => {
    try {
      await send();
    } catch (error) {
      console.error("Gửi thư báo chủ trọ lỗi:", error instanceof Error ? error.message : "không rõ");
    }
  });
}
