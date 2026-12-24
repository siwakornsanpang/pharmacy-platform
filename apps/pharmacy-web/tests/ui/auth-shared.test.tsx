import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  findEligibleMember,
  isValidEmail,
  isValidPhone,
  maskEmail,
  MOCK_UNIVERSITIES,
} from "@/components/auth/mockAuthData";
import AuthOtpStep from "@/components/auth/AuthOtpStep";
import AuthToast from "@/components/auth/AuthToast";
import AuthCardShell from "@/components/auth/AuthCardShell";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("mockAuthData helpers", () => {
  it("matches an eligible member by ID and university and rejects unknown entries", () => {
    const member = findEligibleMember(" 1234567890123 ", MOCK_UNIVERSITIES[0]);
    expect(member?.displayName).toBe("ภก. สมชาย รักชาติ");
    expect(findEligibleMember("9999999999999", MOCK_UNIVERSITIES[0])).toBeNull();
  });

  it("validates email, phone, and masks email", () => {
    expect(isValidEmail("somchai@gmail.com")).toBe(true);
    expect(isValidEmail("bad-email")).toBe(false);
    expect(isValidPhone("081-234-5678")).toBe(true);
    expect(isValidPhone("123")).toBe(false);
    expect(maskEmail("somchai@gmail.com")).toBe("som***@gmail.com");
  });
});

describe("AuthOtpStep", () => {
  it("renders 6 OTP inputs and submits entered digits", () => {
    const onSubmit = vi.fn();
    const onChangeOtp = vi.fn();
    render(
      <AuthOtpStep
        title="ตรวจสอบอีเมลของท่าน"
        subtitle="ระบบได้ส่งรหัส 6 หลัก"
        otp={["1", "1", "1", "2", "2", "2"]}
        onChangeOtp={onChangeOtp}
        submitLabel="สมัครสมาชิก"
        onSubmit={onSubmit}
        onResend={vi.fn()}
      />
    );
    expect(screen.getAllByRole("textbox")).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "สมัครสมาชิก" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("handles digit entry, paste, and resend countdown reset", () => {
    vi.useFakeTimers();
    const onChangeOtp = vi.fn();
    const onResend = vi.fn();
    render(
      <AuthOtpStep
        title="ยืนยันรหัส OTP"
        subtitle="กรอกรหัส"
        otp={["", "", "", "", "", ""]}
        onChangeOtp={onChangeOtp}
        submitLabel="ยืนยัน"
        onSubmit={vi.fn()}
        onResend={onResend}
      />
    );

    const inputs = screen.getAllByRole("textbox");
    fireEvent.change(inputs[0], { target: { value: "5" } });
    expect(onChangeOtp).toHaveBeenCalledWith(["5", "", "", "", "", ""]);

    fireEvent.paste(inputs[0], {
      clipboardData: { getData: () => "111222" },
    });
    expect(onChangeOtp).toHaveBeenCalledWith(["1", "1", "1", "2", "2", "2"]);

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByText("ส่งอีกครั้งได้ใน 0:56")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "ส่ง OTP อีกครั้ง" }));
    expect(onResend).toHaveBeenCalledTimes(1);
    expect(screen.getByText("ส่งอีกครั้งได้ใน 0:59")).toBeInTheDocument();
  });
});

describe("AuthToast", () => {
  it("renders alert role and calls onClose", () => {
    const onClose = vi.fn();
    render(<AuthToast type="error" message="ข้อมูลไม่ถูกต้อง" onClose={onClose} />);
    expect(screen.getByRole("alert")).toHaveTextContent("ข้อมูลไม่ถูกต้อง");
    fireEvent.click(screen.getByRole("button", { name: "ปิดการแจ้งเตือน" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("AuthCardShell", () => {
  it("renders left artwork, crest logo, optional back link/button, and toast", () => {
    const onBack = vi.fn();
    const onCloseToast = vi.fn();
    const { rerender } = render(
      <AuthCardShell
        backHref="/login"
        toast={{ type: "success", message: "สำเร็จ" }}
        onCloseToast={onCloseToast}
      >
        <div>เนื้อหา</div>
      </AuthCardShell>
    );

    expect(screen.getByRole("link", { name: "กลับ" })).toHaveAttribute("href", "/login");
    expect(screen.getByAltText("ตราสัญลักษณ์สภาเภสัชกรรม")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("สำเร็จ");

    rerender(
      <AuthCardShell onBack={onBack} hideLogo>
        <div>เนื้อหา</div>
      </AuthCardShell>
    );
    fireEvent.click(screen.getByRole("button", { name: "กลับ" }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(screen.queryByAltText("ตราสัญลักษณ์สภาเภสัชกรรม")).toBeNull();
  });
});
