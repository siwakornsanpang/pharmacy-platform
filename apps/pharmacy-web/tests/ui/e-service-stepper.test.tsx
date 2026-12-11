import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import EServiceStepPage from "../../app/(public)/04_service/e-service/[slug]/[step]/page";
import EServiceStepper from "../../components/public/04_service/e-service/EServiceStepper";
import type { EServiceStep } from "../../components/public/04_service/e-service/eServiceConfig";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
afterEach(cleanup);

async function openPage(slug: string, step: string) {
  render(await EServiceStepPage({
    params: Promise.resolve({ slug, step }),
    searchParams: Promise.resolve({}),
  }));
}

const mainPages = ["apply", "payment", "detail", "delivery"];
const stepperName = { name: "ขั้นตอนคำขอ" };

it.each([
  ["apply", 1, "ยื่นคำขอ"],
  ["payment", 2, "ชำระเงิน"],
  ["detail", 3, "ผลการดำเนินการ"],
  ["result", 3, "ผลการดำเนินการ"],
] as const)("maps sap-70-1/%s to its mobile progress group", async (step, position, label) => {
  await openPage("sap-70-1", step);
  const progress = screen.getByRole("progressbar", { name: label });
  expect(progress).toHaveAttribute("aria-valuenow", String(position));
  expect(progress).toHaveAttribute("aria-valuemax", "3");
  const nav = within(screen.getByRole("navigation", stepperName));
  expect(nav.getAllByRole("link")).toHaveLength(4);
  expect(nav.getByRole("link", { current: "step" })).toHaveAttribute("href", `/service/e-service/sap-70-1/${step}`);
});

describe.each(["sap-22", "sap-33"])("%s stepper", (slug) => {
  const pages = mainPages.map((path) => ({ path, parent: path }));
  pages.push({ path: "payment-status", parent: "payment" });
  if (slug === "sap-22") pages.push({ path: "apply-manual", parent: "apply" });

  it.each(pages)("opens $path with $parent active", async ({ path, parent }) => {
    await openPage(slug, path);
    const nav = within(screen.getByRole("navigation", stepperName));
    const links = nav.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      mainPages.map((step) => `/service/e-service/${slug}/${step}`),
    );
    expect(nav.getByRole("link", { current: "step" })).toBe(links[mainPages.indexOf(parent)]);
  });

  it("opens history without a stepper", async () => {
    await openPage(slug, "history");
    expect(screen.queryByRole("navigation", stepperName)).not.toBeInTheDocument();
  });
});

it("uses the module's own order, labels and links, including a subpage's parent", () => {
  const steps: EServiceStep[] = [
    { id: "detail", kind: "main", code: "A", label: "ตรวจข้อมูล", hrefSuffix: "/custom/review" },
    { id: "payment-status", kind: "subpage", parentStep: "payment", code: "B1", label: "ผลชำระ", hrefSuffix: "/custom/status" },
    { id: "apply", kind: "main", code: "B", label: "เลือกบริการ", hrefSuffix: "/custom/start" },
    { id: "payment", kind: "main", code: "C", label: "จ่ายค่าบริการ", hrefSuffix: "/custom/pay" },
  ];
  render(<EServiceStepper steps={steps} activeStep="payment-status" />);
  expect(screen.getAllByRole("link")).toHaveLength(3);
  expect(screen.getByRole("link", { name: "ขั้นที่ 3 จาก 3 จ่ายค่าบริการ", current: "step" }))
    .toHaveAttribute("href", "/custom/pay");
});

describe("sap-12 manual membership flow", () => {
  const pages = ["apply", "evidence", "payment", "detail", "delivery"];

  it.each(pages)("opens %s with five configured steps", async (step) => {
    await openPage("sap-12", step);
    const nav = within(screen.getByRole("navigation", stepperName));
    const links = nav.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      pages.map((path) => `/service/e-service/sap-12/${path}`),
    );
    expect(nav.getByRole("link", { current: "step" })).toBe(links[pages.indexOf(step)]);
    expect(screen.queryByText(/ThaiD/i)).not.toBeInTheDocument();
    if (step === "payment") expect(screen.getByText("5,250.00")).toBeInTheDocument();
  });

  it("shows the membership request in history without a stepper", async () => {
    await openPage("sap-12", "history");
    expect(screen.queryByRole("navigation", stepperName)).not.toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "คำขอขึ้นทะเบียนและขอรับใบอนุญาต" })).toBeInTheDocument();
  });
});

describe("pharmacist ID-card request", () => {
  const steps = ["apply", "payment", "detail", "delivery"];
  const labels = ["ยื่นคำขอ", "ชำระเงิน", "ดำเนินการ", "จัดส่งเอกสาร"];

  it.each(steps)("opens %s on the shared four-step flow", async (path) => {
    await openPage("pharmacist-id-card", path);
    const nav = within(screen.getByRole("navigation", stepperName));
    expect(nav.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(
      steps.map((step) => `/service/e-service/pharmacist-id-card/${step}`),
    );
    const index = steps.indexOf(path);
    expect(nav.getByRole("link", { name: `ขั้นที่ ${index + 1} จาก 4 ${labels[index]}`, current: "step" })).toBeVisible();
    if (path === "payment") expect(screen.getAllByText("300.00")).toHaveLength(2);
  });

  it("shows its own entry in history without a stepper", async () => {
    await openPage("pharmacist-id-card", "history");
    expect(screen.queryByRole("navigation", stepperName)).not.toBeInTheDocument();
    const row = screen.getByRole("row", { name: /2569\/002.*คำขอบัตรประจำตัวผู้ประกอบวิชาชีพเภสัชกรรม/ });
    expect(within(row).getByRole("link", { name: "2569/002" }))
      .toHaveAttribute("href", "/service/e-service/pharmacist-id-card/detail");
  });
});
