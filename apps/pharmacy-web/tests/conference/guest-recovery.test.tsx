import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GuestIdentity } from "@/components/public/05_meeting/checkout/GuestIdentity";
import { ConferenceGate } from "@/components/public/05_meeting/checkout/ConferenceGate";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ authReady: true, isLoggedIn: false, userId: "" }) }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function challenge(id: string) {
  return Response.json({
    challengeId: id,
    reference: id === "first" ? "K7M4P" : "B4F9Q",
    resendAt: new Date(Date.now() + 60_000),
    expiresAt: new Date(Date.now() + 300_000),
  });
}
async function click(name: RegExp | string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}
async function request() {
  fireEvent.change(screen.getByLabelText("อีเมล"), { target: { value: "guest@example.org" } });
  await click("ส่งรหัส OTP");
}
async function verify() {
  fireEvent.change(screen.getByLabelText("รหัส OTP หลักที่ 1"), { target: { value: "123456" } });
  await click("ยืนยันรหัส");
}

it("G02 expires at 5 minutes and allows resend exactly at 60 seconds without reusing the old code", async () => {
  vi.useFakeTimers();
  const api = vi
    .fn()
    .mockImplementationOnce(() => challenge("first"))
    .mockImplementationOnce(() => challenge("second"))
    .mockResolvedValueOnce(Response.json({ nextStep: "tickets" }));
  vi.stubGlobal("fetch", api);
  const ready = vi.fn();
  render(<GuestIdentity eventId="e1" onReady={ready} />);
  await request();
  expect(screen.getByText("K7M4P")).toBeVisible();
  fireEvent.change(screen.getByLabelText("รหัส OTP หลักที่ 1"), { target: { value: "333333" } });
  act(() => {
    vi.advanceTimersByTime(59_999);
  });
  expect(screen.getByRole("button", { name: /ส่งรหัสอีกครั้ง/ })).toHaveProperty("disabled", true);
  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(screen.getByRole("button", { name: /ส่งรหัสอีกครั้ง/ })).toHaveProperty("disabled", false);
  act(() => {
    vi.advanceTimersByTime(240_000);
  });
  expect(screen.getByRole("button", { name: "ยืนยันรหัส" })).toHaveProperty("disabled", true);
  await click(/ส่งรหัสอีกครั้ง/);
  expect(screen.queryByText("K7M4P")).toBeNull();
  expect(screen.getByText("B4F9Q")).toBeVisible();
  expect(screen.getByLabelText("รหัส OTP หลักที่ 1")).toHaveProperty("value", "");
  await verify();
  expect(JSON.parse(api.mock.calls[2][1].body).challengeId).toBe("second");
  expect(ready).toHaveBeenCalledTimes(1);
});

it("G04 G08 a failed resend clears the superseded challenge. A shared identity never unlocks checkout", async () => {
  vi.useFakeTimers();
  const api = vi
    .fn()
    .mockImplementationOnce(() => challenge("first"))
    .mockImplementationOnce(() =>
      Response.json(
        {
          code: "OTP_DELIVERY_FAILED",
          status: 503,
          title: "Failed",
          meta: { resendAt: new Date(Date.now() + 60_000) },
        },
        { status: 503 },
      ),
    )
    .mockImplementationOnce(() => challenge("retry"))
    .mockResolvedValueOnce(Response.json({ nextStep: "review" }));
  vi.stubGlobal("fetch", api);
  const ready = vi.fn();
  render(<GuestIdentity eventId="e1" onReady={ready} />);
  await request();
  act(() => {
    vi.advanceTimersByTime(60_000);
  });
  await click(/ส่งรหัสอีกครั้ง/);
  expect(screen.getByRole("alert").textContent).toContain("ส่งรหัสไม่สำเร็จ");
  expect(screen.queryByLabelText("รหัส OTP หลักที่ 1")).toBeNull();
  act(() => {
    vi.advanceTimersByTime(60_000);
  });
  await click("ส่งรหัส OTP");
  await verify();
  expect(screen.getByRole("heading", { name: "รอตรวจสอบตัวตน" })).toBeTruthy();
  expect(screen.queryByLabelText("ชื่อ")).toBeNull();
  expect(ready).not.toHaveBeenCalled();
});

it("G02 G07 T08 T17 re-verifies an old order, marks elapsed days and preserves the deadline", async () => {
  const deadline = new Date(Date.now() + 170_000);
  let signedIn = false;
  const api = vi.fn(async (url: string) => {
    if (url.endsWith("/public/events/e"))
      return Response.json({
        id: "e",
        writerMode: "central",
        nameTh: "Conference",
        days: [
          { id: "d1", opensAt: new Date(Date.now() - 100_000), closesAt: new Date(Date.now() - 50_000) },
          { id: "d2", opensAt: new Date(), closesAt: new Date(Date.now() + 50_000) },
        ],
      });
    if (url.endsWith("/me"))
      return signedIn
        ? Response.json({ id: "a", displayName: "Buyer", email: "guest@example.org" })
        : Response.json({ code: "ATTENDEE_SESSION_EXPIRED", status: 401, title: "Expired" }, { status: 401 });
    if (url.endsWith("otp/request")) return challenge("again");
    if (url.endsWith("otp/verify")) {
      signedIn = true;
      return Response.json({ nextStep: "tickets" });
    }
    if (url.endsWith("/orders/o"))
      return Response.json({
        orderId: "o",
        eventId: "e",
        number: "ORDER-A",
        status: "awaitingPayment",
        items: [],
        expiresAt: deadline,
        totalAmount: "100",
      });
    if (url.endsWith("/registration")) return Response.json({ eventId: "e", status: "none", pendingOrderId: "o" });
    throw Error("No other requests expected");
  });
  vi.stubGlobal("fetch", api);
  render(
    <ConferenceGate eventId="e" orderId="o" mode="payment">
      Legacy
    </ConferenceGate>,
  );
  expect(await screen.findByLabelText("อีเมล")).toBeTruthy();
  const progress = screen.getByRole("progressbar", { name: "ยืนยันอีเมลและกรอกข้อมูล" });
  expect(progress).toHaveAttribute("aria-valuenow", "1");
  expect(progress).toHaveAttribute("aria-valuemax", "4");
  expect(screen.queryByText(/ORDER-A/)).toBeNull();
  await request();
  await verify();
  expect(await screen.findByText(/ORDER-A/)).toBeTruthy();
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "3");
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuemax", "4");
  expect(screen.getAllByText(/ผ่านแล้ว/)).toHaveLength(1);
  expect(screen.getByText(/ชำระภายใน 2:/)).toBeTruthy();
  expect(api.mock.calls.map(([url]) => url).filter((url) => url.includes("/orders"))).toEqual([
    "/api/conference/v2/orders/o",
  ]);
});

it("T18 G02 accepts a public code and binds both OTP calls to the canonical ended-event registration", async () => {
  const requests: unknown[] = [];
  let signedIn = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/public/events/code"))
        return Response.json({
          id: "e1",
          code: "CODE",
          nameTh: "Ended event",
          writerMode: "central",
          availability: { status: "ended" },
        });
      if (url.endsWith("/me"))
        return signedIn
          ? Response.json({ id: "owner", email: "guest@example.org" })
          : Response.json({ status: 401 }, { status: 401 });
      if (url.includes("/otp/")) {
        requests.push(JSON.parse(String(init?.body)));
        if (url.endsWith("/request")) return challenge("ended");
        signedIn = true;
        return Response.json({ nextStep: "tickets" });
      }
      if (url.endsWith("/e1/registration"))
        return Response.json({
          eventId: "e1",
          status: "confirmed",
          code: "EXISTING",
          qrPayload: "PASS",
          tickets: [],
          sessions: [],
          days: [],
        });
      throw Error("Unexpected request");
    }),
  );
  render(
    <ConferenceGate eventId="code" mode="success">
      Legacy
    </ConferenceGate>,
  );
  await screen.findByLabelText("อีเมล");
  await request();
  await verify();
  expect(await screen.findByTestId("registration-code")).toHaveTextContent("EXISTING");
  expect(requests).toHaveLength(2);
  for (const call of requests) expect(call).toMatchObject({ eventId: "e1", purpose: "registration" });
});
it("T18 no history for an ended event returns to email and never creates an attendee", async () => {
  const ready = vi.fn();
  const api = vi
    .fn()
    .mockResolvedValueOnce(challenge("past"))
    .mockResolvedValueOnce(Response.json({ status: 404, code: "REGISTRATION_NOT_FOUND" }, { status: 404 }));
  vi.stubGlobal("fetch", api);
  render(<GuestIdentity eventId="e1" purpose="registration" onReady={ready} />);
  await request();
  await verify();
  expect(await screen.findByRole("alert")).toHaveTextContent("ไม่พบประวัติลงทะเบียน");
  expect(screen.getByLabelText("อีเมล")).toBeEnabled();
  expect(screen.queryByLabelText("ชื่อ")).toBeNull();
  expect(ready).not.toHaveBeenCalled();
  expect(api).toHaveBeenCalledTimes(2);
});
