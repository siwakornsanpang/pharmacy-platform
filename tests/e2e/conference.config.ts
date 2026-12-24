import { defineConfig } from "playwright/test";
import { web } from "./conference/targets";

export default defineConfig({
  testDir: "./conference",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: {
    baseURL: web,
    channel: "chrome",
    locale: "th-TH",
    timezoneId: "Asia/Bangkok",
    serviceWorkers: "block",
    // Capture only masked evidence explicitly. A trace may contain OTP or QR data.
    screenshot: "off",
    trace: "off",
    video: "off",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1366, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 } } },
    { name: "narrow", testMatch: /(?:identity|checkin)\.spec\.ts/, use: { viewport: { width: 320, height: 760 } } },
  ],
});
