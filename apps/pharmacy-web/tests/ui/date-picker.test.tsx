import { useState } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import DatePicker from "../../components/ui/DatePicker";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Example({ onChange }: { onChange: (value: string) => void }) {
  const [date, setDate] = useState("2024-02-29");
  return <DatePicker value={date} label="วันที่อบรม" min="2024-02-10" max="2025-04-30" onChange={(value) => { setDate(value); onChange(value); }} />;
}

it("displays a Buddhist year and returns ISO dates from the bounded calendar", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  const onChange = vi.fn();
  render(<Example onChange={onChange} />);

  const trigger = screen.getByRole("button", { name: /วันที่อบรม/ });
  expect(trigger).toHaveTextContent("29/02/2567");
  fireEvent.click(trigger);
  const calendar = within(screen.getByRole("dialog", { name: "วันที่อบรม" }));
  expect(calendar.getByRole("button", { name: "เดือนก่อนหน้า" })).toBeDisabled();
  expect(calendar.getByRole("button", { name: "9 กุมภาพันธ์ 2567" })).toBeDisabled();
  expect(calendar.getByRole("button", { name: "29 กุมภาพันธ์ 2567" })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(calendar.getByRole("button", { name: "เดือนถัดไป" }));
  fireEvent.click(calendar.getByRole("button", { name: "15 มีนาคม 2567" }));

  expect(onChange).toHaveBeenCalledWith("2024-03-15");
  expect(trigger).toHaveFocus();
});

it("adjusts leap day on the mobile year wheel and commits only on confirmation", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  const dialog = HTMLDialogElement.prototype;
  Object.defineProperties(dialog, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true; } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false; } },
  });
  const onChange = vi.fn();
  try {
    render(<Example onChange={onChange} />);

    const trigger = screen.getByRole("button", { name: /วันที่อบรม/ });
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole("listbox", { name: "ปี พ.ศ." }), { key: "ArrowDown" });
    expect(within(screen.getByRole("listbox", { name: "วัน" })).getByRole("option", { selected: true })).toHaveTextContent("28");
    fireEvent.click(screen.getByRole("button", { name: "ยกเลิก" }));
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(trigger);
    fireEvent.click(within(screen.getByRole("listbox", { name: "ปี พ.ศ." })).getByRole("option", { name: "2568" }));
    fireEvent.click(screen.getByRole("button", { name: "ยืนยัน" }));

    expect(onChange).toHaveBeenCalledWith("2025-02-28");
    expect(trigger).toHaveFocus();
  } finally {
    Reflect.deleteProperty(dialog, "showModal");
    Reflect.deleteProperty(dialog, "close");
  }
});
