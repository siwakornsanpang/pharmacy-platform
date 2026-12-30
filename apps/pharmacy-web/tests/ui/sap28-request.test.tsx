import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import EServiceStepPage from "../../app/(public)/04_service/e-service/[slug]/[step]/page";
import { clearDrafts } from "../../components/public/04_service/e-service/requestDraft";
import { loadSap33Selection } from "../../components/public/04_service/e-service/selectionStorage";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

afterEach(() => {
  cleanup();
  clearDrafts();
  sessionStorage.clear();
  push.mockClear();
});

async function renderStep(step: string) {
  render(await EServiceStepPage({
    params: Promise.resolve({ slug: "sap-28", step }),
    searchParams: Promise.resolve({}),
  }));
}

it("uses the announcement fields and stores SAP28 courses separately from SAP33", async () => {
  await renderStep("apply");
  const table = screen.getByRole("table", { name: "หลักสูตร" });
  expect(screen.getByRole("heading", { name: "ข้อมูลส่วนตัว" })).toBeInTheDocument();
  expect(within(table).getByRole("columnheader", { name: "ประกาศฉบับที่" })).toBeInTheDocument();
  expect(within(table).getByText("ยังไม่มีคำขอ")).toBeInTheDocument();
  expect(screen.queryByText(/ThaiD/)).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "กรอง" }));
  expect(screen.getByRole("dialog", { name: "วันที่ประกาศ" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /ประกาศนียบัตรสาขา/ })).not.toBeInTheDocument();
  fireEvent.keyDown(screen.getByRole("heading", { name: "วันที่ประกาศ" }), { key: "Escape" });

  fireEvent.click(within(table).getByRole("checkbox", { name: "เลือกทั้งหมด" }));
  fireEvent.click(screen.getByRole("button", { name: "ต่อไป" }));
  expect(push).toHaveBeenCalledWith("/service/e-service/sap-28/payment");
  expect(loadSap33Selection()).toBeNull();
  expect(loadSap33Selection("sap-28")).toMatchObject({ ids: ["w1", "w2"], total: 4000 });
  cleanup();

  await renderStep("payment");
  expect(screen.getByText("4,070.00")).toBeInTheDocument();
  expect(screen.getByText(/คุ้มครองผู้บริโภคด้านยาและสุขภาพ \(คำขอครั้งที่ 2\)/)).toBeInTheDocument();
});

it("shows delivery tracking and links back to the SAP28 history", async () => {
  await renderStep("delivery");
  expect(screen.getByText("อยู่ระหว่างจัดส่งเอกสาร")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "ติดตามสถานะ" })).toBeInTheDocument();
  for (const link of screen.getAllByRole("link", { name: "กลับไปหน้าประวัติ" })) {
    expect(link).toHaveAttribute("href", "/service/e-service/sap-28/history");
  }
  expect(screen.getByText("4,070 บาท")).toBeInTheDocument();
});
