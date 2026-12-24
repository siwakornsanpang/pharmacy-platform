import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import RegisterPage from "@/app/register/page";
import { MOCK_UNIVERSITIES } from "@/components/auth/mockAuthData";

afterEach(cleanup);

describe("RegisterPage", () => {
  it("blocks registration when ID/university is not in mock registry", () => {
    render(<RegisterPage />);

    expect(
      screen.getByRole("heading", { name: "คำขอสมัครเป็นสมาชิกสภาเภสัชกรรม" })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "เป็นสมาชิกอยู่แล้ว?" })).toHaveAttribute(
      "href",
      "/login"
    );

    fireEvent.change(screen.getByPlaceholderText("เลขที่บัตรประชาขน"), {
      target: { value: "0000000000000" },
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: MOCK_UNIVERSITIES[0] },
    });
    fireEvent.click(screen.getByRole("button", { name: "สมัครสมาชิก" }));

    expect(screen.getByRole("alert")).toHaveTextContent("ไม่สามารถสมัครสมาชิกได้");
    expect(screen.queryByText("ยืนยันช่องทางติดต่อ")).toBeNull();
  });

  it("completes all 4 steps and reaches the Welcome screen", async () => {
    render(<RegisterPage />);

    // Step 1: eligible member
    fireEvent.change(screen.getByPlaceholderText("เลขที่บัตรประชาขน"), {
      target: { value: "1234567890123" },
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: MOCK_UNIVERSITIES[0] },
    });
    fireEvent.click(screen.getByRole("button", { name: "สมัครสมาชิก" }));

    // Step 2: invalid email and empty phone
    expect(screen.getByRole("heading", { name: "ยืนยันช่องทางติดต่อ" })).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("กรอกอีเมล"), {
      target: { value: "bad" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ขอรหัส OTP" }));
    expect(screen.getByText("รูปแบบอีเมลไม่ถูกต้อง")).toBeInTheDocument();
    expect(screen.getByText("กรุณากรอกเบอร์โทร")).toBeInTheDocument();

    // Step 2: valid email and phone
    fireEvent.change(screen.getByPlaceholderText("กรอกอีเมล"), {
      target: { value: "somchai@gmail.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("กรอกเบอร์โทร"), {
      target: { value: "0812345678" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ขอรหัส OTP" }));

    // Step 3: masked email, wrong OTP, then correct OTP
    expect(screen.getByRole("heading", { name: "ตรวจสอบอีเมลของท่าน" })).toBeInTheDocument();
    expect(screen.getByText(/som\*\*\*@gmail\.com/)).toBeInTheDocument();

    const boxes = screen.getAllByRole("textbox");
    "000000".split("").forEach((digit, index) => {
      fireEvent.change(boxes[index], { target: { value: digit } });
    });
    fireEvent.click(screen.getByRole("button", { name: "สมัครสมาชิก" }));
    expect(screen.getByRole("alert")).toHaveTextContent("OTP ไม่ถูกต้อง");

    "111222".split("").forEach((digit, index) => {
      fireEvent.change(boxes[index], { target: { value: digit } });
    });
    fireEvent.click(screen.getByRole("button", { name: "สมัครสมาชิก" }));

    // Step 4: password toggles, mismatch password, then matching passwords
    expect(screen.getByRole("heading", { name: "ตั้งรหัสผ่าน" })).toBeInTheDocument();
    const passwordInput = screen.getByLabelText("รหัสผ่าน");
    const confirmPasswordInput = screen.getByLabelText("ยืนยันรหัสผ่าน");

    expect(passwordInput).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "แสดงรหัสผ่าน" }));
    expect(passwordInput).toHaveAttribute("type", "text");

    expect(confirmPasswordInput).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "แสดงยืนยันรหัสผ่าน" }));
    expect(confirmPasswordInput).toHaveAttribute("type", "text");

    fireEvent.change(passwordInput, { target: { value: "Secret123!" } });
    fireEvent.change(confirmPasswordInput, { target: { value: "Other123!" } });
    fireEvent.click(screen.getByRole("button", { name: "ตั้งรหัสผ่าน" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "รหัสผ่านไม่ตรงกัน กรุณาตรวจสอบอีกครั้ง"
    );

    fireEvent.change(confirmPasswordInput, { target: { value: "Secret123!" } });
    fireEvent.click(screen.getByRole("button", { name: "ตั้งรหัสผ่าน" }));

    // Welcome screen
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("สมัครสมาชิกสำเร็จ");
    });
    expect(screen.getByRole("heading", { name: "ยินดีต้อนรับ!" })).toBeInTheDocument();
    expect(screen.getByText("ภก. สมชาย รักชาติ")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "ยื่นขอขึ้นทะเบียนและขอรับใบอนุญาติ" })
    ).toHaveAttribute("href", "/login?returnTo=/service/e-service/sap-12/apply");
  });
});
