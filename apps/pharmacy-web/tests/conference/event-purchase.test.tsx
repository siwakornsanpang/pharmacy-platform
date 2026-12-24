import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EventCart } from "@/components/public/05_meeting/checkout/EventCart";
import { PublicPrices } from "@/components/public/05_meeting/checkout/PublicPrices";
import { OrderStatus } from "@/components/public/05_meeting/checkout/OrderStatus";
import type { BuyerProps } from "@/components/public/05_meeting/checkout/ConferenceGate";

const nav = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => nav }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
const props = {
  event: { id: "e" },
  profile: { id: "a", categoryCode: "general", displayName: "Guest" },
  link: (mode: string, id?: string) => mode + "/" + (id ?? ""),
  refresh: vi.fn(),
  expire: vi.fn(),
} as unknown as BuyerProps;
const priceButton = () => screen.getByRole("button", { name: "ตรวจสอบราคาและที่นั่ง" });
function ticket(id: string, amount: string | null = "0.00", reasonCode: string | null = null) {
  return {
    ticketId: id,
    ticketName: "Ticket-" + id,
    kind: id === "P" ? "primary" : "supplementary",
    amount,
    canPurchase: !reasonCode,
    reasonCode,
    sessionMode: "all",
    sessions: [],
    availability: { remaining: 10 },
  };
}
const quote = (id: string, amount: string) =>
  Response.json({
    previewId: id,
    items: [{ ticketTypeId: "S", ticketName: "Ticket-S", amount }],
    totalAmount: amount,
    addedSessionIds: [],
    cutoffAt: new Date(),
  });
type OfferFixture = Omit<ReturnType<typeof ticket>, "sessions"> & {
  invitationId?: string;
  sessions: { id: string; name: string; canPurchase: boolean; startAt: string }[];
};
function setup(data: OfferFixture[], options: object = {}, handle?: (url: string, body: unknown) => Response) {
  const api = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith("ticket-offerings")) return Response.json({ data, ...options });
    if (url.endsWith("attendee-categories"))
      return Response.json({ data: [{ id: "general", code: "general", nameTh: "บุคคลทั่วไป" }] });
    if (handle) return handle(url, init?.body ? JSON.parse(String(init.body)) : null);
    throw Error("Unexpected cart request");
  });
  vi.stubGlobal("fetch", api);
  render(<EventCart {...props} />);
  return api;
}

it("shows the included primary first and updates the estimate only for selected extras", async () => {
  setup([ticket("S", "150.00"), ticket("P", "800.00")]);
  expect(await screen.findByText("ยอดประมาณ 800 บาท")).toBeVisible();
  expect(
    screen.getByText("Ticket-P").compareDocumentPosition(screen.getByText("Ticket-S")) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(screen.getByRole("progressbar", { name: "เลือกบัตร" })).toHaveAttribute("aria-valuemax", "3");
  fireEvent.click(screen.getByRole("checkbox", { name: /Ticket-S/ }));
  expect(screen.getByText("ยอดประมาณ 950 บาท")).toBeVisible();
});

it("T01 T02 T03 T11 one P is required, the total limit includes P and no quantity is offered", async () => {
  const api = setup([ticket("P"), ...Array.from({ length: 20 }, (_, i) => ticket("S" + i))]);
  const boxes = await screen.findAllByRole("checkbox");
  expect(screen.queryByRole("checkbox", { name: /Ticket-P/ })).toBeNull();
  expect(screen.getByText(/รวมในรายการนี้โดยอัตโนมัติ/)).toBeVisible();
  expect(boxes).toHaveLength(20);
  expect(screen.queryByRole("spinbutton")).toBeNull();
  boxes.slice(0, 19).forEach((b) => fireEvent.click(b));
  expect(priceButton()).toHaveProperty("disabled", false);
  expect(boxes[19]).toHaveProperty("disabled", true);
  expect(screen.getByText(/เลือกได้ไม่เกิน 20 รายการ/)).toBeTruthy();
  fireEvent.click(boxes[1]);
  expect(boxes[19]).toHaveProperty("disabled", false);
  expect(api).toHaveBeenCalledTimes(2);
});

it("T05 T06 T07 T12 T16 only the new free supplement is previewed and goes directly to success", async () => {
  const api = setup(
    [ticket("P", null, "ALREADY_REGISTERED"), ticket("S1", "500", "ALREADY_REGISTERED"), ticket("S")],
    { hasConfirmedPrimary: true },
    (url) => (url.endsWith("/preview") ? quote("q", "0.00") : Response.json({ orderId: "o", status: "paid" })),
  );
  const [s] = await screen.findAllByRole("checkbox");
  expect(screen.getAllByText("มีบัตรแล้ว")).toHaveLength(2);
  expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  expect(screen.getByRole("link", { name: /ดูบัตรของฉัน/ })).toBeTruthy();
  fireEvent.click(s);
  fireEvent.click(priceButton());
  const submit = await screen.findByRole("button", { name: "ยืนยันการลงทะเบียน" });
  expect(screen.queryByText("ข้อมูลใบกำกับภาษี")).toBeNull();
  expect(screen.queryByText("QR Prompt pay")).toBeNull();
  fireEvent.click(submit);
  await waitFor(() => expect(nav.push).toHaveBeenCalledWith("success/o"));
  expect(JSON.parse(String(api.mock.calls[2][1]?.body))).toEqual({
    eventId: "e",
    items: [{ ticketTypeId: "S", selectedSessionIds: [] }],
  });
  expect(api.mock.calls.some(([url]) => url.includes("payment"))).toBe(false);
});

it("T08 T09 pending payment opens the existing order and disables new purchases", async () => {
  const api = setup([ticket("P")], { pendingOrderId: "hold", hasConfirmedPrimary: true }, () =>
    Response.json({
      orderId: "hold",
      eventId: "e",
      status: "awaitingPayment",
      expiresAt: new Date(Date.now() + 180_000),
    }),
  );
  expect((await screen.findByRole("link", { name: "ชำระต่อ" })).getAttribute("href")).toBe("payment/hold");
  expect(await screen.findByText(/ชำระภายใน/)).toBeTruthy();
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(api.mock.calls.every(([, init]) => init?.method === "GET")).toBe(true);
});

it("T15 a missing primary price does not become zero and inactive offers cannot submit", async () => {
  setup([ticket("P", null, "PRICE_NOT_AVAILABLE"), ticket("S", "500", "PRIMARY_TICKET_REQUIRED")]);
  const boxes = await screen.findAllByRole("checkbox");
  expect(boxes.every((b) => (b as HTMLInputElement).disabled)).toBe(true);
  expect(screen.getByText("ไม่มีราคา")).toBeTruthy();
  expect(screen.getByText(/ไม่มีราคาสำหรับกลุ่ม/)).toBeTruthy();
  expect(priceButton()).toHaveProperty("disabled", true);
});

it("T10 rejects an order for a different event before displaying a summary or requesting a QR", async () => {
  const api = vi.fn(async () => Response.json({ eventId: "foreign", status: "paid", number: "PRIVATE-ORDER" }));
  vi.stubGlobal("fetch", api);
  render(<OrderStatus {...props} mode="success" orderId="foreign-order" />);
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.queryByText(/PRIVATE-ORDER/)).toBeNull();
  expect(api).toHaveBeenCalledTimes(1);
});

it.each(["pending", "rejected", "approved"])(
  "G05 G06 T14 %s proof keeps the current primary price and identifies the unavailable supplement",
  async (status) => {
    const api = vi.fn(async (url: string) =>
      url.endsWith("ticket-offerings")
        ? Response.json({ data: [ticket("P", "2000.00"), ticket("S", null, "PRICE_NOT_AVAILABLE")] })
        : Response.json({
            data: [
              { id: "general", nameTh: "บุคคลทั่วไป" },
              { id: "student", authChannel: "public", requiresDocument: true, nameTh: "นักศึกษา" },
            ],
          }),
    );
    vi.stubGlobal("fetch", api);
    render(
      <EventCart
        {...props}
        profile={{
          ...props.profile,
          attendeeCategoryId: "general",
          categoryApplication: { categoryId: "student", status, reason: "แก้ไขหลักฐาน" },
        }}
      />,
    );
    expect(await screen.findByText(/ไม่มีราคาสำหรับกลุ่มบุคคลทั่วไป · Ticket-S/)).toBeTruthy();
    expect(screen.getByText(/2,000.00/)).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: /Ticket-S/ })).toHaveProperty("disabled", true);
    expect(priceButton()).toHaveProperty("disabled", false);
    expect(screen.queryByText(/ขอราคาสำหรับกลุ่มอื่น|กำลังตรวจหลักฐาน|แก้ไขหลักฐาน|กลุ่มที่ขอ/)).toBeNull();
    expect(api).toHaveBeenCalledTimes(2);
  },
);

it("T18 an ended event retains the card, without offering more purchases", async () => {
  const event = { ...props.event, availability: { ...props.event.availability, status: "ended" as const } };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.endsWith("ticket-offerings")) return Response.json({ data: [ticket("P")] });
      if (url.endsWith("attendee-categories")) return Response.json({ data: [] });
      return Response.json({
        eventId: "e",
        status: "confirmed",
        code: "HISTORY",
        qrPayload: "synthetic",
        tickets: [],
        days: [],
        sessions: [],
      });
    }),
  );
  const cart = render(<EventCart {...props} event={event} />);
  expect(await screen.findByText("งานประชุมสิ้นสุดแล้ว")).toBeTruthy();
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(screen.getByRole("link", { name: "ดูบัตรของฉัน" })).toBeVisible();
  cart.unmount();
  render(<OrderStatus {...props} event={event} mode="success" />);
  expect(await screen.findByTestId("registration-code")).toHaveTextContent("HISTORY");
  expect(screen.queryByRole("link", { name: "ซื้อกิจกรรมเพิ่ม" })).toBeNull();
});

it("G06 O09 keeps selected supplements after price changes and waits for explicit reconfirmation", async () => {
  const supplement = ticket("S", "500.00");
  let attempts = 0;
  const api = setup([supplement], { hasConfirmedPrimary: true }, (url) => {
    if (url.endsWith("/preview")) return quote("quote" + attempts, supplement.amount!);
    attempts++;
    supplement.amount = "600.00";
    return Response.json({ status: 409, code: "PRICE_CHANGED", title: "Reconfirm" }, { status: 409 });
  });
  fireEvent.click(await screen.findByRole("checkbox"));
  fireEvent.click(priceButton());
  fireEvent.click(await screen.findByRole("button", { name: "ยืนยันและชำระเงิน" }));
  await screen.findByText(/600\.00/);
  expect(screen.getByRole("checkbox")).toHaveProperty("checked", true);
  expect(screen.queryByRole("button", { name: "ยืนยันและชำระเงิน" })).toBeNull();
  fireEvent.click(priceButton());
  await screen.findByRole("button", { name: "ยืนยันและชำระเงิน" });
  expect(api.mock.calls.filter(([url]) => url.endsWith("/orders"))).toHaveLength(1);
  expect(nav.push).not.toHaveBeenCalled();
});

it("O07 delivery failure and a failed retry never hide the one QR or duplicate earlier tickets", async () => {
  const api = vi.fn(async (url: string) => {
    if (url.endsWith("/orders/latest"))
      return Response.json({
        orderId: "latest",
        number: "Latest",
        eventId: "e",
        status: "paid",
        emailStatus: "failed",
        items: [{ ticketTypeId: "s", ticketName: "New session", amount: "500" }],
        totalAmount: "500",
      });
    if (url.endsWith("/messages"))
      return Response.json({ status: 503, code: "MAIL_UNAVAILABLE", title: "Retry" }, { status: 503 });
    return Response.json({
      eventId: "e",
      status: "confirmed",
      code: "EVENT-CODE",
      qrPayload: "synthetic",
      tickets: [
        { id: "a", ticketName: "Earlier admission" },
        { id: "b", ticketName: "New session" },
      ],
      days: [],
      sessions: [],
    });
  });
  vi.stubGlobal("fetch", api);
  render(<OrderStatus {...props} mode="success" orderId="latest" />);
  fireEvent.click(await screen.findByRole("button", { name: "ส่งอีเมลอีกครั้ง" }));
  await screen.findByText(/ยังส่งอีเมลไม่ได้/);
  expect(screen.getAllByRole("img", { name: /QR/ })).toHaveLength(1);
  expect(screen.getByTestId("registration-code")).toHaveTextContent("EVENT-CODE");
  expect(screen.getByText("Earlier admission")).toBeTruthy();
  expect(screen.getAllByText("New session")).toHaveLength(2);
  expect(api.mock.calls.filter(([url]) => url.endsWith("messages"))).toHaveLength(1);
});

it("M07 old success links show only the central QR when this owner's tickets include the exact migrated order", async () => {
  const api = vi.fn(async (url: string) => {
    if (url.endsWith("/orders/old")) return Response.json({ status: 404, code: "RESOURCE_NOT_FOUND" }, { status: 404 });
    if (url.endsWith("/registration"))
      return Response.json({
        eventId: "e",
        status: "confirmed",
        code: "CENTRAL",
        qrPayload: "CENTRAL",
        tickets: [{ id: "s", orderId: "old", ticketName: "Workshop" }],
        days: [],
        sessions: [],
      });
    throw Error("No v1 order or QR request");
  });
  vi.stubGlobal("fetch", api);
  render(<OrderStatus {...props} mode="success" orderId="old" />);
  expect(await screen.findByTestId("registration-code")).toHaveTextContent("CENTRAL");
  expect(screen.getAllByRole("img", { name: /QR/ })).toHaveLength(1);
  expect(api).toHaveBeenCalledTimes(2);
});
it("S10 invalidates a stale quote when a session closes before confirmation", async () => {
  const s = ticket("S", "10.00");
  const api = setup([s], { hasConfirmedPrimary: true }, (url) => {
    if (url.endsWith("/preview")) return quote("q", "10.00");
    Object.assign(s, { reasonCode: "SESSION_CLOSED", canPurchase: false });
    return Response.json(
      { status: 409, code: "SESSION_CLOSED", meta: { ticketTypeId: "S", sessionName: "Lab" } },
      { status: 409 },
    );
  });
  fireEvent.click(await screen.findByRole("checkbox"));
  fireEvent.click(priceButton());
  fireEvent.click(await screen.findByRole("button", { name: "ยืนยันและชำระเงิน" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Lab");
  expect(await screen.findByRole("checkbox")).toBeDisabled();
  expect(screen.queryByRole("button", { name: "ยืนยันและชำระเงิน" })).toBeNull();
  expect(api.mock.calls.filter(([url]) => url.endsWith("/orders"))).toHaveLength(1);
});
it("I10 a full invited workshop requires the recipient to explicitly continue with the primary only", async () => {
  setup([
    { ...ticket("P"), invitationId: "invite" },
    { ...ticket("S", "0.00", "CAPACITY_EXHAUSTED"), invitationId: "invite" },
  ]);
  await screen.findByText("Ticket-S");
  expect(priceButton()).toBeDisabled();
  fireEvent.click(screen.getByRole("checkbox", { name: /รับเฉพาะบัตรที่ยังเลือกได้/ }));
  expect(priceButton()).toBeEnabled();
});
it("groups public prices by ticket and currency, showing equal buyer rates once", async () => {
  const row = (ticketId: string, categoryName: string, amount: string, currency = "THB") => ({
    ticketId,
    ticketName: "Ticket " + ticketId,
    kind: ticketId === "P" ? "primary" : "supplementary",
    categoryName,
    categoryCode: categoryName,
    amount,
    currency,
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({
        data: [
          row("S", "ทั่วไป", "0.00"),
          row("P", "ทั่วไป", "900.00"),
          row("P", "นักศึกษา", "900"),
          row("P", "ทั่วไป", "900.00"),
          row("P", "เภสัชกร", "800"),
          row("S", "นักศึกษา", "0"),
          row("S", "เภสัชกร", "0"),
          row("X", "ทั่วไป", "900"),
          row("X", "เภสัชกร", "900", "USD"),
        ],
      }),
    ),
  );
  render(<PublicPrices event={props.event} />);
  await screen.findByText("Ticket P");
  expect(screen.getAllByRole("heading", { level: 4 }).map((el) => el.textContent)).toEqual([
    "Ticket P",
    "Ticket S",
    "Ticket X",
  ]);
  expect(screen.getByText("ทั่วไป, นักศึกษา")).toBeVisible();
  expect(screen.getByText("ฟรี")).toBeVisible();
  expect(screen.getAllByRole("definition")).toHaveLength(5);
  expect(screen.getByText("ทั่วไป")).toBeVisible();
});

it("lists shared buyers once when every add-on has a single rate for all primary groups", async () => {
  const data = ["P", "S", "X"].flatMap((id) =>
    ["ทั่วไป", "เภสัชกร"].map((categoryName) => ({
      ...ticket(id, id === "S" ? "0.00" : "150.00"),
      categoryName,
      categoryCode: categoryName,
      currency: "THB",
    })),
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ data })),
  );
  render(<PublicPrices event={props.event} />);
  expect(await screen.findByText("ทั่วไป, เภสัชกร")).toBeVisible();
  expect(screen.getByText(/ทุกกลุ่มข้างต้น/)).toBeVisible();
  expect(screen.getByText("Ticket-S")).toBeVisible();
  expect(screen.getByText("Ticket-X")).toBeVisible();
  expect(screen.getAllByRole("definition")).toHaveLength(3);
});

it("I12 public workshop prices disclose a mandatory invited primary without requiring login", async () => {
  const api = vi.fn(async () =>
    Response.json({
      primaryInvitationOnly: true,
      data: [
        {
          ticketId: "S",
          ticketName: "Workshop",
          kind: "supplementary",
          categoryCode: "general",
          categoryName: "ทั่วไป",
          amount: "500.00",
          currency: "THB",
        },
      ],
    }),
  );
  vi.stubGlobal("fetch", api);
  render(<PublicPrices event={props.event} />);
  expect(await screen.findByText(/บัตรหลักเฉพาะผู้ได้รับเชิญ/)).toBeTruthy();
  expect(screen.getByText(/Workshop/)).toBeTruthy();
  expect(api).toHaveBeenCalledTimes(1);
  expect(api).toHaveBeenCalledWith(
    "/api/conference/public/events/e/ticket-offerings",
    expect.objectContaining({ method: "GET" }),
  );
});

it("M07 a missing order cannot open a card from another order", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.endsWith("/orders/other")
        ? Response.json({ status: 404, code: "RESOURCE_NOT_FOUND" }, { status: 404 })
        : Response.json({
            eventId: "e",
            status: "confirmed",
            code: "HIDDEN",
            qrPayload: "HIDDEN",
            tickets: [{ orderId: "own" }],
            days: [],
            sessions: [],
          }),
    ),
  );
  render(<OrderStatus {...props} mode="success" orderId="other" />);
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.queryByText("HIDDEN")).toBeNull();
  expect(screen.queryByRole("img", { name: /QR/ })).toBeNull();
});
it("S02 S06 rejects a duplicate primary variant but permits a complementary one", async () => {
  const sessions = ["Morning", "Noon"].map((id) => ({
    id,
    name: id,
    canPurchase: true,
    startAt: new Date().toISOString(),
  }));
  const api = setup([{ ...ticket("P"), sessionMode: "one", sessions }, ticket("S")], {}, (_url, body) => {
    const { items } = body as { items: { selectedSessionIds: string[] }[] };
    if (items[0].selectedSessionIds[0] === "Morning")
      return Response.json(
        { status: 409, code: "NO_ADDITIONAL_SESSION", meta: { ticketTypeId: "S", sessions: ["Morning"] } },
        { status: 409 },
      );
    return quote("q", "0.00");
  });
  fireEvent.click(await screen.findByRole("checkbox", { name: /Ticket-S/ }));
  expect(priceButton()).toBeDisabled();
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "Morning" } });
  fireEvent.click(priceButton());
  expect(await screen.findByRole("alert")).toHaveTextContent("Ticket-S · Morning");
  expect(screen.queryByRole("button", { name: "ยืนยันการลงทะเบียน" })).toBeNull();
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "Noon" } });
  fireEvent.click(priceButton());
  expect(await screen.findByRole("button", { name: "ยืนยันการลงทะเบียน" })).toBeEnabled();
  expect(api.mock.calls.filter(([url]) => url.endsWith("/orders"))).toHaveLength(0);
});

it.each(["awaitingPayment", "expired", "underReview"])(
  "keeps the confirmed pass separate from an add-on that is %s",
  async (status) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        Response.json(
          url.endsWith("/orders/add")
            ? {
                orderId: "add",
                eventId: "e",
                number: "ADD-1",
                status,
                expiresAt: new Date(Date.now() + 120000),
                items: [{ ticketTypeId: "s", ticketName: "Extra", amount: "150" }],
                totalAmount: "150",
              }
            : {
                eventId: "e",
                status: "confirmed",
                code: "OLD-PASS",
                qrPayload: "original",
                pendingOrderId: status === "expired" ? null : "add",
                tickets: [{ id: "main", kind: "primary", ticketName: "All days", amount: "900" }],
                days: [],
                sessions: [],
              },
        ),
      ),
    );
    render(<OrderStatus {...props} mode="payment" orderId="add" />);
    expect(await screen.findByTestId("registration-code")).toHaveTextContent("OLD-PASS");
    expect(screen.getByText("บัตรที่ยืนยันแล้ว")).toBeVisible();
    expect(screen.getAllByRole("img", { name: /QR/ })).toHaveLength(1);
    expect(screen.getByText("Extra")).toBeVisible();
    expect(screen.queryByText(/900/)).toBeNull();
    expect(Boolean(screen.queryByRole("button", { name: "ยืนยันและชำระเงิน" }))).toBe(status === "awaitingPayment");
  },
);

it("uses the sole e-service payment method and starts payment once from the review", async () => {
  const api = setup([ticket("S", "150.00")], { hasConfirmedPrimary: true }, (url) => {
    if (url.endsWith("/preview")) return quote("q", "150.00");
    if (url.endsWith("/orders")) return Response.json({ orderId: "new", status: "awaitingPayment" });
    if (url.endsWith("/payment-attempts")) return Response.json({ mode: "mock", attemptId: "mock-a" });
    throw Error(url);
  });
  fireEvent.click(await screen.findByRole("checkbox"));
  fireEvent.click(priceButton());
  await screen.findByText("QR Prompt pay");
  expect(screen.queryByRole("radio")).toBeNull();
  expect(screen.getByRole("columnheader", { name: "จำนวน" })).toBeVisible();
  const confirm = screen.getByRole("button", { name: "ยืนยันและชำระเงิน" });
  expect(confirm).toBeEnabled();
  const toggle = screen.getByRole("checkbox", { name: "ขอใบกำกับภาษี" });
  expect(toggle).not.toBeChecked();
  expect(screen.queryByRole("button", { name: "นิติบุคคล" })).toBeNull();
  fireEvent.click(toggle);
  expect(screen.getByRole("button", { name: "บุคคลธรรมดา" })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: "นิติบุคคล" }));
  expect(screen.getByRole("button", { name: "นิติบุคคล" })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(toggle);
  fireEvent.click(confirm);
  await waitFor(() => expect(nav.push).toHaveBeenCalledWith("payment/new"));
  expect(JSON.parse(String(api.mock.calls.find(([url]) => url.endsWith("/orders"))?.[1]?.body))).not.toHaveProperty(
    "taxInvoice",
  );
  expect(api.mock.calls.filter(([url]) => url.endsWith("/payment-attempts"))).toHaveLength(1);
  expect(sessionStorage.getItem("conference:mock:new")).toBe("mock-a");
  sessionStorage.removeItem("conference:mock:new");
});

it("opens the existing order if the initial payment attempt fails, without repeating the purchase", async () => {
  const api = setup([ticket("S", "150.00")], { hasConfirmedPrimary: true }, (url) => {
    if (url.endsWith("/preview")) return quote("q", "150.00");
    if (url.endsWith("/orders")) return Response.json({ orderId: "held", status: "awaitingPayment" });
    return Response.json({ code: "UNAVAILABLE", status: 503 }, { status: 503 });
  });
  fireEvent.click(await screen.findByRole("checkbox"));
  fireEvent.click(priceButton());
  fireEvent.click(await screen.findByRole("button", { name: "ยืนยันและชำระเงิน" }));
  await waitFor(() => expect(nav.push).toHaveBeenCalledWith("payment/held"));
  expect(api.mock.calls.filter(([url]) => url.endsWith("/orders"))).toHaveLength(1);
  expect(api.mock.calls.filter(([url]) => url.endsWith("/payment-attempts"))).toHaveLength(1);
  expect(sessionStorage.getItem("conference:mock:held")).toBeNull();
});

it("shows the logo-only mock card and retries a failed attempt on the same order", async () => {
  const order = {
    orderId: "demo",
    eventId: "e",
    status: "awaitingPayment",
    paymentState: "pending",
    expiresAt: new Date(Date.now() + 120000),
    number: "DEMO-01",
    totalAmount: "1050.00",
    currency: "THB",
    items: [{ ticketTypeId: "P", ticketName: "All days", kind: "primary", amount: "1050.00" }],
  };
  const api = vi.fn(async (url: string) => {
    if (url.endsWith("/orders/demo")) return Response.json(order);
    if (url.endsWith("/registration")) return Response.json({ eventId: "e", status: "none", pendingOrderId: "demo" });
    if (url.endsWith("/first/mock-confirmations"))
      return Response.json({ order: { ...order, paymentState: "failed" } });
    if (url.endsWith("/orders/demo/payment-attempts")) return Response.json({ mode: "mock", attemptId: "second" });
    throw Error(url);
  });
  vi.stubGlobal("fetch", api);
  const restore = mockDialogs();
  sessionStorage.setItem("conference:mock:demo", "first");
  try {
    render(<OrderStatus {...props} mode="payment" orderId="demo" />);
    expect(await screen.findByText("Thai QR Payment")).toBeVisible();
    expect(screen.queryByText("QR PromptPay")).toBeNull();
    expect(screen.getByRole("timer")).toHaveTextContent(/0[12]:/);
    expect(screen.queryByRole("img", { name: "QR สำหรับเข้างาน" })).toBeNull();
    expect(screen.getByText(/QR ตัวอย่าง/)).toBeVisible();
    expect(screen.getByRole("heading", { name: "รายละเอียดคำสั่งซื้อ" })).toBeVisible();
    expect(screen.getByText("DEMO-01")).toBeVisible();
    expect(screen.queryByText("ดูบัตรที่ยืนยันแล้ว")).toBeNull();
    expect(screen.getByText("DEMO-01").closest("details")).toBeNull();
    expect(screen.getByRole("button", { name: "คัดลอกเลขที่คำสั่งซื้อ" })).toBeVisible();
    expect(screen.getByText("All days")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "จำลองชำระไม่สำเร็จ" }));
    expect(screen.getByText("กำลังตรวจสอบการชำระเงิน")).toBeVisible();
    fireEvent.click(await screen.findByRole("button", { name: "ลองอีกครั้ง" }));
    await waitFor(() => expect(sessionStorage.getItem("conference:mock:demo")).toBe("second"));
    expect(screen.getByRole("button", { name: "จำลองชำระสำเร็จ" })).toBeEnabled();
    expect(api).toHaveBeenCalledTimes(4);
  } finally {
    restore();
    sessionStorage.removeItem("conference:mock:demo");
  }
});
function mockDialogs() {
  // jsdom does not implement the native modal dialog methods.
  const proto = HTMLDialogElement.prototype;
  const methods = Object.getOwnPropertyDescriptors(proto);
  Object.defineProperties(proto, {
    showModal: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true;
      },
    },
    close: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = false;
      },
    },
  });

  return () => {
    cleanup();
    for (const name of ["showModal", "close"] as const) {
      if (methods[name]) Object.defineProperty(proto, name, methods[name]);
      else Reflect.deleteProperty(proto, name);
    }
  };
}

it("validates inline invoices and keeps the two taxpayer types separate", async () => {
  const api = setup([ticket("S", "150.00")], { hasConfirmedPrimary: true }, () => quote("q", "150.00"));
  fireEvent.click(await screen.findByRole("checkbox"));
  fireEvent.click(priceButton());
  const toggle = await screen.findByRole("checkbox", { name: "ขอใบกำกับภาษี" });
  fireEvent.click(toggle);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByText("ระบุข้อมูล")).toBeNull();
  const field = () => screen.getByPlaceholderText("13 หลัก");
  fireEvent.change(field(), { target: { value: "1234567890123" } });
  fireEvent.click(screen.getByRole("button", { name: "นิติบุคคล" }));
  expect(field()).toHaveValue("");
  fireEvent.click(screen.getByRole("button", { name: "ยืนยันและชำระเงิน" }));
  expect(screen.getByText("เลขประจำตัวผู้เสียภาษีต้องมี 13 หลัก")).toBeVisible();
  expect(screen.getByText("กรุณาเลือกสำนักงานใหญ่หรือสาขา")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "บุคคลธรรมดา" }));
  expect(field()).toHaveValue("1234567890123");
  fireEvent.click(toggle);
  expect(screen.queryByPlaceholderText("13 หลัก")).toBeNull();
  fireEvent.click(toggle);
  expect(field()).toHaveValue("1234567890123");
  expect(api.mock.calls.filter(([url]) => url.endsWith("/orders"))).toHaveLength(0);
});

it("marks every required invoice field and warns on blur without validating untouched fields", async () => {
  setup([ticket("S", "150.00")], { hasConfirmedPrimary: true }, () => quote("q", "150.00"));
  fireEvent.click(await screen.findByRole("checkbox"));
  fireEvent.click(priceButton());
  fireEvent.click(await screen.findByRole("checkbox", { name: "ขอใบกำกับภาษี" }));
  fireEvent.click(screen.getByRole("button", { name: "นิติบุคคล" }));
  fireEvent.change(screen.getByRole("combobox", { name: "ประเภทสาขา" }), { target: { value: "branch" } });
  const province = screen.getByRole("combobox", { name: "จังหวัด" });
  expect(province.querySelectorAll("option")).toHaveLength(78);
  const fields = [...screen.getAllByRole("textbox"), ...screen.getAllByRole("combobox")];
  expect(fields).toHaveLength(11);
  expect(screen.queryByRole("alert")).toBeNull();
  for (const input of fields) {
    expect(input).toBeRequired();
    expect(input.parentElement?.querySelector("label")).toHaveTextContent("*");
    if ((input as HTMLInputElement).value) continue;
    fireEvent.focus(input);
    fireEvent.blur(input);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(/กรุณา(เลือก|กรอก)/);
    fireEvent.change(input, { target: { value: input === province ? "เชียงใหม่" : "1" } });
    expect(input).toHaveAttribute("aria-invalid", "false");
  }
});

it.each([0, 1, 5])("groups %i activities by Bangkok day with a single pass and visible paid orders", async (n) => {
  const sessions = [
    "2027-01-19T03:00Z",
    "2027-01-18T08:00Z",
    "2027-01-17T17:30Z",
    "2027-01-17T07:00Z",
    "2027-01-17T02:00Z",
  ]
    .slice(0, n)
    .map((startAt, id) => ({ id: String(id), startAt, name: "Lab " + id, checkedInAt: id === 0 ? startAt : null }));
  const tickets = [
    { id: "p", kind: "primary", ticketName: "Main", orderId: "one" },
    ...sessions.map((s) => ({ id: s.id, kind: "supplementary", ticketName: s.name, orderId: "two" })),
  ];
  const api = vi.fn(async (url: string) => {
    if (url.endsWith("/registration"))
      return Response.json({
        eventId: "e",
        status: "confirmed",
        code: "REG-A",
        qrPayload: "test",
        days: [],
        sessions,
        tickets,
      });
    const id = url.split("/").pop();
    return Response.json({
      eventId: "e",
      orderId: id,
      number: "ORD-" + id,
      status: "paid",
      currency: "THB",
      totalAmount: id === "one" ? "0" : "150",
      items: tickets.filter((t) => t.orderId === id).map((t) => ({ ...t, amount: "0" })),
    });
  });
  vi.stubGlobal("fetch", api);
  render(<OrderStatus {...props} mode="success" orderId={n ? "two" : undefined} />);
  expect(await screen.findByText("ORD-one")).toBeVisible();
  expect(screen.getByText("ไม่มีค่าใช้จ่าย")).toBeVisible();
  expect(screen.getAllByRole("img", { name: "QR สำหรับเข้างาน" })).toHaveLength(1);
  expect(screen.queryByText("ดูบัตรที่ยืนยันแล้ว")).toBeNull();
  expect(document.querySelector("details")).toBeNull();
  expect(api).toHaveBeenCalledTimes(n ? 3 : 2);
  if (!n) expect(screen.queryByText(/กิจกรรมเสริมที่ลงทะเบียน/)).toBeNull();
  else {
    expect(screen.getByText("ORD-two")).toBeVisible();
    expect(screen.getByText(n + " กิจกรรม")).toBeVisible();
    expect(screen.getByText(/เช็กอินแล้ว/)).toBeVisible();
    expect([...document.querySelectorAll("time")].map((t) => t.dateTime)).toEqual(
      sessions.map((s) => s.startAt).sort(),
    );
    if (n === 5) {
      expect(screen.getByText("00:30 น.")).toBeVisible();
      expect(screen.getByText("18 ม.ค. 2570")).toBeVisible();
    }
  }
});
it("keeps the pass visible if another order cannot load and verifies the event before showing it", async () => {
  const api = vi.fn(async (url: string) =>
    url.endsWith("/registration")
      ? Response.json({
          eventId: "e",
          status: "confirmed",
          code: "REG-A",
          qrPayload: "test",
          days: [],
          sessions: [],
          tickets: [{ id: "p", kind: "primary", ticketName: "Main", orderId: "one" }],
        })
      : Response.json({ eventId: "other", orderId: "one", number: "PRIVATE", status: "paid" }),
  );
  vi.stubGlobal("fetch", api);
  render(<OrderStatus {...props} mode="success" />);
  expect(await screen.findByText(/โหลดคำสั่งซื้อไม่สำเร็จ/)).toBeVisible();
  expect(screen.getByTestId("registration-code")).toHaveTextContent("REG-A");
  expect(screen.queryByText("PRIVATE")).toBeNull();
});

it("opens an unobstructed copy of the same admission QR and closes without leaving the pass", async () => {
  const restore = mockDialogs();
  try {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          eventId: "e",
          status: "confirmed",
          code: "REG-ONE",
          qrPayload: "distinct-qr-payload",
          days: [],
          tickets: [],
          sessions: [],
        }),
      ),
    );
    render(<OrderStatus {...props} mode="success" />);
    const button = await screen.findByRole("button", { name: "ขยาย QR Code" });
    const qr = screen.getByRole("img", { name: "QR สำหรับเข้างาน" });
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(button);
    const modal = screen.getByRole("dialog", { name: "QR สำหรับเข้างาน" });
    const large = screen.getByRole("img", { name: "QR สำหรับเข้างานขนาดใหญ่" });
    expect(large.innerHTML).toBe(qr.innerHTML);
    expect(modal).toContainElement(large);
    expect(modal).toHaveTextContent("REG-ONE");
    expect(screen.getByRole("button", { name: "บันทึกบัตรเป็นรูปภาพ" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "ปิดหน้าขยาย" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(button);
    fireEvent.click(modal);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(qr).toBeVisible();
  } finally {
    restore();
  }
});
