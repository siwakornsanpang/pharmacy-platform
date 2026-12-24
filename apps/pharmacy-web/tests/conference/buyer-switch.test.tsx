import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ConferenceGate } from "@/components/public/05_meeting/checkout/ConferenceGate";

const state = vi.hoisted(() => ({ member: false, licensed: false }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(state.member ? "channel=member" : ""),
}));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ authReady: true, isLoggedIn: state.licensed, isLicensed: state.licensed, userId: state.licensed ? "member" : "" }),
}));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  state.member = false;
  state.licensed = false;
});

it("a pharmacist opening a plain checkout link verifies membership without choosing a channel", async () => {
  state.licensed = true;
  const api = vi.fn(async (url: string) => {
    if (url.endsWith("/public/events/e1")) return Response.json({ id: "e1", writerMode: "central", nameTh: "Conference" });
    if (url.endsWith("/session")) return Response.json({ established: true });
    if (url.endsWith("/me")) return Response.json({ id: "a", displayName: "Member A", pharmacistLicense: "11111" });
    if (url.endsWith("/ticket-offerings")) return Response.json({ data: [], hasConfirmedPrimary: true });
    if (url.endsWith("/attendee-categories")) return Response.json({ data: [] });
    throw Error("Unexpected request");
  });
  vi.stubGlobal("fetch", api);
  render(<ConferenceGate eventId="e1" mode="checkout">Legacy</ConferenceGate>);
  expect(await screen.findByText("Member A")).toBeVisible();
  expect(api.mock.calls.map(([url]) => url).slice(1, 3)).toEqual(["/api/conference/session", "/api/conference/me"]);
  expect(screen.queryByText(/ใช้สิทธิ์เภสัชกร|ลงทะเบียนด้วยอีเมล|เปลี่ยนไปใช้อีเมล/)).toBeNull();
  expect(await screen.findByRole("link", { name: /ดูบัตรของฉัน/ })).toHaveAttribute("href", "/meeting/e1/success?channel=member");
});

it("G07 removes the old order after a tab switches identity and checks the same payment URL as the new member", async () => {
  let switched = false;
  const api = vi.fn(async (url: string) => {
    if (url.endsWith("/public/events/e1"))
      return Response.json({ id: "e1", writerMode: "central", nameTh: "Conference", days: [] });
    if (url.endsWith("/session")) return Response.json({ established: true });
    if (url.endsWith("/me"))
      return Response.json(
        switched
          ? { id: "b", displayName: "Member B", pharmacistLicense: "11111" }
          : { id: "a", displayName: "Guest A", email: "a@example.org", pharmacistLicense: null },
      );
    if (url.endsWith("/orders/old")) {
      if (switched)
        return Response.json({ status: 404, code: "RESOURCE_NOT_FOUND", title: "Unavailable" }, { status: 404 });
      return Response.json({
        orderId: "old",
        number: "ORDER-A",
        eventId: "e1",
        status: "awaitingPayment",
        items: [],
        expiresAt: new Date(Date.now() + 60_000),
        totalAmount: "100.00",
      });
    }
    if (url.endsWith("/registration")) return Response.json({ eventId: "e1", status: "none", pendingOrderId: "old" });
    throw Error("Unexpected request");
  });
  vi.stubGlobal("fetch", api);
  const page = () => (
    <ConferenceGate eventId="e1" orderId="old" mode="payment">
      Legacy
    </ConferenceGate>
  );
  const view = render(page());
  expect(await screen.findByText(/ORDER-A/)).toBeTruthy();
  expect(screen.getByText("Guest A")).toBeTruthy();
  switched = true;
  fireEvent.focus(window);
  expect(await screen.findByRole("heading", { name: "ลงทะเบียนด้วยอีเมล" })).toBeTruthy();
  expect(screen.queryByText(/ORDER-A|Guest A/)).toBeNull();
  state.member = true;
  state.licensed = true;
  view.rerender(page());
  expect(await screen.findByText(/เปิดรายการนี้ไม่ได้/)).toBeTruthy();
  expect(screen.getByText("Member B")).toBeTruthy();
  expect(screen.queryByText(/ORDER-A|Guest A/)).toBeNull();
  expect(api.mock.calls.filter(([url]) => url.endsWith("/orders/old"))).toHaveLength(2);
  expect(api.mock.calls.some(([url]) => url.includes("payment-attempts"))).toBe(false);
});

it.each(["tickets", "review"])(
  "I05 G03 member invitation verifies the signed-in email before claiming · %s",
  async (nextStep) => {
    const resumed = nextStep === "tickets";
    if (resumed)
      sessionStorage.setItem(
        "conference-invite:e1",
        JSON.stringify({ token: "example-token", expiresAt: Date.now() + 60000 }),
      );
    history.replaceState(
      null,
      "",
      "/meeting/e1/checkout?channel=member" + (resumed ? "&resumeInvitation=1" : "#invitation=example-token"),
    );
    document.cookie = "conference_csrf=synthetic-token; path=/";
    state.member = true;
    state.licensed = true;
    let verified = false;
    const api = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/public/events/e1"))
        return Response.json({ id: "e1", writerMode: "central", nameTh: "Conference" });
      if (url.endsWith("/session")) return Response.json({ established: true });
      if (url.endsWith("/me"))
        return Response.json({
          id: "a",
          displayName: "A",
          email: "member@example.org",
          emailVerified: verified,
          pharmacistLicense: "1111",
        });
      if (url.includes("/otp/")) {
        expect(new Headers(init?.headers).get("x-csrf-token")).toBe("synthetic-token");
        const body = JSON.parse(String(init?.body));
        expect(body).toMatchObject({ email: "member@example.org", eventId: "e1", purpose: "invitation" });
        if (url.endsWith("/request"))
          return Response.json({
            challengeId: "c",
            resendAt: new Date(Date.now() + 60000),
            expiresAt: new Date(Date.now() + 300000),
          });
        verified = nextStep === "tickets";
        return Response.json({ nextStep });
      }
      if (url.endsWith("/claim")) {
        expect(JSON.parse(String(init?.body))).toEqual({ token: "example-token" });
        return Response.json({ eventId: "e1", data: [], hasConfirmedPrimary: true });
      }
      if (url.endsWith("/attendee-categories")) return Response.json({ data: [] });
      throw Error("Unexpected request");
    });
    vi.stubGlobal("fetch", api);
    try {
      render(
        <ConferenceGate eventId="e1" mode="checkout">
          Legacy
        </ConferenceGate>,
      );
      fireEvent.click(await screen.findByRole("button", { name: "ส่งรหัส OTP" }));
      expect(sessionStorage.getItem("conference-invite:e1")).toBeNull();
      expect(location.search).toBe("?channel=member");
      expect(screen.queryByLabelText("อีเมล")).toBeNull();
      expect(screen.queryByText("แก้ไขอีเมล")).toBeNull();
      expect(api.mock.calls.some(([url]) => url.endsWith("/claim"))).toBe(false);
      fireEvent.change(await screen.findByLabelText("รหัส OTP หลักที่ 1"), { target: { value: "123456" } });
      fireEvent.click(screen.getByRole("button", { name: "ยืนยันรหัส" }));
      expect(
        await screen.findByRole("heading", { name: nextStep === "tickets" ? "เลือกบัตร" : "รอตรวจสอบตัวตน" }),
      ).toBeTruthy();
      expect(api.mock.calls.filter(([url]) => url.endsWith("/claim"))).toHaveLength(nextStep === "tickets" ? 1 : 0);
      expect(api.mock.calls.some(([url]) => url.endsWith("/logout"))).toBe(false);
      if (verified) expect(location.hash).toBe("");
    } finally {
      document.cookie = "conference_csrf=; Max-Age=0; path=/";
      sessionStorage.removeItem("conference-invite:e1");
      history.replaceState(null, "", "/");
    }
  },
);
