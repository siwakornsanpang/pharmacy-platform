import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { getEServiceModule } from "../../components/public/04_service/e-service/eServiceConfig";
import HistoryPage from "../../components/public/04_service/e-service/pages/HistoryPage";
import {
  Sap46ApplyPage,
  Sap46PaymentPage,
  Sap46ResultPage,
  Sap46ReviewPage,
} from "../../components/public/04_service/e-service/pages/sap-46/Sap46Pages";
import { loadSap46Requests } from "../../components/public/04_service/e-service/pages/sap-46/sap46Data";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  push.mockClear();
});

it("restores an activity draft and keeps each selected activity on a separate request", async () => {
  const service = getEServiceModule("sap-46")!;
  render(<Sap46ApplyPage module={service} />);
  const next = screen.getByRole("button", { name: "ต่อไป" });
  expect(next).toBeDisabled();
  fireEvent.click(screen.getByText(/^1\. การนำเสนอผลงาน/));
  const requiredTopic = screen.getByLabelText("หัวข้อ ลำดับที่ 1");
  expect(requiredTopic).toHaveAttribute("placeholder", "กรุณาระบุหัวข้อ");
  expect(requiredTopic).toHaveValue("");
  fireEvent.click(next);
  expect(requiredTopic).toHaveAttribute("aria-invalid", "true");
  expect(push).not.toHaveBeenCalled();

  fireEvent.click(screen.getByText(/^1\. การนำเสนอผลงาน/));
  fireEvent.click(screen.getByText(/^2\. การเป็นวิทยากร/));
  fireEvent.click(screen.getByText(/^6\. การศึกษาต่อ/));
  fireEvent.change(screen.getByLabelText("หลักสูตร ลำดับที่ 1"), { target: { value: "เภสัชกรรมคลินิก" } });
  fireEvent.change(screen.getByRole("combobox", { name: "บัณฑิตศึกษา ลำดับที่ 1" }), { target: { value: "part" } });
  fireEvent.click(screen.getByRole("button", { name: "บันทึกแบบร่าง" }));
  cleanup();

  render(<Sap46ApplyPage module={service} />);
  expect(await screen.findByRole("combobox", { name: "บัณฑิตศึกษา ลำดับที่ 1" })).toHaveValue("part");
  expect(screen.getByLabelText("หลักสูตร ลำดับที่ 1")).toHaveValue("เภสัชกรรมคลินิก");
  fireEvent.click(screen.getByRole("button", { name: "ต่อไป" }));
  expect(push).toHaveBeenCalledWith("/service/e-service/sap-46/payment");
  expect(loadSap46Requests()).toMatchObject([
    { rows: [{ topic: "" }] },
    { rows: [{ topic: "เภสัชกรรมคลินิก" }] },
  ]);
  cleanup();

  render(<Sap46PaymentPage module={service} />);
  expect(await screen.findByRole("heading", { name: "หมายเลขคำขอ 2569/009" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "หมายเลขคำขอ 2569/010" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "นิติบุคคล" })).toBeDisabled();
  cleanup();

  render(<Sap46ReviewPage module={service} />);
  expect(await screen.findByText("400 บาท")).toBeInTheDocument();
  for (const link of screen.getAllByRole("link", { name: "กลับไปหน้าประวัติ" })) {
    expect(link).toHaveAttribute("href", "/service/e-service/sap-46/history");
  }
  cleanup();

  render(<HistoryPage module={service} />);
  const rejectedRequest = screen.getByRole("row", { name: /2569\/010.*ไม่อนุมัติ/ });
  expect(within(rejectedRequest).getByRole("link", { name: "2569/010" })).toHaveAttribute("href", "/service/e-service/sap-46/result?state=rejected&requestNo=2569%2F010");
  cleanup();

  render(<Sap46ResultPage module={service} state="rejected" requestNo="2569/010" />);
  expect(await screen.findByRole("heading", { name: "หมายเลขคำขอ 2569/010" })).toBeInTheDocument();
  expect(within(screen.getByRole("status")).getByText("ไม่ผ่านการพิจารณา")).toBeInTheDocument();
  expect(screen.getByText(/5 หน่วยกิต - การศึกษาต่อ/)).toBeInTheDocument();
  expect(screen.queryByText(/ThaiD|ตัวอย่างหน้า/)).not.toBeInTheDocument();
});
