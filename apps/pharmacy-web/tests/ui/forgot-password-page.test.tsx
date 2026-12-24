import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ForgotPasswordPage from "@/app/forgot-password/page";

afterEach(cleanup);

describe("ForgotPasswordPage", () => {
  it("renders Step 1 heading, placeholder, and link to request-password service", () => {
    render(<ForgotPasswordPage />);
    expect(screen.getByRole("heading", { name: "ลืมรหัสผ่าน" })).toBeTruthy();
    expect(screen.getByPlaceholderText("อีเมลหรือเลขที่ใบอนุญาต *")).toBeTruthy();

    const link = screen.getByRole("link", {
      name: /เข้าอีเมลเดิมไม่ได้ ขอรับรหัสผ่านใหม่/,
    });
    expect(link.getAttribute("href")).toBe("/service/e-service/request-password/apply");
  });

  it("rejects empty identifier with an inline error on Step 1", () => {
    render(<ForgotPasswordPage />);
    fireEvent.click(screen.getByRole("button", { name: "ขอรหัส OTP" }));

    expect(screen.getByText("กรุณากรอกอีเมลหรือเลขที่ใบอนุญาต")).toBeTruthy();
    expect(screen.queryByText("ตรวจสอบอีเมลของท่าน")).toBeNull();
  });

  it("validates OTP in Step 2 and password confirmation in Step 3 through completion", () => {
    render(<ForgotPasswordPage />);

    // Step 1: valid identifier advances to Step 2
    fireEvent.change(screen.getByPlaceholderText("อีเมลหรือเลขที่ใบอนุญาต *"), {
      target: { value: "somchai@gmail.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ขอรหัส OTP" }));

    expect(screen.getByRole("heading", { name: "ตรวจสอบอีเมลของท่าน" })).toBeTruthy();

    // Step 2: wrong OTP shows Error Toast
    const boxes = screen.getAllByRole("textbox");
    "000000".split("").forEach((digit, index) => {
      fireEvent.change(boxes[index], { target: { value: digit } });
    });
    fireEvent.click(screen.getByRole("button", { name: "ยืนยัน" }));
    expect(screen.getByRole("alert")).toHaveTextContent("OTP ไม่ถูกต้อง");
    expect(screen.queryByRole("heading", { name: "ตั้งรหัสผ่านใหม่" })).toBeNull();

    // Step 2: correct OTP (111222) advances to Step 3
    "111222".split("").forEach((digit, index) => {
      fireEvent.change(boxes[index], { target: { value: digit } });
    });
    fireEvent.click(screen.getByRole("button", { name: "ยืนยัน" }));

    expect(screen.getByRole("heading", { name: "ตั้งรหัสผ่านใหม่" })).toBeTruthy();

    // Step 3: mismatched passwords show Error Toast
    fireEvent.change(screen.getByLabelText("รหัสผ่าน"), {
      target: { value: "NewPass123!" },
    });
    fireEvent.change(screen.getByLabelText("ยืนยันรหัสผ่าน"), {
      target: { value: "DifferentPass123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ตั้งรหัสผ่าน" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "รหัสผ่านไม่ตรงกัน กรุณาตรวจสอบอีกครั้ง"
    );

    // Step 3: matching passwords show Success Toast and link back to /login
    fireEvent.change(screen.getByLabelText("ยืนยันรหัสผ่าน"), {
      target: { value: "NewPass123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ตั้งรหัสผ่าน" }));

    expect(screen.getByRole("alert")).toHaveTextContent("ตั้งรหัสผ่านใหม่สำเร็จ");
    expect(screen.getByRole("heading", { name: "ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "กลับหน้าเข้าสู่ระบบ" }).getAttribute("href")).toBe(
      "/login"
    );
  });
});
