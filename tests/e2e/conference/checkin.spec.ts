import { expect, test } from "playwright/test";
import { eventId, openOffice } from "./office";

test("D01/D03/D09/D11 • retry same scan, detect duplicate and undo this gate", async ({ page }, testInfo) => {
  await openOffice(page, "/events/v2/" + eventId + "/check-in");
  const input = page.getByLabel("สแกน QR หรือระบุรหัสบัตร");
  await expect(input).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("gate.png"), mask: [input] });
  const code = process.env.CONFERENCE_E2E_CODE ?? "REG-E2E-TEST";
  const attempts: string[] = [];
  await page.route("**/checkins", async route => {
    attempts.push(route.request().postDataJSON().clientScanId);
    if (attempts.length === 1) return route.abort("failed");
    return route.continue();
  });
  await input.fill(code);
  await input.press("Enter");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("ยังไม่ยืนยัน");
  await page.getByRole("button", { name: "ลองยืนยันรายการเดิม" }).click();
  await expect(page.getByRole("status")).toContainText(/เช็กอินสำเร็จ|เช็กอินแล้ว/);
  expect(attempts[0]).toEqual(attempts[1]);
  await input.fill(code);
  await input.press("Enter");
  await expect(page.getByRole("status")).toContainText("เช็กอินแล้ว");
  expect(attempts[2]).not.toEqual(attempts[0]);
  await page.locator("summary").filter({ hasText: "ย้อนการเช็กอิน" }).click();
  await page.getByLabel("เหตุผลในการย้อน").fill("ทดสอบเฉพาะฐานจำลอง");
  await page.getByRole("button", { name: "ยืนยันย้อนเฉพาะรายการนี้" }).click();
  await expect(page.getByRole("status")).toContainText("ย้อนการเช็กอินที่");
  await page.getByLabel("ชื่อ อีเมล หรือรหัสทะเบียน").fill("Gate Tester");
  await page.getByRole("button", { name: "ค้นหาผู้เข้าร่วม" }).click();
  await expect(page.getByText(/g\*\*\*@example.org/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("D11 • changing checkpoint discards a delayed lookup and preserves keyboard access", async ({ page }) => {
  await openOffice(page, "/events/v2/" + eventId + "/check-in");
  const select = page.getByRole("combobox", { name: "จุดตรวจ" });
  await expect(select).toBeVisible();
  const value = await select.inputValue();
  const search = page.getByLabel("ชื่อ อีเมล หรือรหัสทะเบียน");
  let release!: () => void;
  const wait = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/checkin-lookups", async route => {
    const response = await route.fetch();
    await wait;
    await route.fulfill({ response });
  });
  const request = page.waitForRequest("**/checkin-lookups");
  await search.fill("Gate Tester");
  await search.press("Enter");
  await request;
  await select.selectOption("");
  await select.selectOption(value);
  const late = page.waitForResponse("**/checkin-lookups");
  release();
  await (await late).finished();
  await expect(search).toHaveValue("");
  await expect(page.getByText(/g\*\*\*@example.org/)).toHaveCount(0);
  await page.setViewportSize({width:683,height:450});
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const ratios = await page.locator("main h2, main button:enabled, main label").evaluateAll(elements => {
    function luminance(rgb: string) {
      const [r,g,b] = rgb.match(/\d+/g)!.slice(0,3).map(s => Number(s) / 255)
        .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    return elements.map(element => {
      const text = luminance(getComputedStyle(element).color);
      let parent = element;
      while (getComputedStyle(parent).backgroundColor === "rgba(0, 0, 0, 0)" && parent.parentElement) parent = parent.parentElement;
      const background = luminance(getComputedStyle(parent).backgroundColor);
      return (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05);
    });
  });
  expect(ratios.length).toBeGreaterThan(2);
  expect(Math.min(...ratios)).toBeGreaterThanOrEqual(4.5);
});
