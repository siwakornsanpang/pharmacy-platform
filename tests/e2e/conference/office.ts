import { expect, type Page } from "playwright/test";
import { assertTestDatabase, office } from "./targets";

export const eventId = process.env.CONFERENCE_E2E_EVENT ?? "11111111-1111-4111-8111-111111111111";

export async function openOffice(page: Page, path: string) {
  assertTestDatabase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password) throw new Error("Provide SEED_ADMIN_PASSWORD for the isolated local fixture");
  await page.goto(office + "/login?returnTo=" + encodeURIComponent(path));
  await page.locator("input[name=email]").fill("admin@conference.local");
  await page.locator("input[name=password]").fill(password);
  await page.getByRole("button", { name: "เข้าสู่ระบบ", exact: true }).click();
  await expect(page).toHaveURL(office + path);
}
