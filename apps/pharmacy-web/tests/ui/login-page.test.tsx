import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "@/app/login/page";

const mockRefresh = vi.fn().mockResolvedValue(true);

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ refresh: mockRefresh }),
}));

beforeEach(() => {
  mockRefresh.mockReset();
  mockRefresh.mockResolvedValue(true);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("LoginPage", () => {
  it("renders Figma login fields, password toggle, and register/forgot links", () => {
    render(<LoginPage />);

    expect(
      screen.getByRole("heading", { name: "เข้าสู่ระบบบริการผู้ประกอบวิชาชีพเภสัชกรรม" })
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("เลขที่ใบอนุญาตหรืออีเมลที่ลงทะเบียนไว้")
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "ยังไม่เป็นสมาชิก?" })).toHaveAttribute(
      "href",
      "/register"
    );
    expect(screen.getByRole("link", { name: "ลืมรหัสผ่าน" })).toHaveAttribute(
      "href",
      "/forgot-password"
    );

    const pwInput = screen.getByLabelText(/^รหัสผ่าน/);
    expect(pwInput).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "แสดงรหัสผ่าน" }));
    expect(pwInput).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "ซ่อนรหัสผ่าน" }));
    expect(pwInput).toHaveAttribute("type", "password");
  });

  it("submits credentials to /api/auth/pharmacy/login, advances to OTP step, and verifies OTP", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ requiresOtp: true, challengeId: "chal-1" }), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            user: { displayName: "ภก. ทดสอบ ระบบ", pharmacistLicense: "ph123" },
          }),
          { status: 200 }
        )
      );

    render(<LoginPage />);

    fireEvent.change(screen.getByPlaceholderText("เลขที่ใบอนุญาตหรืออีเมลที่ลงทะเบียนไว้"), {
      target: { value: "ph123" },
    });
    fireEvent.change(screen.getByLabelText(/^รหัสผ่าน/), { target: { value: "12345" } });
    fireEvent.click(screen.getByRole("button", { name: "เข้าสู่ระบบ" }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "ยืนยันรหัส OTP" })).toBeInTheDocument();
    });

    expect(fetchSpy).toHaveBeenNthCalledWith(
      1,
      "/api/auth/pharmacy/login",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ license: "ph123", password: "12345" }),
      })
    );
    expect(screen.getByText(/XXX-XXX-0440/)).toBeInTheDocument();
    expect(screen.getByText(/A0990/)).toBeInTheDocument();

    const boxes = screen.getAllByRole("textbox");
    expect(boxes).toHaveLength(6);
    "111222".split("").forEach((digit, idx) => {
      fireEvent.change(boxes[idx], { target: { value: digit } });
    });

    fireEvent.click(screen.getByRole("button", { name: "ยืนยัน OTP" }));

    await waitFor(() => {
      expect(mockRefresh).toHaveBeenCalledTimes(1);
    });

    expect(fetchSpy).toHaveBeenNthCalledWith(
      2,
      "/api/auth/pharmacy/login",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ challengeId: "chal-1", otp: "111222" }),
      })
    );
  });

  it("shows error toast on failed login and failed OTP", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ title: "เลขที่ใบอนุญาตหรือรหัสผ่านไม่ถูกต้อง" }), {
          status: 401,
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            requiresOtp: true,
            challengeId: "chal-2",
            maskedPhone: "XXX-XXX-9999",
            reference: "B1234",
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ title: "รหัส OTP ไม่ถูกต้อง" }), { status: 401 })
      );

    render(<LoginPage />);

    fireEvent.change(screen.getByPlaceholderText("เลขที่ใบอนุญาตหรืออีเมลที่ลงทะเบียนไว้"), {
      target: { value: "bad" },
    });
    fireEvent.change(screen.getByLabelText(/^รหัสผ่าน/), { target: { value: "wrong" } });
    fireEvent.click(screen.getByRole("button", { name: "เข้าสู่ระบบ" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "เลขที่ใบอนุญาตหรือรหัสผ่านไม่ถูกต้อง"
      );
    });

    fireEvent.change(screen.getByPlaceholderText("เลขที่ใบอนุญาตหรืออีเมลที่ลงทะเบียนไว้"), {
      target: { value: "ph123" },
    });
    fireEvent.change(screen.getByLabelText(/^รหัสผ่าน/), { target: { value: "12345" } });
    fireEvent.click(screen.getByRole("button", { name: "เข้าสู่ระบบ" }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "ยืนยันรหัส OTP" })).toBeInTheDocument();
    });
    expect(screen.getByText(/XXX-XXX-9999/)).toBeInTheDocument();
    expect(screen.getByText(/B1234/)).toBeInTheDocument();

    const boxes = screen.getAllByRole("textbox");
    "000000".split("").forEach((digit, idx) => {
      fireEvent.change(boxes[idx], { target: { value: digit } });
    });
    fireEvent.click(screen.getByRole("button", { name: "ยืนยัน OTP" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("รหัส OTP ไม่ถูกต้อง");
    });
    expect(mockRefresh).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "ส่ง OTP อีกครั้ง" }));
    expect(screen.getByRole("alert")).toHaveTextContent("ส่งรหัส OTP อีกครั้งแล้ว");

    fireEvent.click(screen.getByRole("button", { name: "กลับ" }));
    expect(
      screen.getByRole("heading", { name: "เข้าสู่ระบบบริการผู้ประกอบวิชาชีพเภสัชกรรม" })
    ).toBeInTheDocument();
  });
});
