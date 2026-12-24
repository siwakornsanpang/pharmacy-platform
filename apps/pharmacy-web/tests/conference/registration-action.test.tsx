import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { RegistrationAction } from "@/app/(public)/05_meeting/[id]/RegistrationAction";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const props = { eventId: "e1", ready: true, member: true, ended: false };
function apiFor(card: object, licensed = true) {
  const api = vi.fn(async (url: string) => {
    if (url.endsWith("/session")) return Response.json({ established: true });
    if (url.endsWith("/me")) return Response.json({ pharmacistLicense: licensed ? "11111" : null });
    if (url.endsWith("/e1/registration")) return Response.json(card);
    throw Error("Unexpected request");
  });
  vi.stubGlobal("fetch", api);
  return api;
}

it.each([
  ["none", null, false, "ลงทะเบียน", "checkout"],
  ["none", "order", false, "ชำระเงินต่อ", "payment?orderId=order"],
  ["none", "order", true, "ดูสถานะการชำระเงิน", "payment?orderId=order"],
  ["confirmed", null, false, "ดูบัตรของฉัน", "success"],
  ["confirmed", "order", false, "ดูบัตรของฉัน", "success"],
] as const)("uses the saved registration and payment state (%s, %s, %s)", async (status, pendingOrderId, underReview, name, path) => {
  apiFor({ status, pendingOrderId, underReview });
  render(<RegistrationAction {...props} />);
  expect(screen.queryByRole("link")).toBeNull();
  expect(await screen.findByRole("link", { name })).toHaveAttribute("href", "/meeting/e1/" + path);
  if (status === "confirmed") {
    expect(screen.getByText("ลงทะเบียนแล้ว")).toBeVisible();
    expect(screen.queryByText("ลงทะเบียน")).toBeNull();
    if (pendingOrderId) expect(screen.getByText("กิจกรรมเสริมรอชำระเงิน")).toBeVisible();
  }
});

it("refreshes guest status after returning from payment without invoking member login", async () => {
  const card = { status: "none", pendingOrderId: null };
  const api = apiFor(card, false);
  render(<RegistrationAction {...props} member={false} />);
  expect(await screen.findByRole("link", { name: "ลงทะเบียน" })).toBeVisible();
  card.status = "confirmed";
  fireEvent.focus(window);
  expect(await screen.findByText("ลงทะเบียนแล้ว")).toBeVisible();
  expect(api.mock.calls.some(([url]) => url.endsWith("/session"))).toBe(false);
});

it("waits for auth and offers retry instead of suggesting duplicate registration on failure", async () => {
  const api = apiFor({ status: "confirmed" });
  api.mockRejectedValueOnce(new Error("offline"));
  const view = render(<RegistrationAction {...props} ready={false} />);
  expect(api).not.toHaveBeenCalled();
  view.rerender(<RegistrationAction {...props} />);
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(screen.queryByRole("link")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "ลองอีกครั้ง" }));
  expect(await screen.findByText("ลงทะเบียนแล้ว")).toBeVisible();
});

it.each([false, true])("requires pharmacist login only for restricted registration (member=%s)", async member => {
  apiFor({ status: "none", pendingOrderId: null }, member);
  render(<RegistrationAction {...props} member={member} requiresPharmacistLogin />);
  const link = await screen.findByRole("link", { name: "ลงทะเบียน" });
  expect(link).toHaveAttribute("href", member ? "/meeting/e1/checkout" :
    "/login?returnTo=" + encodeURIComponent("/meeting/e1/checkout?channel=member"));
});
