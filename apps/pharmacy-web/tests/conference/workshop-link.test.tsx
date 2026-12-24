import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EventCart } from "@/components/public/05_meeting/checkout/EventCart";
import type { EventDetail, ConferenceAttendeeProfile } from "@/lib/conference/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/");
  vi.unstubAllGlobals();
});

function openLink(full = false) {
  history.replaceState(null, "", "/meeting/e1/checkout?ticketTypeId=s1&ticketTypeId=other-event");
  const offers = [
    {
      ticketId: "p",
      ticketName: "All days",
      kind: "primary",
      amount: "2000.00",
      reasonCode: full ? "CAPACITY_EXHAUSTED" : null,
    },
    {
      ticketId: "s1",
      ticketName: "Workshop",
      kind: "supplementary",
      amount: "500.00",
      reasonCode: full ? "PRIMARY_TICKET_REQUIRED" : null,
    },
    {
      ticketId: "s2",
      ticketName: "Seminar",
      kind: "supplementary",
      amount: "100.00",
      reasonCode: full ? "PRIMARY_TICKET_REQUIRED" : null,
    },
  ].map((t) => ({ ...t, sessionMode: "all", availability: { remaining: 1 }, sessions: [], canPurchase: !full }));
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith("ticket-offerings")) return Response.json({ data: offers, hasConfirmedPrimary: false });
    if (url.endsWith("attendee-categories")) return Response.json({ data: [] });
    if (url.endsWith("/orders/preview"))
      return Response.json({
        previewId: "checked",
        totalAmount: "2500.00",
        addedSessionIds: [],
        items: JSON.parse(String(init?.body)).items.map((item: { ticketTypeId: string }) => {
          const t = offers.find((r) => r.ticketId === item.ticketTypeId)!;
          return { ...item, ticketName: t.ticketName, amount: t.amount };
        }),
      });
    throw Error("No order should be created by opening a link");
  });
  vi.stubGlobal("fetch", fetchMock);
  render(
    <EventCart
      guestFlow
      event={{ id: "e1" } as EventDetail}
      profile={{ categoryCode: "general" } as ConferenceAttendeeProfile}
      link={() => "/"}
      refresh={vi.fn()}
      expire={vi.fn()}
    />,
  );
  return fetchMock;
}

it("T04 keeps the linked workshop, quotes P and S together and waits for confirmation", async () => {
  const api = openLink();
  expect(await screen.findByRole("checkbox", { name: /Workshop/ })).toHaveProperty("checked", true);
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "2");
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuemax", "4");
  expect(screen.queryByRole("checkbox", { name: /All days/ })).toBeNull();
  expect(screen.getByText(/รวมในรายการนี้โดยอัตโนมัติ/)).toBeVisible();
  expect(screen.getByRole("checkbox", { name: /Seminar/ })).toHaveProperty("checked", false);
  expect(api).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole("button", { name: "ตรวจสอบราคาและที่นั่ง" }));
  await waitFor(() => expect(screen.getByText(/2,500\.00/)).toBeTruthy());
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "3");
  const [url, init] = api.mock.calls[2];
  expect(url).toBe("/api/conference/v2/orders/preview");
  expect(JSON.parse(String(init?.body))).toEqual({
    eventId: "e1",
    items: [
      { ticketTypeId: "p", selectedSessionIds: [] },
      { ticketTypeId: "s1", selectedSessionIds: [] },
    ],
  });
  expect(api).toHaveBeenCalledTimes(3);
});

it("T04 T13 preserves workshop interest while a full primary blocks checkout", async () => {
  const api = openLink(true);
  expect(await screen.findByRole("checkbox", { name: /Workshop/ })).toHaveProperty("checked", true);
  expect(screen.getByText("ที่นั่งเต็มแล้ว")).toBeTruthy();
  expect(screen.getByRole("button", { name: "ตรวจสอบราคาและที่นั่ง" })).toHaveProperty("disabled", true);
  expect(api).toHaveBeenCalledTimes(2);
});
