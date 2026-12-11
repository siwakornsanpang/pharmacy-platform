import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import EServiceStepPage from "../../app/(public)/04_service/e-service/[slug]/[step]/page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("applies a certificate filter only when confirmed and retains selected courses", async () => {
  render(await EServiceStepPage({
    params: Promise.resolve({ slug: "sap-33", step: "apply" }),
    searchParams: Promise.resolve({}),
  }));
  const table = screen.getByRole("table");
  fireEvent.click(within(table).getAllByRole("checkbox")[1]);
  fireEvent.click(screen.getByRole("button", { name: "กรอง" }));
  const filter = screen.getByRole("dialog");
  fireEvent.click(within(filter).getByRole("button", { name: /ประกาศนียบัตรสาขา/ }));
  const selectAll = within(filter).getByRole("checkbox", { name: "ทั้งหมด" });
  expect(selectAll).toBeChecked();
  fireEvent.click(selectAll);
  fireEvent.click(within(filter).getByRole("checkbox", { name: /กัญชาทางการแพทย์/ }));
  expect(within(table).getAllByRole("row")).toHaveLength(5);
  fireEvent.click(within(filter).getByRole("button", { name: "ยืนยัน" }));
  expect(within(table).getAllByRole("row")).toHaveLength(2);
  expect(within(table).getByRole("row", { name: /กัญชาทางการแพทย์/ })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "ต่อไป" })).toBeEnabled();
});

it("restores focus and discards unconfirmed choices when the mobile filter is cancelled", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const dialog = HTMLDialogElement.prototype;
  const show = vi.fn(function (this: HTMLDialogElement) {
    this.open = true;
  });
  Object.defineProperties(dialog, {
    showModal: { configurable: true, value: show },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false; } },
  });
  try {
    render(await EServiceStepPage({
      params: Promise.resolve({ slug: "sap-33", step: "apply" }),
      searchParams: Promise.resolve({}),
    }));
    const filterButton = screen.getByRole("button", { name: "กรอง" });
    fireEvent.click(filterButton);
    const filter = screen.getByRole("dialog", { name: "วันที่อบรม" });
    expect(show).toHaveBeenCalledOnce();
    fireEvent.click(within(filter).getByRole("button", { name: /หลักสูตร ทั้งหมด/ }));
    const option = within(filter).getByRole("checkbox", { name: /สุขภาพดิจิทัล/ });
    expect(option).toBeChecked();
    fireEvent.click(option);
    fireEvent.click(within(filter).getByRole("button", { name: "ยกเลิก" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(filterButton).toHaveFocus();

    fireEvent.click(filterButton);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /หลักสูตร ทั้งหมด/ }));
    expect(screen.getByRole("checkbox", { name: /^หลักสูตรการฝึกระยะสั้น/ })).toBeChecked();
  } finally {
    Reflect.deleteProperty(dialog, "showModal");
    Reflect.deleteProperty(dialog, "close");
  }
});

it("includes a multi-day course when the applied date falls on its final day", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 2, 28, 12));
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  render(await EServiceStepPage({
    params: Promise.resolve({ slug: "sap-33", step: "apply" }),
    searchParams: Promise.resolve({}),
  }));
  const table = screen.getByRole("table");
  fireEvent.click(screen.getByRole("button", { name: "กรอง" }));
  const filter = screen.getByRole("dialog");

  for (const label of [/^ตั้งแต่วันที่/, /^ถึงวันที่/]) {
    fireEvent.click(within(filter).getByRole("button", { name: label }));
    fireEvent.click(within(filter).getByRole("button", { name: "28 มีนาคม 2569" }));
  }

  fireEvent.click(within(filter).getByRole("button", { name: "ยืนยัน" }));
  expect(within(table).getAllByRole("row")).toHaveLength(2);
  expect(within(table).getByRole("row", { name: /สุขภาพดิจิทัล/ })).toBeInTheDocument();
});
