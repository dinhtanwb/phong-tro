import { expect, test } from "vitest";
import { checkHealth } from "@/core/ops/health";

test("một phần hỏng hoặc treo không ảnh hưởng phần khác", async () => {
  const checks = await checkHealth([
    { name: "tot", run: async () => {} },
    { name: "hong", run: () => { throw new Error("sai mật khẩu của lan@example.com"); } },
    { name: "treo", run: () => new Promise(() => {}) },
  ], 20);
  expect(checks.map(({ name, isOk }) => [name, isOk])).toEqual([["tot", true], ["hong", false], ["treo", false]]);
  expect(checks[0]!.reason).toBe("");
  expect(checks[1]!.reason).toBe("Error: sai mật khẩu của [email]");
  expect(checks[2]!.reason).toContain("Không trả lời");
});
