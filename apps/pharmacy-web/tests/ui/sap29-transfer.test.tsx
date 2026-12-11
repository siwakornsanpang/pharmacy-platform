import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { getEServiceModule } from "../../components/public/04_service/e-service/eServiceConfig";
import { Sap29ApplyPage, Sap29ResultPage } from "../../components/public/04_service/e-service/pages/sap-29/Sap29Pages";
import Sap29TransferPage from "../../components/public/04_service/e-service/pages/sap-29/Sap29TransferPage";
import {
  calculateRound,
  hasIncompleteYears,
  loadTransferPlan,
  parseTransferPlan,
  storeTransferPlan,
} from "../../components/public/04_service/e-service/pages/sap-29/sap29Data";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true; } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false; } },
  });
});

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  push.mockClear();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});

it("moves each activity once and conserves credits across the two rounds", () => {
  const plan = parseTransferPlan({ drug: 2569, migraine: 2566, ai: 2573, allergy: 2569, rdu: 2566 });
  expect(plan).toEqual({ drug: 2569, migraine: 2566 });
  expect(calculateRound(3, plan)).toEqual([16, 24, 28, 45, 0]);
  expect(calculateRound(2, plan)).toEqual([22, 15, 13, 30, 25]);
  expect(hasIncompleteYears({ drug: 2569 })).toBe(true);
  expect(hasIncompleteYears(plan)).toBe(false);
});

it("restores the transfer chosen in the picker and confirms a partial application", () => {
  const service = getEServiceModule("sap-29")!;
  render(<Sap29TransferPage module={service} round={3} />);
  fireEvent.click(screen.getByRole("button", { name: /ลากกิจกรรมมาวาง/ }));
  const picker = within(screen.getByRole("dialog", { name: "เลือกกิจกรรมที่ต้องการโอนย้ายหน่วยกิต" }));
  fireEvent.click(picker.getByRole("checkbox", { name: /Drug Interactions/ }));
  fireEvent.click(picker.getByRole("button", { name: "บันทึก" }));
  fireEvent.click(screen.getByRole("button", { name: "บันทึก" }));
  expect(push).toHaveBeenCalledWith("/service/e-service/sap-29/apply");
  cleanup();

  render(<Sap29ApplyPage module={service} />);
  expect(screen.getByText("(+10)")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "ต่อไป" }));
  expect(screen.getByRole("dialog", { name: "หน่วยกิตที่โอนยังไม่ครบตามเกณฑ์" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "ยืนยันการโอน" }));
  expect(push).toHaveBeenCalledWith("/service/e-service/sap-29/payment");
});

it("confirms incomplete credits on mobile before saving without repeating the warning", () => {
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
  const service = getEServiceModule("sap-29")!;
  storeTransferPlan({ drug: 2569 });
  render(<Sap29TransferPage module={service} round={3} />);
  fireEvent.click(screen.getByRole("button", { name: "บันทึก" }));
  const warning = within(screen.getByRole("dialog"));
  fireEvent.click(warning.getByRole("button", { name: "ยกเลิก" }));
  expect(push).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "บันทึก" }));
  fireEvent.click(screen.getByRole("button", { name: "ยืนยันการโอน" }));
  expect(loadTransferPlan()).toEqual({ drug: 2569 });
  expect(push).toHaveBeenCalledWith("/service/e-service/sap-29/apply?state=transfer-confirmed");
  cleanup();

  render(<Sap29ApplyPage module={service} transferConfirmed />);
  fireEvent.click(screen.getByRole("button", { name: "ต่อไป" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(push).toHaveBeenLastCalledWith("/service/e-service/sap-29/payment");
});

it("shows the submitted result from history after later draft edits", () => {
  storeTransferPlan({ drug: 2569, migraine: 2566 }, true);
  storeTransferPlan({ drug: 2569 });
  render(<Sap29ResultPage module={getEServiceModule("sap-29")!} submitted={false} />);
  expect(screen.getByText(/5 หน่วยกิต.*Migraine/)).toBeInTheDocument();
  expect(screen.getByText("105.0")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "โอนย้ายภายในรอบ" })).toHaveAttribute("href", "/service/e-service/sap-29/transfer-previous?state=review");
  cleanup();

  render(<Sap29TransferPage module={getEServiceModule("sap-29")!} round={2} review />);
  expect(screen.getByText("13")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "บันทึก" })).toBeNull();
  expect(screen.queryByRole("button", { name: /ลากกิจกรรมมาวาง|นำ .* ออกจากรายการโอนย้าย/ })).toBeNull();
});
