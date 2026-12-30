import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import EServiceStepPage, { generateMetadata } from "../../app/(public)/04_service/e-service/[slug]/[step]/page";
import { MOCK_COURSES } from "../../components/public/04_service/e-service/mockData";
import { clearDrafts } from "../../components/public/04_service/e-service/requestDraft";
import { saveSap33Selection } from "../../components/public/04_service/e-service/selectionStorage";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

async function openPage(slug: string, step: string, Page = EServiceStepPage) {
  cleanup();
  render(await Page({ params: Promise.resolve({ slug, step }), searchParams: Promise.resolve({}) }));
}

function chooseCourses(count: number) {
  const courses = MOCK_COURSES.slice(0, count);
  saveSap33Selection({ ids: courses.map(({ id }) => id), courses, feePerItem: 500, total: count * 500 });
}

const requestCount = () => screen.getByText(/^พบจำนวน/).textContent;

afterEach(() => {
  cleanup();
  clearDrafts();
  sessionStorage.clear();
});

describe("delivery choice", () => {
  it("blocks สภ.33 payment until a course is selected", async () => {
    await openPage("sap-33", "payment");
    expect(screen.getByRole("button", { name: "ชำระเงิน" })).toBeDisabled();
    chooseCourses(2);
    await openPage("sap-33", "payment");
    expect(screen.getByRole("button", { name: "ชำระเงิน" })).toBeEnabled();
  });

  it("shows the same สภ.33 total and address on payment, detail and delivery", async () => {
    chooseCourses(2);
    await openPage("sap-33", "payment");
    expect(screen.getByText("1,020.00")).toBeInTheDocument();
    for (const step of ["detail", "delivery"]) {
      await openPage("sap-33", step);
      expect(screen.getByText("1,020 บาท")).toBeInTheDocument();
      expect(screen.getByText("สำนักงานเลขาธิการสภาเภสัชกรรม")).toBeInTheDocument();
    }

    await openPage("sap-33", "payment");
    fireEvent.click(screen.getByRole("button", { name: "ที่อยู่ของฉัน" }));
    expect(screen.getByText("1,070.00")).toBeInTheDocument();
    for (const step of ["detail", "delivery"]) {
      await openPage("sap-33", step);
      expect(screen.getByText("1,070 บาท")).toBeInTheDocument();
      expect(screen.getByText("คุณสมชาย รักชาติ")).toBeInTheDocument();
    }
  });

  it.each(["pharmacist-id-card", "sap-12"])("carries council pickup to the %s detail page", async (slug) => {
    await openPage(slug, "payment");
    await openPage(slug, "detail");
    expect(screen.getByText("สำนักงานเลขาธิการสภาเภสัชกรรม")).toBeInTheDocument();
  });
});

describe("drafts", () => {
  it.each([
    ["sap-19", "#sap19-reason"],
    ["sap-23", "[name=reason]"],
  ])("restores the saved %s reason after a reload but not the attached file", async (slug, selector) => {
    await openPage(slug, "apply");
    fireEvent.change(document.querySelector(selector)!, { target: { value: "ไปทำงานต่างประเทศ" } });
    fireEvent.change(document.querySelector("input[type=file]")!, {
      target: { files: [new File(["x"], "id.pdf", { type: "application/pdf" })] },
    });
    fireEvent.click(screen.getByRole("button", { name: "บันทึกแบบร่าง" }));
    expect(screen.getByRole("status")).toHaveTextContent("บันทึกแบบร่างสำเร็จ (หากรีเฟรชหน้า ต้องเลือกไฟล์แนบใหม่)");

    // โหลดโมดูลใหม่ = หน่วยความจำว่างเหมือนรีเฟรช เหลือเฉพาะ sessionStorage
    vi.resetModules();
    const fresh = await import("../../app/(public)/04_service/e-service/[slug]/[step]/page");
    await openPage(slug, "apply", fresh.default);
    expect(document.querySelector(selector)).toHaveValue("ไปทำงานต่างประเทศ");
    expect(screen.queryByText("id.pdf")).not.toBeInTheDocument();
  }, 20_000);

  it("removes every e-service draft from the tab on logout", () => {
    for (const key of ["eservice:draft:sap-19", "eservice-sap-33-selected-courses", "e-service:sap-29:draft", "conference:mock"]) {
      sessionStorage.setItem(key, "{}");
    }
    clearDrafts();
    expect(Object.keys(sessionStorage)).toEqual(["conference:mock"]);
  });
});

describe("request history", () => {
  it("finds สภ.12 by its form code and explains an empty result", async () => {
    await openPage("sap-33", "history");
    const search = screen.getByPlaceholderText("ค้นหาหมายเลขคำขอหรือแบบฟอร์มคำขอ");
    fireEvent.change(search, { target: { value: "สภ.12" } });
    expect(requestCount()).toBe("พบจำนวน 1 รายการ");
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByRole("status")).toHaveTextContent("ไม่พบคำขอ");
  });

  it("filters by date and status, then clears", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    await openPage("sap-33", "history");
    expect(requestCount()).toBe("พบจำนวน 22 รายการ");
    fireEvent.click(screen.getByRole("button", { name: "กรอง" }));
    fireEvent.change(screen.getByLabelText("สถานะดำเนินการ"), { target: { value: "รอการชำระเงิน" } });
    fireEvent.click(screen.getByRole("button", { name: "ใช้ตัวกรอง" }));
    expect(requestCount()).toBe("พบจำนวน 2 รายการ");

    fireEvent.click(screen.getByRole("button", { name: /^กรอง/ }));
    expect(screen.getByLabelText("สถานะดำเนินการ")).toHaveValue("รอการชำระเงิน");
    fireEvent.click(screen.getByRole("button", { name: "ล้างค่า" }));
    expect(requestCount()).toBe("พบจำนวน 22 รายการ");
    vi.unstubAllGlobals();
  });

  it("closes the row menu and the filter with Escape or an outside press", async () => {
    await openPage("sap-33", "history");
    const menu = screen.getAllByRole("button", { name: "เมนู" })[0];
    fireEvent.click(menu);
    expect(screen.getByRole("button", { name: "ดูรายละเอียด" })).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("button", { name: "ดูรายละเอียด" })).not.toBeInTheDocument();
    fireEvent.click(menu);
    fireEvent.keyDown(menu, { key: "Escape" });
    expect(screen.queryByRole("button", { name: "ดูรายละเอียด" })).not.toBeInTheDocument();
    expect(menu).toHaveFocus();

    const filter = screen.getByRole("button", { name: "กรอง" });
    fireEvent.click(filter);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(filter);
    fireEvent.click(screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("sends a new request to the service list", async () => {
    await openPage("sap-33", "history");
    expect(screen.getByRole("link", { name: "ยื่นคำขอ" })).toHaveAttribute("href", "/service");
  });
});

it("rejects a สภ.46 evidence file of the wrong type or size", async () => {
  await openPage("sap-46", "apply");
  fireEvent.click(screen.getAllByRole("checkbox")[0]);
  const input = document.querySelector<HTMLInputElement>("input[type=file]")!;
  const tooLarge = new File(["x"], "big.pdf");
  Object.defineProperty(tooLarge, "size", { value: 11 * 1024 * 1024 });
  for (const file of [new File(["x"], "virus.exe"), tooLarge]) {
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getByText("กรุณาเลือกไฟล์ PDF, JPG หรือ PNG ขนาดไม่เกิน 10 MB")).toBeInTheDocument();
    expect(screen.queryByText(file.name)).not.toBeInTheDocument();
  }
  fireEvent.change(input, { target: { files: [new File(["x"], "ok.pdf")] } });
  expect(screen.getByText("ok.pdf")).toBeInTheDocument();
});

it("names each tab after its step and service", async () => {
  const title = async (slug: string, step: string) => (await generateMetadata({ params: Promise.resolve({ slug, step }) })).title;
  expect(await title("sap-33", "payment")).toBe("ชำระเงิน - สภ.33 คำขอประกาศนียบัตรวิชาชีพ | สภาเภสัชกรรม");
  expect(await title("sap-33", "history")).toBe("ประวัติการยื่นคำขอ | สภาเภสัชกรรม");
});
