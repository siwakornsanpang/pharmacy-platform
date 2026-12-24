import { afterEach, expect, it, vi } from "vitest";
import { createOrder, getEventDetail, getRegistration, previewOrder, submitPreview } from "../../lib/conference/api";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("preserves v1 order payloads and isolates preview, purchase and registration in v2", async () => {
  const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () =>
    Response.json({ previewId: "quote", totalAmount: "1500.00", currency: "THB" }),
  );
  vi.stubGlobal("fetch", fetchMock);
  const oldInput = { eventId: "e1", ticketTypeIds: ["p"], expectedTotalAmount: "1500.00", expectedCurrency: "THB" };
  const newInput = { eventId: "e1", items: [{ ticketTypeId: "p", selectedSessionIds: [] }] };
  await getEventDetail("e1");
  await createOrder(oldInput, "old");
  const preview = await previewOrder(newInput);
  await submitPreview({ previewId: preview.previewId }, "new");
  await getRegistration("e1");
  const calls = fetchMock.mock.calls;
  expect(calls.map(([url]) => url)).toEqual([
    "/api/conference/public/events/e1",
    "/api/conference/orders",
    "/api/conference/v2/orders/preview",
    "/api/conference/v2/orders",
    "/api/conference/v2/me/events/e1/registration",
  ]);
  expect(calls.slice(1, 4).map(([, init]) => JSON.parse(String(init?.body)))).toEqual([
    oldInput,
    newInput,
    { previewId: "quote" },
  ]);
  expect(new Headers(calls[3][1]?.headers).get("idempotency-key")).toBe("new");
});
