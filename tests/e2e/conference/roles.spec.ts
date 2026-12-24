import { expect, test } from "playwright/test";
import { eventId, openOffice } from "./office";
import { office } from "./targets";

test("unverified visitors cannot open event administration or reviews", async ({ page }) => {
  for (const path of ["/identity-reviews", "/events/v2/" + eventId + "/reports", "/events/v2/" + eventId + "/check-in"]) {
    await page.goto(office + path);
    await expect(page).toHaveURL(/\/login\?returnTo=/);
    await expect(page.getByRole("button", { name: "เข้าสู่ระบบ", exact: true })).toBeVisible();
  }
});

test("authorised reviewer and inviter • I11 checks rows without sending", async ({ page }) => {
  await openOffice(page, "/identity-reviews");
  await expect(page.getByRole("heading", { name: "ตรวจบัญชีและกลุ่มราคา" })).toBeVisible();
  await page.goto(office + "/events/v2/" + eventId + "/invitations");
  await expect(page.getByText(/การส่งคำเชิญยังไม่ได้สำรองที่นั่ง/)).toBeVisible();
  await page.getByRole("checkbox", { name: /หลักครบสามวัน/ }).check();
  await page.getByLabel("อีเมลผู้รับ หนึ่งคนต่อบรรทัด").fill("test@example.org\ninvalid");
  await page.getByLabel("หมดอายุ (เวลาไทย)").fill(new Date(Date.now() + 24 * 3600000).toISOString().slice(0,16));
  await page.getByRole("button", { name: "ตรวจรายชื่อ", exact: true }).click();
  await expect(page.getByText(/invalid · ต้องแก้ไข/)).toBeVisible();
  await expect(page.getByRole("button", { name: "ยืนยันส่งคำเชิญ" })).toHaveCount(0);
});
