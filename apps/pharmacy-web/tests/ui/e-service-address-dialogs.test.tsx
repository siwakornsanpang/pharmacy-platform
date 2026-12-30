import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { getEServiceModule } from "../../components/public/04_service/e-service/eServiceConfig";
import { ContactAddressEditModal } from "../../components/public/04_service/e-service/modals";
import { MOCK_SAVED_ADDRESSES } from "../../components/public/04_service/e-service/mockData";
import { clearDrafts } from "../../components/public/04_service/e-service/requestDraft";
import DetailPage from "../../components/public/04_service/e-service/pages/DetailPage";
import PaymentPage from "../../components/public/04_service/e-service/pages/PaymentPage";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => {
  cleanup();
  clearDrafts();
});

it.each([
  { mode: "นามเภสัชกร", nameExample: "สมชาย" },
  { mode: "นิติบุคคล", nameExample: "บริษัท ตัวอย่าง จำกัด" },
])("opens $mode receipt without example values and keeps entered edits on reopen", ({ mode, nameExample }) => {
  render(<PaymentPage module={getEServiceModule("sap-22")!} />);
  fireEvent.click(screen.getByRole("button", { name: mode }));
  const summary = within(screen.getByRole("heading", { name: "ข้อมูลใบเสร็จรับเงิน" }).closest("section")!);
  expect(summary.getByText("ยังไม่ได้ระบุข้อมูลใบเสร็จรับเงิน")).toBeInTheDocument();
  expect(summary.queryByText(/เลขที่|คุณ|สมชาย|ตัวอย่าง/)).toBeNull();
  const edit = summary.getByRole("button", { name: "เปลี่ยนที่อยู่" });
  fireEvent.click(edit);

  let dialog = within(screen.getByRole("dialog"));
  const name = dialog.getByPlaceholderText(nameExample);
  for (const field of dialog.getAllByRole("textbox")) {
    expect(field).toHaveValue("");
    expect(field.getAttribute("placeholder")).toBeTruthy();
  }
  fireEvent.click(dialog.getByRole("button", { name: "บันทึก" }));
  expect(screen.getByRole("dialog")).toBeInTheDocument();

  fireEvent.change(name, { target: { value: "ข้อมูลจริง" } });
  fireEvent.change(dialog.getByPlaceholderText("123/12"), { target: { value: "42" } });
  fireEvent.change(dialog.getByPlaceholderText("มิตรภาพ"), { target: { value: "ติวานนท์" } });
  for (const field of dialog.getAllByPlaceholderText("ปากช่อง")) {
    fireEvent.change(field, { target: { value: "เมือง" } });
  }
  fireEvent.change(dialog.getByRole("combobox"), { target: { value: "นนทบุรี" } });
  fireEvent.change(dialog.getByPlaceholderText("30130"), { target: { value: "11000" } });
  fireEvent.click(dialog.getByRole("button", { name: "บันทึก" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(summary.getByText(/เลขที่ 42 ถนน ติวานนท์/)).toBeInTheDocument();

  fireEvent.click(edit);
  dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByPlaceholderText(nameExample)).toHaveValue("ข้อมูลจริง");
  expect(dialog.getByPlaceholderText("123/12")).toHaveValue("42");
  expect(dialog.getByPlaceholderText("หมู่บ้านแมวป่า")).toHaveValue("");
  expect(dialog.getByRole("combobox")).toHaveValue("นนทบุรี");
});

it("keeps a selected address and saves a cleared optional field without substituting an example", () => {
  const address = { ...MOCK_SAVED_ADDRESSES[0], province: "เชียงใหม่", village: "บ้านจริง" };
  const onSave = vi.fn();
  render(<ContactAddressEditModal address={address} onClose={() => {}} onSave={onSave} />);

  const firstName = screen.getByPlaceholderText("กรุณาระบุชื่อ");
  const lastName = screen.getByPlaceholderText("กรุณาระบุนามสกุล");
  expect(firstName).toHaveValue(address.firstName);
  expect(lastName).toHaveValue(address.lastName);
  expect(screen.getByRole("combobox")).toHaveValue("เชียงใหม่");
  const village = screen.getByPlaceholderText("ชื่อหมู่บ้านหรืออาคาร");
  expect(village).toHaveValue("บ้านจริง");
  fireEvent.change(village, { target: { value: "" } });
  fireEvent.click(screen.getByRole("button", { name: "บันทึก" }));
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ village: "", province: "เชียงใหม่" }));
});

it("starts the detail address editor with empty example fields and reopens with saved text", () => {
  render(<DetailPage module={getEServiceModule("sap-22")!} />);
  fireEvent.click(screen.getByRole("button", { name: "เปลี่ยนที่อยู่" }));
  let dialog = within(screen.getByRole("dialog"));
  const name = dialog.getByPlaceholderText("คุณสมชาย รักชาติ");
  expect(name).toHaveValue("");
  expect(dialog.getByPlaceholderText("081-2154-161")).toHaveValue("");
  fireEvent.change(name, { target: { value: "ผู้รับจริง" } });
  fireEvent.click(dialog.getByRole("button", { name: "บันทึก" }));
  expect(screen.getByText("ผู้รับจริง")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "เปลี่ยนที่อยู่" }));
  dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByPlaceholderText("คุณสมชาย รักชาติ")).toHaveValue("ผู้รับจริง");
  expect(dialog.getByPlaceholderText("081-2154-161")).toHaveValue("");
});
