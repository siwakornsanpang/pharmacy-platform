"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  claimInvitation,
  ConferenceApiError,
  getCategories,
  getEventOfferings,
  getEventOrder,
  getRegistration,
  previewOrder,
  startPayment,
  submitPreview,
  type Category,
} from "@/lib/conference/api";
import { formatMoney, offeringReason, validateTaxInvoice } from "@/lib/conference/checkout";
import type { EventOfferings, EventOrder, OrderPreview, TaxInvoiceInput } from "@/lib/conference/types";
import type { BuyerProps } from "./ConferenceGate";
import { useCountdown } from "./useCountdown";
import { ConferenceInvoiceCard } from "./ConferenceInvoiceCard";
import { ReceiptText, Ticket, CalendarPlus } from "lucide-react";
import { PaymentMethodCard } from "@/components/public/04_service/e-service/PaymentCards";
import { ReviewTable } from "./ConferencePaymentCards";
import { ConferencePayment } from "./ConferencePayment";
import shell from "@/components/public/04_service/e-service/EServiceShell.module.css";
import ui from "./conference-payment.module.css";
import styles from "./event-pass.module.css";

type Selection = Record<string, string>;
const maxItems = 20;

// Older checkout links can nominate workshops. Only the current event's
// offerings determine tickets, prices, grants and whether checkout is open.
function initialSelection(offers: EventOfferings, params: URLSearchParams): Selection {
  const requested = new Set(
    ["ticketTypeId", "ticketTypeIds", "ticketId"].flatMap((key) => params.getAll(key).flatMap((ids) => ids.split(","))),
  );
  const selection: Selection = {};
  for (const ticket of offers.data) {
    const linked = ticket.kind === "supplementary" && requested.has(ticket.ticketId);
    if (
      (ticket.canPurchase && (ticket.kind === "primary" || ticket.invitationId || linked)) ||
      (linked && ticket.reasonCode === "PRIMARY_TICKET_REQUIRED")
    ) {
      selection[ticket.ticketId] = "";
    }
  }
  return selection;
}

function retainSelection(offers: EventOfferings, previous: Selection): Selection {
  const selection: Selection = {};
  for (const ticket of offers.data) {
    if (!ticket.canPurchase || (ticket.kind !== "primary" && !Object.hasOwn(previous, ticket.ticketId))) continue;
    const sessionId = previous[ticket.ticketId];
    selection[ticket.ticketId] = ticket.sessions.some((s) => s.id === sessionId && s.canPurchase) ? sessionId : "";
  }
  return selection;
}

function PendingDeadline({ orderId, eventId, expire }: { orderId: string; eventId: string; expire: () => void }) {
  const [deadline, setDeadline] = useState<string | null>();
  const seconds = useCountdown(deadline);
  useEffect(() => {
    let active = true;
    getEventOrder(orderId)
      .then((order) => {
        if (active && order.eventId === eventId && order.status === "awaitingPayment") setDeadline(order.expiresAt);
      })
      .catch((error) => {
        if (active && error instanceof ConferenceApiError && error.problem.status === 401) expire();
      });
    return () => {
      active = false;
    };
  }, [eventId, orderId, expire]);
  if (!deadline) return null;
  return (
    <p>
      {seconds > 0
        ? "ชำระภายใน " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") + " นาที"
        : "หมดเวลาชำระเงิน โปรดตรวจสอบรายการเดิม"}
    </p>
  );
}

function time(iso: string) {
  return new Date(iso).toLocaleString("th-TH", {
    timeZone: "Asia/Bangkok",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function EventCart({
  event,
  profile,
  link,
  refresh,
  expire,
  changeBuyer,
  guestFlow,
}: BuyerProps & { changeBuyer?: () => void }) {
  const router = useRouter();
  const [offers, setOffers] = useState<EventOfferings>();
  const [categories, setCategories] = useState<Category[]>([]);
  const [selected, setSelected] = useState<Selection>({});
  const [quote, setQuote] = useState<OrderPreview>();
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [partialAccepted, setPartialAccepted] = useState(false);
  const [problem, setProblem] = useState("");
  const [showInvoiceErrors, setShowInvoiceErrors] = useState(false);
  const [invoice, setInvoice] = useState<TaxInvoiceInput>();
  const [revision, setRevision] = useState(0);
  const pricingCode = profile.categoryCode === "pharmacist" ? "pharmacist" : "general";
  const group = categories.find((c) => c.code === pricingCode)?.nameTh ??
    (pricingCode === "pharmacist" ? "เภสัชกร" : "บุคคลทั่วไป");
  const items = offers?.data.filter((t) => Object.hasOwn(selected, t.ticketId)) ?? [];
  const activities = new Map(offers?.data.flatMap((t) => t.sessions).map((s) => [s.id, s]));
  const paid = quote && Number(quote.totalAmount) > 0;
  const missingInvites =
    offers?.data.filter(
      (t) => t.invitationId && t.kind === "supplementary" && !t.canPurchase && t.reasonCode !== "ALREADY_REGISTERED",
    ) ?? [];
  const partialOffer = missingInvites.length > 0 && items.length > 0 && items.every((t) => t.canPurchase);
  const reviewRequired = offers?.data.some((t) => t.reasonCode === "IDENTITY_REVIEW_REQUIRED");

  useEffect(() => {
    let active = true;
    async function load() {
      const token = new URLSearchParams(location.hash.slice(1)).get("invitation");
      try {
        const data = token ? await claimInvitation(token) : await getEventOfferings(event.id);
        if (!active) return;
        if ("eventId" in data && data.eventId !== event.id) throw Error("Different event");
        if (token) history.replaceState(history.state, "", location.pathname + location.search);
        setOffers(data);
        setSelected((previous) =>
          revision === 0
            ? initialSelection(data, new URLSearchParams(location.search))
            : retainSelection(data, previous),
        );
      } catch (error) {
        if (!active) return;
        if (error instanceof ConferenceApiError && error.problem.status === 401) expire();
        else if (
          error instanceof ConferenceApiError &&
          ["PHARMACIST_LOGIN_REQUIRED", "INVITATION_EXPIRED", "IDENTITY_VERIFICATION_REQUIRED", "IDENTITY_REVIEW_REQUIRED"].includes(
            error.problem.code,
          )
        )
          setProblem(offeringReason(error.problem.code));
        else setProblem(token ? "ใช้คำเชิญนี้ไม่ได้ ตรวจสอบอีเมลของผู้รับหรือติดต่อผู้จัด" : "ยังตรวจราคาไม่ได้");
      }
    }
    void load();
    getCategories()
      .then((r) => {
        if (active) setCategories(r.data);
      })
      .catch(() => {
        if (active) setCategories([]);
      });
    return () => {
      active = false;
    };
  }, [event.id, revision, expire]);

  function report(error: unknown) {
    if (error instanceof ConferenceApiError && error.problem.status === 401) return expire();
    const { code = "", meta } = error instanceof ConferenceApiError ? error.problem : {};
    const ticket = offers?.data.find((t) => t.ticketId === meta?.ticketTypeId);
    const clash = typeof meta?.conflictsWith === "string" ? activities.get(meta.conflictsWith)?.name : undefined;
    const names = Array.isArray(meta?.sessions)
      ? meta.sessions.filter((s) => typeof s === "string").join(", ")
      : undefined;
    const detail = [ticket?.ticketName, typeof meta?.sessionName === "string" ? meta.sessionName : names, clash].filter(
      Boolean,
    );
    setProblem([...detail, offeringReason(code) || "ยังตรวจราคาไม่ได้ กรุณาลองใหม่"].join(" · "));
    if (
      [
        "PRICE_CHANGED",
        "PRICE_NOT_AVAILABLE",
        "PAYMENT_PENDING",
        "CAPACITY_EXHAUSTED",
        "ALREADY_REGISTERED",
        "TICKET_NOT_AVAILABLE",
        "SALE_ENDED",
        "SALE_NOT_STARTED",
        "SESSION_CLOSED",
        "SESSION_UNAVAILABLE",
        "INVITATION_INVALID",
        "INVITATION_EXPIRED",
        "EVENT_NOT_ON_SALE",
        "PRIMARY_TICKET_REQUIRED",
        "IDENTITY_VERIFICATION_REQUIRED",
        "IDENTITY_REVIEW_REQUIRED",
      ].includes(code) ||
      (quote && ["SESSION_OVERLAP", "SESSION_SELECTION_INVALID", "NO_ADDITIONAL_SESSION"].includes(code))
    ) {
      setPartialAccepted(false);
      setOffers(undefined);
      setQuote(undefined);
      setRevision((v) => v + 1);
    }
  }

  async function go(order: EventOrder) {
    if (order.status === "awaitingPayment" && paid && !uncertain) {
      try {
        const attempt = await startPayment(order.orderId, crypto.randomUUID());
        if (attempt.mode === "mock") sessionStorage.setItem("conference:mock:" + order.orderId, attempt.attemptId);
      } catch {
        // The order already exists. Resume on its payment page instead of submitting it again.
      }
    }
    router.push(link(order.status === "paid" ? "success" : "payment", order.orderId));
  }

  async function purchase() {
    if (busy) return;
    if (paid && invoice && Object.keys(validateTaxInvoice(invoice)).length) {
      setShowInvoiceErrors(true);
      requestAnimationFrame(() => document.querySelector<HTMLElement>(`.${ui.invoice} [aria-invalid=true]`)?.focus());
      return;
    }
    setBusy(true);
    setProblem("");
    try {
      if (!quote) {
        const result = await previewOrder({
          eventId: event.id,
          items: items.map((t) => ({
            ticketTypeId: t.ticketId,
            selectedSessionIds: selected[t.ticketId] ? [selected[t.ticketId]] : [],
            invitationId: t.invitationId,
          })),
        });
        setQuote(result);
        if (result.items.some((i) => items.find((t) => t.ticketId === i.ticketTypeId)?.amount !== i.amount)) {
          setProblem("ราคามีการเปลี่ยนแปลง ตรวจสอบยอดใหม่ก่อนยืนยัน");
        }
        return;
      }
      if (uncertain) {
        const card = await getRegistration(event.id);
        if (card.pendingOrderId) return router.push(link("payment", card.pendingOrderId));
        if (quote.items.every((item) => card.tickets.some((t) => t.ticketTypeId === item.ticketTypeId)))
          return router.push(link("success"));
      }
      // The preview is bound to this buyer and doubles as the retry key.
      await go(
        await submitPreview({ previewId: quote.previewId, taxInvoice: paid ? invoice : undefined }, quote.previewId),
      );
    } catch (error) {
      if (quote && (!(error instanceof ConferenceApiError) || error.problem.status >= 500)) {
        setUncertain(true);
        setProblem("ยังไม่ได้รับผลยืนยัน กรุณาตรวจสอบรายการเดิมก่อนทำต่อ");
      } else {
        setUncertain(false);
        report(error);
      }
    } finally {
      setBusy(false);
    }
  }

  const heading = useRef<HTMLHeadingElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const target = problem ? alert.current : heading.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ block: quote && !problem ? "start" : "center" });
  }, [quote, problem]);

  if (!offers)
    return (
      <ConferencePayment guestFlow={guestFlow} event={event} profile={profile} changeBuyer={changeBuyer} step="apply">
        {problem ? (
          <div role="alert">
            {problem}{" "}
            <button className={styles.link} onClick={refresh}>
              ลองใหม่
            </button>
          </div>
        ) : (
          <p role="status">กำลังตรวจราคา…</p>
        )}
      </ConferencePayment>
    );
  if (event.availability?.status === "ended" && !offers.pendingOrderId)
    return (
      <ConferencePayment guestFlow={guestFlow} event={event} profile={profile} changeBuyer={changeBuyer} step="apply">
        <div className={styles.form}>
          <h2>งานประชุมสิ้นสุดแล้ว</h2>
          <Link href={link("success")}>ดูบัตรของฉัน</Link>
        </div>
      </ConferencePayment>
    );
  const disabled =
    busy ||
    reviewRequired ||
    (!quote && partialOffer && !partialAccepted) ||
    items.length === 0 ||
    items.length > maxItems ||
    items.some((t) => !t.canPurchase || (t.sessionMode === "one" && !selected[t.ticketId]));
  const label = busy
    ? "กำลังตรวจสอบ…"
    : uncertain
      ? "ตรวจสอบรายการเดิม"
      : !quote
        ? "ตรวจสอบราคาและที่นั่ง"
        : paid
          ? "ยืนยันและชำระเงิน"
          : "ยืนยันการลงทะเบียน";
  const total = quote
    ? Number(quote.totalAmount)
    : items.reduce((sum, item) => sum + Math.round(Number(item.amount) * 100), 0) / 100;
  const known = quote || (items.length > 0 && items.every((item) => item.canPurchase && item.amount !== null));
  const totalLabel =
    total === 0 ? "ไม่มีค่าใช้จ่าย" : total.toLocaleString("th-TH", { maximumFractionDigits: 2 }) + " บาท";
  const tickets = [...offers.data].sort(
    (a, b) =>
      Number(b.kind === "primary") - Number(a.kind === "primary") ||
      (a.sessions[0]?.startAt ?? "").localeCompare(b.sessions[0]?.startAt ?? ""),
  );
  const primaryIds = new Set(tickets.filter((t) => t.kind === "primary").map((t) => t.ticketId));
  const reviewItems = quote?.items;
  const moreAvailable = tickets.some((t) => t.kind === "supplementary" && t.canPurchase);
  const step = offers.pendingOrderId || quote ? "payment" : "apply";
  return (
    <ConferencePayment
      guestFlow={guestFlow}
      event={event}
      profile={profile}
      group={group}
      rawCards={!!quote}
      step={step}
      free={Boolean(!offers.pendingOrderId && known && total === 0)}
      changeBuyer={busy || uncertain ? undefined : changeBuyer}
      meta={
        offers.pendingOrderId
          ? undefined
          : {
              title: !known
                ? offers.hasConfirmedPrimary
                  ? moreAvailable
                    ? "เลือกกิจกรรมที่ต้องการเพิ่ม"
                    : "ไม่มีกิจกรรมที่ซื้อเพิ่มได้ในขณะนี้"
                  : "ยังคำนวณยอดไม่ได้"
                : (quote ? "ยอดรวม " : "ยอดประมาณ ") + totalLabel,
              subtitle: !known
                ? undefined
                : quote
                  ? paid
                    ? "โหมดจำลอง · ยืนยันก่อน " + time(quote.cutoffAt) + " น. · ยังไม่ได้กันที่นั่ง"
                    : "ตรวจสอบรายการก่อนยืนยัน"
                  : "เลือก " + items.length + " รายการ · ยังไม่ได้จองที่นั่ง",
            }
      }
      actions={
        offers.pendingOrderId
          ? undefined
          : [
              ...(!quote
                ? [{ label: "กลับ", href: "/meeting/" + event.id, disabled: busy }]
                : uncertain
                  ? []
                  : [
                      {
                        label: "แก้ไขรายการ",
                        disabled: busy,
                        onClick: () => {
                          setQuote(undefined);
                          setProblem("");
                        },
                      },
                    ]),
              { label, onClick: purchase, disabled, variant: "primary" },
            ]
      }
    >
      <div className={quote ? ui.review : styles.form}>
        {!quote && (
          <h2 ref={heading} tabIndex={-1} className={shell.cardTitle}>
            <ReceiptText aria-hidden />
            {offers.pendingOrderId ? "รายการที่รอชำระ" : "เลือกบัตร"}
          </h2>
        )}
        {!quote && offers.hasConfirmedPrimary && <Link href={link("success")}>มีบัตรหลักแล้ว · ดูบัตรของฉัน</Link>}
        {reviewRequired && <p role="alert">{offeringReason("IDENTITY_REVIEW_REQUIRED")}</p>}
        {offers.pendingOrderId ? (
          <>
            {!offers.underReview && (
              <PendingDeadline orderId={offers.pendingOrderId} eventId={event.id} expire={expire} />
            )}
            <Link className={styles.primary} href={link("payment", offers.pendingOrderId)}>
              {offers.underReview ? "ตรวจสอบรายการที่รอผล" : "ชำระต่อ"}
            </Link>
          </>
        ) : !quote ? (
          <>
            {tickets.map((t, index) => {
              const chosen = Object.hasOwn(selected, t.ticketId);
              const included = t.kind === "primary";
              const owned = t.reasonCode === "ALREADY_REGISTERED" || (included && offers.hasConfirmedPrimary);
              const Row = included || owned ? "div" : "label";
              return (
                <section key={t.ticketId}>
                  {(index === 0 || tickets[index - 1].kind !== t.kind) && (
                    <h3 className={ui.kind}>
                      {included ? <Ticket size={20} aria-hidden /> : <CalendarPlus size={20} aria-hidden />}
                      {included ? "ตั๋วหลัก" : "กิจกรรมเสริม"}
                      {!included && <small>เลือกได้ตามต้องการ</small>}
                    </h3>
                  )}
                  <div className={ui.ticket} data-selected={(chosen && !included) || undefined}>
                    <Row className={ui.row}>
                      {!included && !owned && (
                        <input
                          type="checkbox"
                          checked={chosen}
                          disabled={!t.canPurchase || busy || (!chosen && items.length >= maxItems)}
                          onChange={(e) => {
                            const next = { ...selected };
                            if (e.target.checked) next[t.ticketId] = "";
                            else delete next[t.ticketId];
                            setSelected(next);
                            setPartialAccepted(false);
                          }}
                        />
                      )}
                      <strong>{t.ticketName}</strong>
                      {owned ? (
                        <span className={ui.owned}>มีบัตรแล้ว</span>
                      ) : (
                        <strong>
                          {t.amount === null ? "ไม่มีราคา" : Number(t.amount) === 0 ? "ฟรี" : formatMoney(t.amount)}
                        </strong>
                      )}
                    </Row>
                    {included && chosen && !owned && <p className={ui.required}>รวมในรายการนี้โดยอัตโนมัติ</p>}
                    <small>
                      {included ? "เข้าร่วมได้ทุกวัน" : ""}
                      {t.invitationId ? (included ? " · " : "") + "ได้รับเชิญ ยังไม่ได้สำรองที่นั่ง" : ""}
                      {t.canPurchase &&
                        t.availability.remaining !== null &&
                        (included || t.invitationId ? " · " : "") + "เหลือ " + t.availability.remaining + " ที่"}
                    </small>

                    {!owned && !t.canPurchase && t.reasonCode !== "IDENTITY_REVIEW_REQUIRED" && (
                      <p>
                        {t.reasonCode === "PRICE_NOT_AVAILABLE"
                          ? "ไม่มีราคาสำหรับกลุ่ม" + group + " · " + t.ticketName
                          : offeringReason(t.reasonCode)}
                      </p>
                    )}
                    {t.sessionMode === "one" && chosen ? (
                      <label>
                        รอบที่ต้องการ · {t.ticketName}
                        <select
                          value={selected[t.ticketId]}
                          disabled={busy}
                          onChange={(e) => {
                            setSelected({ ...selected, [t.ticketId]: e.target.value });
                            setPartialAccepted(false);
                          }}
                        >
                          <option value="">เลือกรอบ</option>
                          {t.sessions.map((s) => (
                            <option key={s.id} value={s.id} disabled={!s.canPurchase}>
                              {s.name} · {time(s.startAt)} {offeringReason(s.reasonCode)}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      t.sessions.map((s) => (
                        <small key={s.id}>
                          {s.name !== t.ticketName && s.name + " · "}
                          {time(s.startAt)} น.
                        </small>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
            {partialOffer && (
              <label>
                <input
                  type="checkbox"
                  checked={partialAccepted}
                  disabled={busy}
                  onChange={(e) => setPartialAccepted(e.target.checked)}
                />{" "}
                รับเฉพาะบัตรที่ยังเลือกได้ โดยไม่รวม {missingInvites.map((t) => t.ticketName).join(", ")}
              </label>
            )}
            {!offers.data.length && <p>ไม่มีบัตรเปิดขายในขณะนี้</p>}
            {items.length >= maxItems && <p role="status">เลือกได้ไม่เกิน {maxItems} รายการรวมบัตรหลัก</p>}
          </>
        ) : (
          <>
            <ReviewTable
              headingRef={heading}
              currency={quote.currency}
              items={(reviewItems ?? []).map((i) => ({
                id: i.ticketTypeId,
                name: i.ticketName,
                amount: i.amount,
                kind: primaryIds.has(i.ticketTypeId) ? "primary" : "supplementary",
                note: tickets
                  .find((t) => t.ticketId === i.ticketTypeId)
                  ?.sessions.filter((s) => quote.addedSessionIds.includes(s.id))
                  .map((s) => (s.name !== i.ticketName ? s.name + " · " : "") + time(s.startAt) + " น.")
                  .join(" · "),
              }))}
              totalAmount={quote.totalAmount}
            />
            {paid && !uncertain && (
              <>
                <PaymentMethodCard />
                <ConferenceInvoiceCard
                  profile={profile}
                  value={invoice}
                  onChange={(next) => {
                    if (next?.taxpayerType !== invoice?.taxpayerType) setShowInvoiceErrors(false);
                    setInvoice(next);
                  }}
                  disabled={busy}
                  showErrors={showInvoiceErrors}
                />
              </>
            )}
          </>
        )}
        {problem && (
          <p ref={alert} tabIndex={-1} className={styles.error} role="alert">
            {problem}
          </p>
        )}
      </div>
    </ConferencePayment>
  );
}
