import { execFileSync } from "node:child_process";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { env, PORTS } from "./env";

const PASSWORD = "mat-khau-chi-de-test";
const run = Date.now().toString(36);
const TITLE = `Phòng có gác gần chợ ${run}`;
const PHONE = "0901234567";

/** Mỗi người một trình duyệt riêng. Có lỗi JavaScript hoặc trình duyệt chặn nội dung thì ghi vào `problems`. */
async function person(browser: Browser, problems: string[]): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => { if (/Content Security Policy|hydrat/i.test(message.text())) problems.push(message.text()); });
  // Không tải bản đồ thật khi chạy test.
  await page.route(/tile\.openstreetmap\.org/, (route) => route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }));
  return page;
}

/** Liên kết trong thư mới nhất gửi tới địa chỉ này. Nội dung thư được mã hóa kiểu quoted-printable hoặc base64. */
async function linkFromMail(page: Page, email: string): Promise<string> {
  let link = "";
  await expect.poll(async () => {
    const mails: string[] = await (await page.request.get(`http://127.0.0.1:${PORTS.images}/thu`)).json();
    const mail = mails.findLast((text) => text.includes(`To: ${email}`)) ?? "";
    const [head = "", ...body] = mail.split("\n\n");
    const text = /base64/i.test(head) ? Buffer.from(body.join(""), "base64").toString() : body.join("\n\n").replace(/=\n/g, "").replace(/=3D/g, "=");
    return (link = text.match(/http:\/\/localhost:\S+/)?.[0] ?? "");
  }).not.toBe("");
  return link;
}

async function signUp(page: Page, role: "Chủ trọ" | "Người thuê", name: string): Promise<string> {
  const email = `${name}-${run}@example.com`;
  await page.goto("/dang-ky");
  await page.getByLabel(role).check();
  await page.getByLabel("Họ tên").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu").fill(PASSWORD);
  await page.getByRole("button", { name: "Đăng ký" }).click();
  await expect(page.getByRole("heading", { name: "Đã tạo tài khoản" })).toBeVisible();
  await page.goto(await linkFromMail(page, email));
  await page.locator("main").getByRole("button").click();
  await expect(page.locator("main")).toContainText(/đã được xác nhận|Đã xác nhận/i);
  return email;
}

async function signIn(page: Page, email: string) {
  await page.goto("/dang-nhap");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu").fill(PASSWORD);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await page.waitForURL((url) => url.pathname !== "/dang-nhap");
}

const noOverflow = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth), page.url()).toBeLessThanOrEqual(360);

test("chủ trọ đăng tin, admin duyệt, người thuê tìm thấy và gọi được", async ({ browser }) => {
  const problems: string[] = [];
  const [landlord, admin, renter] = await Promise.all([1, 2, 3].map(() => person(browser, problems))) as [Page, Page, Page];

  await test.step("chủ trọ đăng ký và thêm số điện thoại", async () => {
    await signIn(landlord, await signUp(landlord, "Chủ trọ", "co-hanh"));
    await landlord.goto("/tai-khoan");
    await landlord.getByLabel("Số điện thoại").fill(PHONE);
    await landlord.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(landlord.getByText("Đã lưu.")).toBeVisible();
    await expect(landlord.getByRole("heading", { name: "Xác thực số điện thoại" })).toBeVisible();
    await noOverflow(landlord);
  });

  await test.step("chủ trọ soạn tin và gửi duyệt", async () => {
    await landlord.goto("/tin-cua-toi/dang-tin");
    const field = (name: string) => landlord.locator(`form [name="${name}"]`);
    await field("title").fill(TITLE);
    await test.step("đang gõ dở mà bấm link khác thì được hỏi lại", async () => {
      let question = "";
      landlord.once("dialog", (dialog) => { question = dialog.message(); void dialog.dismiss(); });
      await landlord.getByRole("link", { name: "Về Tin của tôi" }).click();
      expect(question).toContain("chưa lưu");
      await expect(field("title")).toHaveValue(TITLE);
    });
    await field("roomType").selectOption("room");
    await field("areaSqm").fill("20");
    await field("maxOccupants").fill("2");
    await field("description").fill(`Phòng thoáng, có cửa sổ và gác, giờ giấc tự do, gần chợ và trạm xe buýt. ${"dai".repeat(40)}`);
    await field("monthlyRent").fill("3500000");
    await field("electricityUnit").selectOption("per_kwh");
    await field("electricityAmount").fill("3500");
    await field("waterUnit").selectOption("mien_phi");
    await field("ward").selectOption("Phường Diên Hồng");
    await landlord.locator('form select[name="street"]').selectOption("Lý Thường Kiệt");
    const photo = await landlord.evaluate(async () => {
      const canvas = Object.assign(document.createElement("canvas"), { width: 800, height: 600 });
      canvas.getContext("2d")!.fillRect(0, 0, 400, 300);
      return canvas.toDataURL("image/jpeg").split(",")[1]!;
    });
    await landlord.locator('input[type="file"]').setInputFiles([1, 2, 3].map((n) => ({ name: `${n}.jpg`, mimeType: "image/jpeg", buffer: Buffer.from(photo, "base64") })));
    await expect(landlord.locator('input[name="images"]')).toHaveCount(3);
    await landlord.getByRole("button", { name: "Xem trước và gửi" }).click();
    await expect(landlord.getByRole("heading", { name: "Xem trước tin" })).toBeVisible();
    await noOverflow(landlord);
    await landlord.getByRole("button", { name: "Gửi duyệt" }).click();
    await landlord.waitForURL(/tin-cua-toi\?da_gui=1/);
  });

  await test.step("chưa duyệt thì người thuê chưa thấy", async () => {
    await renter.goto("/?khu_vuc=Phường Diên Hồng");
    await expect(renter.locator('main a[href^="/phong/"]').first()).toBeVisible();
    await expect(renter.getByText(TITLE)).toHaveCount(0);
  });

  await test.step("admin duyệt tin và xác thực số", async () => {
    const email = await signUp(admin, "Người thuê", "quan-tri");
    execFileSync("npm", ["run", "-s", "admin:grant", "--", email], { env: { ...process.env, ...env } });
    await signIn(admin, email);
    await admin.goto("/duyet-tin");
    await admin.getByRole("link", { name: TITLE }).click();
    await admin.getByRole("button", { name: "Duyệt tin" }).click();
    await admin.waitForURL((url) => url.pathname === "/duyet-tin");
    await admin.goto(`/nguoi-dung?tim=co-hanh-${run}`);
    await noOverflow(admin);
    await admin.getByRole("button", { name: "Xác thực số co-hanh" }).click();
    await expect(admin.getByText("(đã xác thực)")).toBeVisible();
    for (const [path, title] of [["/tong-quan", "Tổng quan"], ["/tinh-trang", "Tình trạng hệ thống"], ["/loi-he-thong", "Lỗi hệ thống"]] as const) {
      await admin.goto(path);
      await expect(admin.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await noOverflow(admin);
    }
    await admin.goto("/tinh-trang");
    await expect(admin.getByText("Mọi phần đang hoạt động.")).toBeVisible();
  });

  await test.step("người thuê lọc theo khu vực, mở tin, thấy số điện thoại", async () => {
    await renter.goto("/");
    await renter.locator('select[name="khu_vuc"]').selectOption("Phường Diên Hồng");
    await renter.waitForURL((url) => url.searchParams.get("khu_vuc") === "Phường Diên Hồng");
    await renter.getByRole("link", { name: TITLE }).first().click();
    await expect(renter.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
    // Mở phòng từ giữa danh sách vẫn phải thấy đầu trang.
    await expect.poll(() => renter.evaluate(() => scrollY)).toBe(0);
    await expect(renter.getByRole("link", { name: /^Gọi/ })).toHaveAttribute("href", `tel:+84${PHONE.slice(1)}`);
    await expect(renter.getByText("đã xác thực đây đúng là số của chủ trọ")).toBeVisible();
    const photo = renter.locator("main button img").first();
    await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    await noOverflow(renter);
  });

  await test.step("chủ trọ ẩn tin từ menu Thêm rồi hiện lại", async () => {
    await landlord.goto("/tin-cua-toi");
    const more = landlord.getByLabel(`Thêm việc khác với tin ${TITLE}`);
    await more.click();
    await noOverflow(landlord);
    await landlord.getByRole("button", { name: `Ẩn tin ${TITLE}` }).click();
    await expect(landlord.getByText("Đã ẩn", { exact: true })).toBeVisible();
    await expect(landlord.getByRole("button", { name: `Xóa ${TITLE}` })).toBeHidden();
    await landlord.getByRole("button", { name: `Hiện lại ${TITLE}` }).click();
    await expect(landlord.getByText("Đang hiển thị", { exact: true })).toBeVisible();
  });

  expect(problems).toEqual([]);
});

test("mỗi lần mở trang có một mã riêng cho script", async ({ page }) => {
  const nonces = [];
  for (let i = 0; i < 2; i++) {
    const response = (await page.goto("/"))!;
    const nonce = response.headers()["content-security-policy"]!.match(/'nonce-([^']+)'/)![1]!;
    const scripts = (await response.text()).match(/<script(?![^>]*ld\+json)[^>]*>/g)!;
    expect(scripts.filter((tag) => !tag.includes(nonce))).toEqual([]);
    nonces.push(nonce);
  }
  expect(nonces[0]).not.toBe(nonces[1]);
});

test("người đã đăng nhập vẫn không sửa được tin của người khác, kể cả khi mở thẳng địa chỉ", async ({ browser }) => {
  const page = await person(browser, []);
  await signIn(page, await signUp(page, "Chủ trọ", "nguoi-la"));
  await page.goto("/");
  const id = (await page.locator('main a[href^="/phong/"]').first().getAttribute("href"))!.split("/").at(-1)!;
  for (const path of [`/tin-cua-toi/${id}`, `/tin-cua-toi/${id}/sua`, `/tin-cua-toi/${id}/vi-tri`]) {
    await page.goto(path);
    await expect(page.locator("main form")).toHaveCount(0);
    await expect(page.locator("main")).toContainText(/Không tìm thấy|không tồn tại/i);
  }
  await page.goto("/duyet-tin");
  await expect(page).toHaveURL(/khong-co-quyen/);
});
