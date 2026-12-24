import { test, expect } from "playwright/test";
import { api, office, web } from "./targets";

test("Phase 0 · separate services expose v1 and v2 without proxying staff operations", async ({ request }) => {
  const spec = await request.get(api + "/openapi.json");
  expect(spec.ok()).toBeTruthy();
  const paths = Object.keys((await spec.json()).paths);
  expect(paths).toContain("/api/v1/public/events");
  expect(paths.some((path) => path.startsWith("/api/v2/"))).toBe(true);
  expect(paths.some((path) => /\/api\/v\d+\/api\/v/.test(path))).toBe(false);
  expect((await request.get(office + "/login")).ok()).toBeTruthy();
  expect((await request.get(web + "/api/conference/public/events")).ok()).toBeTruthy();
  expect((await request.get(web + "/api/conference/v2/admin/events")).status()).toBe(404);
});
