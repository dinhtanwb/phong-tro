import { createServer } from "node:http";
import { createServer as createTcpServer } from "node:net";
import { PORTS } from "./env";

// Hộp thư và nơi lưu ảnh giả, để test chạy trọn luồng mà không gửi thư hay tải ảnh đi đâu.
const mails: string[] = [];
const files = new Map<string, { body: Buffer; type: string }>();

createTcpServer((socket) => {
  let pending = "";
  let mail: string[] | null = null;
  const reply = (line: string) => socket.write(`${line}\r\n`);
  socket.on("error", () => {});
  reply("220 test");
  socket.on("data", (chunk) => {
    pending += chunk.toString("utf8");
    for (let end = pending.indexOf("\r\n"); end >= 0; end = pending.indexOf("\r\n")) {
      const line = pending.slice(0, end);
      pending = pending.slice(end + 2);
      if (mail) {
        if (line !== ".") { mail.push(line); continue; }
        mails.push(mail.join("\n"));
        mail = null;
        reply("250 ok");
      } else if (/^data/i.test(line)) {
        mail = [];
        reply("354 ok");
      } else if (/^quit/i.test(line)) {
        reply("221 ok");
        socket.end();
      } else reply("250 ok");
    }
  });
}).listen(PORTS.mail, "127.0.0.1");

createServer((request, response) => {
  const path = request.url!.split("?")[0]!;
  if (path === "/thu") { response.end(JSON.stringify(mails)); return; }
  const chunks: Buffer[] = [];
  request.on("data", (chunk: Buffer) => chunks.push(chunk));
  request.on("end", () => {
    if (request.method === "PUT") {
      files.set(path, { body: Buffer.concat(chunks), type: request.headers["content-type"] ?? "" });
      response.end();
    } else if (request.method === "DELETE") {
      files.delete(path);
      response.writeHead(204).end();
    } else {
      const file = files.get(path);
      if (file) response.setHeader("Content-Type", file.type);
      response.writeHead(file ? 200 : 404).end(file?.body);
    }
  });
}).listen(PORTS.images, "127.0.0.1");
