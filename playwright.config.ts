import { defineConfig } from "@playwright/test";
import { env, PORTS } from "./e2e/env";

// Cần `npm run build` trước, và một cơ sở dữ liệu trống ở E2E_DATABASE_URL.
export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  // Đo tốc độ thì không được chạy cùng lúc với việc khác.
  workers: 1,
  forbidOnly: !!process.env.CI,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: {
    baseURL: env.APP_URL, channel: "chrome", viewport: { width: 360, height: 740 }, locale: "vi-VN", serviceWorkers: "block",
    actionTimeout: 10_000, trace: "off", screenshot: "off",
  },
  webServer: [
    { command: "npx tsx e2e/fake-services.ts", port: PORTS.images },
    { command: `npx next start -p ${PORTS.web}`, port: PORTS.web, env },
  ],
});
