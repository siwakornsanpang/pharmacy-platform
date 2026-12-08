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
