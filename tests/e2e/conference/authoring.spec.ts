import { expect, test } from "playwright/test";
import { randomUUID } from "node:crypto";
import { openOffice } from "./office";
import { api } from "./targets";

test("A01–A07 • resume a draft and publish three days, two groups, no sessions", async ({ page }, testInfo) => {
  await openOffice(page, "/events/new");
  const next = page.getByRole("button", { name: "บันทึกและไปต่อ" });
  const code = "E2E-" + randomUUID().slice(0, 10);
  await page.locator("#code").fill(code);
  await page.getByLabel("ชื่องานภาษาไทย").fill("ประชุมวิชาการทดสอบ " + code);
  await next.click();
  await expect(page).toHaveURL(/\/events\/v2\/[\w-]+\/setup$/);
  const id = page.url().split("/").at(-2)!;
  await page.reload();
  await expect(page.getByRole("heading", { name: "วันและเวลา" })).toBeVisible();
  await page.getByRole("button", { name: "ย้อนกลับ" }).click();
  await expect(page.locator("#code")).toHaveValue(code.toUpperCase());
  await page.getByLabel("สถานที่จัดงาน").fill("ห้องประชุมทดสอบ");
  await page.getByLabel("ลิงก์ภาพตัวอย่าง").fill("https://example.org/thumbnail.png");
  await page.getByLabel("ลิงก์ภาพปก").fill("https://example.org/cover.png");
  await next.click();
  const date = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
  await page.getByLabel("วันแรก", { exact: true }).fill(date(30));
  await page.getByLabel("วันสุดท้าย").fill(date(32));
  await page.getByRole("button", { name: "เพิ่มวันจัดงาน" }).click();
  await expect(page.getByLabel("เปิดประตู")).toHaveCount(3);
  await page.screenshot({ path: testInfo.outputPath("days.png"), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await next.click();
  await page.getByRole("button", { name: "เพิ่มหัวข้อ" }).click();
  await page.getByLabel("หัวข้อ", { exact: true }).fill("การดูแลผู้เข้าร่วม");
  await next.click();
  await page.locator("#quota").fill("300");
  for (const amount of ["1800", "2000"]) {
    await page.getByRole("button", { name: "เพิ่มราคา", exact: true }).click();
    await page.getByLabel("ราคา (บาท)", { exact: true }).last().fill(amount);
  }
  await next.click();
  await expect(page.getByText(/3 วัน · 1 หัวข้อ · 0 รอบกิจกรรม/)).toBeVisible();
  await page.getByRole("button", { name: "ตรวจและจำลองราคา" }).click();
  const publish = page.getByRole("button", { name: "เผยแพร่งาน", exact: true });
  await expect(publish).toBeDisabled();
  await page.getByLabel("รับทราบข้อควรระวังทั้งหมด").check();
  await publish.click();
  await expect(page.getByRole("link", { name: "ดูหน้าผู้ซื้อ" })).toBeVisible();
  const result = await page.request.get(api + "/api/v1/public/events/" + id);
  expect(result.ok()).toBeTruthy();
});
