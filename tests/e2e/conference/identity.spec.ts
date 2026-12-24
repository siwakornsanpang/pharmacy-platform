import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { expect, test, type Page } from "playwright/test";
import { assertTestDatabase, web } from "./targets";
import { eventId } from "./office";

const detail = "/meeting/" + eventId;
const inbox = new Map<string, string>();
const mailbox = createServer(async (request, response) => {
  if (request.method !== "POST") return response.writeHead(405).end();
  try {
    let raw = "";
    for await (const chunk of request) raw += chunk;
    const mail = JSON.parse(raw);
    const code = mail.text.match(/\d{6}/)?.[0];
    if (code && mail.to.endsWith("@example.org")) inbox.set(mail.to, code);
    response.writeHead(204).end();
  } catch {
    response.writeHead(400).end();
  }
});

test.beforeAll(async () => {
  assertTestDatabase();
  await new Promise<void>((resolve, reject) => mailbox.once("error", reject).listen(18081, "127.0.0.1", resolve));
});
test.afterAll(async () => {
  inbox.clear();
  mailbox.close();
});
test.beforeEach(async ({ page }) => {
  const event = await page.request.get(web + "/api/conference/public/events/" + eventId);
  expect(await event.json()).toMatchObject({ code: "CENTRAL-TEST", writerMode: "central" });
  await page.route(/^https?:\/\//, (route) =>
    new URL(route.request().url()).origin === web ? route.continue() : route.abort(),
  );
});

async function pay(page: Page) {
  await page.getByRole("button", { name: "ตรวจสอบราคาและที่นั่ง" }).click();
  await page.getByRole("button", { name: "ยืนยันและไปชำระเงิน" }).click();
  await expect(page.getByRole("heading", { name: "ชำระเงิน", exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "ดำเนินการชำระเงิน" }).click();
  await page.getByRole("button", { name: "จำลองชำระสำเร็จ" }).click();
  await expect(page.getByRole("heading", { name: "ลงทะเบียนสำเร็จ" })).toBeVisible();
  await expect(page.getByRole("img", { name: "QR สำหรับเข้างาน" })).toHaveCount(1);
}

test("G01 G07 O01 · verify an email, pay once and reopen one QR without the order URL", async ({ page }, info) => {
  const email = "guest-" + randomUUID() + "@example.org";
  await page.goto(detail);
  await page.getByRole("link", { name: "ลงทะเบียนด้วยอีเมล" }).click();
  await page.getByLabel("อีเมล", { exact: true }).fill(email);
  await page.getByRole("button", { name: "ส่งรหัสยืนยัน" }).click();
  const input = page.getByLabel("รหัสยืนยัน 6 หลัก");
  await expect(input).toBeVisible();
  await expect(page.getByRole("button", { name: /ส่งรหัสอีกครั้ง/ })).toBeDisabled();
  await expect.poll(() => inbox.has(email)).toBe(true);
  const code = inbox.get(email)!;
  inbox.delete(email);
  const evidence = info.outputPath("G01.png");
  await page.screenshot({ path: evidence, mask: [input] });
  await info.attach("G01", { path: evidence, contentType: "image/png" });
  expect(
    await page
      .locator("main")
      .last()
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await input.fill(code === "000000" ? "111111" : "000000");
  await page.getByRole("button", { name: "ยืนยันรหัส" }).click();
  await expect(page.getByText(/รหัสไม่ถูกต้อง/)).toBeVisible();
  await input.fill(code);
  await page.getByRole("button", { name: "ยืนยันรหัส" }).click();
  await page.getByLabel("ชื่อ", { exact: true }).fill("ทดสอบ");
  await page.getByLabel("นามสกุล", { exact: true }).fill("ผู้เข้าร่วม");
  await page.getByRole("button", { name: "บันทึกและเลือกบัตร" }).click();
  await expect(page.getByRole("heading", { name: "เลือกบัตร" })).toBeVisible();
  await expect(page.getByText(/100\.00/)).toBeVisible();
  await pay(page);
  const codeLocator = page.getByTestId("registration-code");
  const first = await codeLocator.textContent();
  await page.goto(detail);
  await page.getByRole("link", { name: "ดูบัตรหรือซื้อเพิ่ม" }).click();
  await expect(codeLocator).toBeVisible();
  expect((await codeLocator.textContent()) === first).toBe(true);
  await page.getByRole("button", { name: "เปลี่ยนผู้เข้าร่วม" }).click();
  await expect(codeLocator).toHaveCount(0);
});

test("G03 · Pharmacy verification grants the member price and retains the same pass", async ({ page }, info) => {
  const url = web + "/api/auth/pharmacy/login";
  const challenge = await page.request.post(url, {
    data: {
      license: info.project.name === "mobile" ? "44444" : info.project.name === "desktop" ? "11111" : "33333",
      password: "12345",
    },
  });
  const verified = await page.request.post(url, {
    data: { challengeId: (await challenge.json()).challengeId, otp: "111222" },
  });
  expect(verified.ok()).toBe(true);
  await page.goto(detail + "/checkout?channel=member");
  await expect(page.getByRole("heading", { name: "เลือกบัตร" })).toBeVisible();
  const existing = page.getByRole("link", { name: /มีบัตรหลักแล้ว/ });
  if (await existing.isVisible()) {
    await existing.click();
    await expect(page.getByRole("img", { name: "QR สำหรับเข้างาน" })).toHaveCount(1);
    return;
  }
  await expect(page.getByText(/80\.00/)).toBeVisible();
  await pay(page);
});
