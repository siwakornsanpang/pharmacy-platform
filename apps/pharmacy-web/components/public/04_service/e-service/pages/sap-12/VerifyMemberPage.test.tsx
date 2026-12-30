import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { getEServiceModule } from "../../eServiceConfig";
import VerifyMemberPage from "./VerifyMemberPage";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ userName: "ภก. สมชาย รักชาติ" }) }));

const service = getEServiceModule("sap-12")!;

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

function section(heading: string) {
  return within(screen.getByRole("heading", { name: heading }).closest("section")!);
}

it.each([
  { viewport: "desktop", mobile: false, nameHint: "กรุณาระบุชื่อภาษาอังกฤษ", nationalityHint: "กรุณาเลือก", registeredHint: "กรุณาระบุเลขที่", districtHint: "กรุณาระบุอำเภอ/เขต", contactHint: "กรุณาระตำบล/แขวง" },
  { viewport: "mobile", mobile: true, nameHint: "ชื่อภาษาอังกฤษ", nationalityHint: "สัญชาติ", registeredHint: "เลขที่", districtHint: "อำเภอ/เขต", contactHint: "กรุณาระบุตำบล/แขวง" },
])("uses the $viewport hints without applying the Figma example values", async ({ mobile, nameHint, nationalityHint, registeredHint, districtHint, contactHint }) => {
  vi.stubGlobal("matchMedia", vi.fn(() => ({
    matches: mobile,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  })));
  sessionStorage.setItem("eservice:sap-12:member-draft", JSON.stringify({
    fields: { "work.number": "13/2" },
    working: true,
    addressSource: "other",
  }));
  render(<VerifyMemberPage module={service} />);

  const profile = section("ข้อมูลสมาชิก");
  expect(profile.getByLabelText(/^ชื่อภาษาอังกฤษ/)).toHaveAttribute("placeholder", nameHint);
  expect(profile.getByLabelText(/^ชื่อภาษาอังกฤษ/)).toHaveValue("");
  expect(profile.getByLabelText("สัญชาติ")).toHaveAttribute("placeholder", nationalityHint);
  expect(profile.getByLabelText(/^เลขพาสปอร์ต/)).toHaveAttribute("placeholder", "กรอกเลขพาสปอร์ต");
  expect(profile.getByLabelText(/^ชื่อภาษาไทย/)).toHaveValue("สมชาย");
  expect(profile.getByLabelText(/^วัน\/เดือน\/ปีเกิด/)).toHaveAttribute("type", "date");

  const registered = section("ที่อยู่ตามบัตรประชาชน");
  expect(registered.getByLabelText(/^เลขที่/)).toHaveAttribute("placeholder", registeredHint);
  expect(registered.getByLabelText(/^เลขที่/)).toHaveValue("");

  const work = section("สถานที่ปฏิบัติงานปัจจุบัน");
  expect(work.getByLabelText("ชื่อหน่วยงาน")).toHaveAttribute("placeholder", "กรุณาระบุชื่อหน่วยงาน");
  expect(work.getByLabelText("เบอร์โทรศัพท์")).toHaveAttribute("placeholder", "กรุณาระบุเบอร์โทรศัพท์สถานที่ปฏิบัติงาน");
  expect(work.getByLabelText(/^อำเภอ\/เขต/)).toHaveAttribute("placeholder", districtHint);
  expect(work.getByLabelText(/^รหัสไปรษณีย์/)).toHaveAttribute("placeholder", "กรุณาระบุรหัสไปรษณีย์");
  expect(await work.findByDisplayValue("13/2")).toHaveAttribute("placeholder", "กรุณาระบุเลขที่");

  const contact = section("ที่อยู่ปัจจุบัน / ที่อยู่ที่ติดต่อได้");
  expect(contact.getByLabelText(/^ตำบล\/แขวง/)).toHaveAttribute("placeholder", contactHint);
});
