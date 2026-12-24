import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GuestIdentity } from "@/components/public/05_meeting/checkout/GuestIdentity";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("G01 verifies the edited email again, rotates CSRF and sends only profile fields", async () => {
  const challenge = () =>
    Response.json({
      challengeId: "challenge",
      expiresAt: new Date(Date.now() + 300_000),
      resendAt: new Date(Date.now() + 60_000),
    });
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(challenge())
    .mockResolvedValueOnce(challenge())
    .mockResolvedValueOnce(Response.json({ nextStep: "profile" }))
    .mockResolvedValueOnce(Response.json({ nextStep: "tickets" }));
  vi.stubGlobal("fetch", fetchMock);
  const ready = vi.fn();
  render(<GuestIdentity eventId="e1" onReady={ready} />);
  for (const email of ["first@example.org", "second@example.org"]) {
    fireEvent.change(screen.getByLabelText("อีเมล"), { target: { value: email } });
    fireEvent.click(screen.getByRole("button", { name: "ส่งรหัส OTP" }));
    expect(await screen.findByLabelText("รหัส OTP หลักที่ 1")).toBeTruthy();
    expect(screen.queryByText(email)).toBeNull();
    expect(screen.getByRole("button", { name: /ส่งรหัสอีกครั้ง/ })).toHaveProperty("disabled", true);
    if (email.startsWith("first")) fireEvent.click(screen.getByRole("button", { name: "แก้ไขอีเมล" }));
  }
  const digits = screen.getAllByLabelText(/รหัส OTP หลักที่/);
  expect(digits).toHaveLength(6);
  fireEvent.change(digits[0], { target: { value: "9" } });
  expect(digits[1]).toHaveFocus();
  fireEvent.keyDown(digits[1], { key: "Backspace" });
  expect(digits[0]).toHaveFocus();
  fireEvent.keyDown(digits[0], { key: "9" });
  expect(digits[1]).toHaveFocus();
  expect(screen.getByRole("button", { name: "ยืนยันรหัส" })).toBeDisabled();
  fireEvent.paste(digits[1], { clipboardData: { getData: () => "123456" } });
  expect(digits.map((input) => (input as HTMLInputElement).value).join("")).toBe("123456");
  fireEvent.click(screen.getByRole("button", { name: "ยืนยันรหัส" }));
  fireEvent.change(await screen.findByLabelText("ชื่อ"), { target: { value: "Test" } });
  fireEvent.change(screen.getByLabelText("นามสกุล"), { target: { value: "Guest" } });
  expect(ready).not.toHaveBeenCalled();
  document.cookie = "conference_csrf=profile";
  fireEvent.click(screen.getByRole("button", { name: "บันทึกและเลือกบัตร" }));
  await vi.waitFor(() => expect(ready).toHaveBeenCalledTimes(1));
  expect(JSON.parse(fetchMock.mock.calls[2][1].body).email).toBe("second@example.org");
  expect(screen.queryByLabelText("กลุ่มผู้เข้าร่วม")).toBeNull();
  const [path, init] = fetchMock.mock.calls[3];
  expect(path).toBe("/api/conference/me/checkout-profile");
  expect(init.method).toBe("PUT");
  expect(init.headers.get("x-csrf-token")).toBe("profile");
  expect(JSON.parse(init.body)).toEqual({ firstName: "Test", lastName: "Guest" });
});

it("validates guest email on blur and clears the warning after correction", () => {
  render(<GuestIdentity eventId="e1" onReady={vi.fn()} />);
  const email = screen.getByLabelText("อีเมล");
  fireEvent.blur(email);
  expect(screen.getByRole("alert")).toHaveTextContent("กรุณากรอกอีเมล");
  fireEvent.change(email, { target: { value: "guest@example.org" } });
  expect(screen.queryByRole("alert")).toBeNull();
});
