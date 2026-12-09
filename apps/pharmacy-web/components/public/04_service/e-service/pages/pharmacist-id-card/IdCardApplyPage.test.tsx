import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getEServiceModule } from "../../eServiceConfig";
import IdCardApplyPage from "./IdCardApplyPage";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
afterEach(cleanup);

describe("pharmacist ID-card application", () => {
  function openForm() {
    const service = getEServiceModule("pharmacist-id-card");
    if (!service) throw new Error("The pharmacist ID-card service is missing");
    render(<IdCardApplyPage module={service} />);
  }

  it("presents the card information before its edit actions in reading order", () => {
    openForm();
    const data = screen.getByText("ข้อมูลบนบัตร", { selector: "h3" });
    const edit = screen.getByText("แก้ไขข้อมูลบนบัตร", { selector: "button" });
    expect(data.compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("switches between the system portrait and an image-only upload", () => {
    // jsdom supports the dialog element without implementing its native methods.
    const prototype = HTMLDialogElement.prototype;
    const previousMethods = Object.getOwnPropertyDescriptors(prototype);
    Object.defineProperties(prototype, {
      showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true; } },
      close: { configurable: true, value(this: HTMLDialogElement) { this.open = false; } },
    });
    try {
      openForm();
      fireEvent.click(screen.getByText("แก้ไขรูปภาพติดบัตร", { selector: "button" }));
      const photo = within(screen.getByRole("dialog", { name: "รูปภาพบนบัตรประจำตัว" }));
      expect(photo.getByRole("img", { name: "รูปในระบบ" })).toBeVisible();
      fireEvent.click(photo.getByRole("radio", { name: "อัปโหลดรูปภาพใหม่" }));
      const input = photo.getByLabelText("เลือกไฟล์รูปภาพ");
      fireEvent.change(input, { target: { files: [new File(["dummy"], "portrait.pdf", { type: "application/pdf" })] } });
      expect(photo.getByRole("alert")).toHaveTextContent("JPG, PNG หรือ WebP");
      expect(photo.getByRole("button", { name: "บันทึก" })).toBeDisabled();
      fireEvent.click(photo.getByRole("radio", { name: "ใช้รูปในระบบ" }));
      expect(photo.queryByRole("alert")).not.toBeInTheDocument();
      expect(photo.getByRole("button", { name: "บันทึก" })).toBeEnabled();
    } finally {
      cleanup();
      Reflect.deleteProperty(prototype, "showModal");
      Reflect.deleteProperty(prototype, "close");
      Object.defineProperties(prototype, previousMethods);
    }
  });
});
