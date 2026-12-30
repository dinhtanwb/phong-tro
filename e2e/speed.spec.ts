import { expect, test, type Page } from "@playwright/test";

/**
 * Mức trần cho mỗi trang, trên điện thoại tầm trung với mạng 4G chậm (cùng cách giả lập với Lighthouse).
 * Vượt thì tìm xem vừa thêm gì làm trang nặng, đừng vội nâng số.
 */
const PAGES = [
  { name: "trang tìm phòng", path: "/", maxScriptKb: 180 },
  { name: "bản đồ", path: "/?truong=hcmut&ban_kinh=1&xem=ban_do", maxScriptKb: 225 },
  { name: "trang của phường", path: "/khu-vuc/phuong-dien-hong", maxScriptKb: 205 },
  { name: "chi tiết phòng", path: "phong", maxScriptKb: 240 },
];
const MAX_LCP_MS = 2_500;
const MAX_CLS = 0.1;

async function measure(page: Page, path: string) {
  const client = await page.context().newCDPSession(page);
  await client.send("Network.enable");
  await client.send("Network.setCacheDisabled", { cacheDisabled: true });
  await client.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 });
  await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const types = new Map<string, string>();
  let scriptBytes = 0;
  client.on("Network.responseReceived", ({ requestId, type }) => types.set(requestId, type));
  client.on("Network.loadingFinished", ({ requestId, encodedDataLength }) => { if (types.get(requestId) === "Script") scriptBytes += encodedDataLength; });
  await page.addInitScript(() => {
    const seen = { lcp: 0, cls: 0 };
    Object.assign(window, { seen });
    new PerformanceObserver((list) => { seen.lcp = list.getEntries().at(-1)!.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!entry.hadRecentInput) seen.cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(path, { waitUntil: "networkidle" });
  const { lcp, cls } = await page.evaluate(() => (window as unknown as { seen: { lcp: number; cls: number } }).seen);
  return { lcp: Math.round(lcp), cls: Number(cls.toFixed(3)), scriptKb: Math.round(scriptBytes / 1024) };
}

for (const { name, path, maxScriptKb } of PAGES) {
  test(`tốc độ: ${name}`, async ({ browser, page, request }) => {
    const target = path === "phong" ? await firstListing(page) : path;
    await request.get(target);
    const runs: Awaited<ReturnType<typeof measure>>[] = [];
    for (let i = 0; i < 3; i++) {
      const context = await browser.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: "block" });
      const fresh = await context.newPage();
      await fresh.route(/tile\.openstreetmap\.org/, (route) => route.abort());
      runs.push(await measure(fresh, target));
      await context.close();
    }
    // Lấy lần ở giữa, để một lần máy bận không làm hỏng kết quả.
    const middle = (key: "lcp" | "cls" | "scriptKb") => runs.map((run) => run[key]).toSorted((a, b) => a - b)[1]!;
    const result = { lcp: middle("lcp"), cls: middle("cls"), scriptKb: middle("scriptKb") };
    console.log(`${name}: LCP ${result.lcp} ms, CLS ${result.cls}, JavaScript ${result.scriptKb} KB`);
    expect(result.lcp).toBeGreaterThan(0);
    expect.soft(result.lcp, "LCP (ms)").toBeLessThanOrEqual(MAX_LCP_MS);
    expect.soft(result.cls, "CLS").toBeLessThanOrEqual(MAX_CLS);
    expect.soft(result.scriptKb, "JavaScript (KB)").toBeLessThanOrEqual(maxScriptKb);
  });
}

async function firstListing(page: Page): Promise<string> {
  await page.goto("/");
  return (await page.locator('main a[href^="/phong/"]').first().getAttribute("href"))!;
}
