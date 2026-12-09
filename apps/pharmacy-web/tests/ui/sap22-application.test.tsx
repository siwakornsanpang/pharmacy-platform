import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { getEServiceModule } from "../../components/public/04_service/e-service/eServiceConfig";
import Sap22ApplyPage from "../../components/public/04_service/e-service/pages/Sap22ApplyPage";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
afterEach(cleanup);

it("opens the manual form with bilingual edits off and carries the completed replacement to payment", () => {
  render(<Sap22ApplyPage module={getEServiceModule("sap-22")!} />);

  expect(screen.queryByText(/ThaiD|ThaiID/i)).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "ข้อมูลส่วนตัว" })).toBeVisible();
  const change = screen.getByRole("checkbox", { name: "เปลี่ยนชื่อเป็น" });
  expect(change).not.toBeChecked();
  const thai = screen.getByRole("textbox", { name: "เปลี่ยนชื่อเป็น ภาษาไทย" });
  expect(thai).toBeDisabled();
  fireEvent.click(change);
  expect(thai).toBeEnabled();

  fireEvent.click(screen.getByRole("radio", { name: "ไม่สามารถแก้ไขใบอนุญาตได้" }));
  fireEvent.click(screen.getByRole("radio", { name: "สูญหาย" }));
  const policeReport = screen.getByLabelText("อัปโหลดหลักฐาน หนังสือแจ้งความต่อพนักงานสอบสวน");
  expect(policeReport).toBeRequired();
  expect(screen.getByText("อัปโหลดไฟล์รูปถ่าย")).toBeVisible();

  fireEvent.change(thai, { target: { value: "สมศักดิ์" } });
  fireEvent.change(screen.getByRole("textbox", { name: "เปลี่ยนชื่อเป็น ภาษาอังกฤษ" }), { target: { value: "Somsak" } });
  const labels = ["อัปโหลดไฟล์รูปถ่าย", "สำเนาบัตรประจำตัวประชาชน", "สำเนาทะเบียนบ้าน"];
  for (const label of labels) {
    fireEvent.change(screen.getByLabelText(label), { target: { files: [new File(["document"], "evidence.pdf", { type: "application/pdf" })] } });
  }
  fireEvent.click(screen.getByRole("button", { name: "ต่อไป" }));
  expect(push).not.toHaveBeenCalled();
  expect(screen.getByRole("status")).toHaveTextContent("กรุณาแนบหลักฐาน");

  fireEvent.change(policeReport, { target: { files: [new File(["document"], "police-report.pdf", { type: "application/pdf" })] } });
  fireEvent.click(screen.getByRole("button", { name: "ต่อไป" }));
  expect(push).toHaveBeenCalledWith("/service/e-service/sap-22/payment?replacement=1");
}, 30_000);
