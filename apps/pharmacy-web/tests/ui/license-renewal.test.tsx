import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Page from "@/app/(public)/04_service/e-service/[slug]/[step]/page";
import { ALL_HISTORY_ROWS, paymentLines } from "@/components/public/04_service/e-service/mockData";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
afterEach(cleanup);

async function show(step: string, slug = "sap-17-1") {
  return render(await Page({ params: Promise.resolve({ slug, step }), searchParams: Promise.resolve({}) }));
}

it("requires a photo and all four PDFs and keeps registration drafts separate", async () => {
  await show("apply");
  expect(screen.getByRole("heading", { name: "ข้อมูลส่วนตัว" })).toBeVisible();
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
  const documents = ["สำเนาบัตรประจำตัวประชาชน", "สำเนาทะเบียนบ้าน", "ไฟล์ใบอนุญาตฯ ฉบับที่จะหมดอายุ", "ไฟล์ใบรายงานผลการศึกษาต่อเนื่อง"];
  for (const name of documents) {
    expect(screen.getByLabelText(name)).toHaveAttribute("aria-required", "true");
    expect(screen.getByLabelText(name)).toHaveAttribute("accept", ".pdf");
  }
  fireEvent.click(screen.getByRole("button", { name: "ต่อไป" }));
  expect(screen.getByRole("alert")).toHaveTextContent("รูปถ่าย");
  expect(push).not.toHaveBeenCalled();
  const identity = screen.getByLabelText(documents[0]);
  fireEvent.change(identity, { target: { files: [new File(["bad"], "id.jpg")] } });
  expect(screen.getByRole("alert")).toHaveTextContent("PDF");
  fireEvent.change(identity, { target: { files: [new File(["test"], "renewal-only.pdf")] } });
  fireEvent.click(screen.getByRole("button", { name: "บันทึกแบบร่าง" }));
  cleanup();
  await show("evidence", "sap-12");
  expect(screen.queryByText("renewal-only.pdf")).toBeNull();
  expect(screen.queryByLabelText(documents[2])).toBeNull();
  cleanup();
  await show("apply");
  expect(screen.getByText("renewal-only.pdf")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "ลบไฟล์ สำเนาบัตรประจำตัวประชาชน" }));
});

it.each([["payment", "2"], ["detail", "3"], ["delivery", "4"]])("keeps the renewal request and total on %s", async (step, index) => {
  const { container } = await show(step);
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", index);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("สภ.17/1");
  expect(container).toHaveTextContent("2569/002");
  if (step === "payment") {
    expect(container).toHaveTextContent("หมายเลขประจำตัวผู้เสียภาษี 12231243142");
    fireEvent.click(screen.getByRole("button", { name: "นิติบุคคล" }));
    expect(container).not.toHaveTextContent("12231243142");
  }
  expect(container).toHaveTextContent(/500(\.00| บาท)/);
  expect(paymentLines("sap-17-1").map(row => row.price)).toEqual([500, 0, 0]);
  expect(ALL_HISTORY_ROWS.find(row => row.moduleSlug === "sap-17-1")?.requestNo).toBe("2569/002");
});
