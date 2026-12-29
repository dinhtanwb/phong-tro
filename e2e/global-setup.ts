import { execFileSync } from "node:child_process";
import { env } from "./env";

/** Tạo bảng và phòng minh họa trong cơ sở dữ liệu test. Chạy lại nhiều lần được. */
export default function setup() {
  for (const script of ["db:migrate", "db:seed"]) execFileSync("npm", ["run", "-s", script], { env: { ...process.env, ...env }, stdio: "inherit" });
}
