import { expect, test } from "playwright/test";
import { eventId, openOffice } from "./office";

test("report totals match CSV, link to roster and order history", async ({ page }) => {
  await openOffice(page, "/events/v2/" + eventId + "/reports");
  const value = (name: string) => page.getByRole("row").filter({ hasText: name }).locator("td").last().innerText();
  const href = await page.getByRole("link", { name: "ดาวน์โหลด CSV" }).getAttribute("href");
  const csv = await page.request.get(new URL(href!, page.url()).href);
  expect(csv.ok()).toBeTruthy();
  const rows = await csv.text();
  expect(rows).toContain('"people","","' + await value("ผู้ลงทะเบียนไม่ซ้ำ") + '"');
  expect(rows).toContain('"tickets","","' + await value("ตั๋วทั้งหมด") + '"');
  await page.getByRole("link", { name: /ดูรายการ ตั๋วหลัก/ }).click();
  await expect(page).toHaveURL(/registrations\?filter=primary$/);
  await expect(page.getByText(/แสดงเฉพาะ ตั๋วหลัก/)).toBeVisible();
  await expect(page.getByText("1 ใบ", { exact: true }).first()).toBeVisible();
  await page.getByRole("link", { name: "รายงาน", exact: true }).click();
  await page.getByRole("link", { name: /ดูรายการ คำสั่งซื้อรอชำระ/ }).click();
  await expect(page.getByText(/แสดงเฉพาะ คำสั่งซื้อรอชำระ/)).toBeVisible();
  await page.getByRole("link", { name: "รายงาน", exact: true }).click();
  await page.getByRole("link", { name: "ดูทะเบียนผู้เข้าร่วม" }).click();
  await page.getByLabel("ชื่อ อีเมล หรือรหัสทะเบียน").fill("Gate Tester");
  await page.getByRole("button", { name: "ค้นหา", exact: true }).click();
  await page.getByRole("button", { name: "ดูรายละเอียด" }).first().click();
  await expect(page.getByRole("heading", { name: "ตั๋วที่ถือและคำสั่งซื้อ" })).toBeVisible();
  await page.getByRole("link", { name: "ยอดขายและการชำระเงิน" }).click();
  await expect(page.getByText("ORD-E2E", { exact: false }).first()).toBeVisible();
});
