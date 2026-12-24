"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdmissionPass, OrderHistory } from "./AdmissionPass";
import shell from "@/components/public/04_service/e-service/EServiceShell.module.css";
import type { EServiceActionBarProps } from "@/components/public/04_service/e-service/EServiceActionBar";
import {
  ConferenceApiError,
  confirmEventMock,
  getEventOrder,
  getRegistration,
  sendOrderMessage,
  startPayment,
} from "@/lib/conference/api";
import { formatMoney } from "@/lib/conference/checkout";
import type { EventOrder, EventRegistration } from "@/lib/conference/types";
import type { BuyerProps } from "./ConferenceGate";
import { useCountdown } from "./useCountdown";
import styles from "./event-pass.module.css";
import ui from "./conference-payment.module.css";
import { ConferencePayment } from "./ConferencePayment";
import { MockPayment, type MockPhase } from "./MockPayment";
import { PaymentMethodCard } from "@/components/public/04_service/e-service/PaymentCards";
import { countdownText, OrderSummaryCard, PaymentTerminalCard } from "./ConferencePaymentCards";

type Props = BuyerProps & { mode: "success" | "payment"; changeBuyer?: () => void; orderId?: string };
type State = { order?: EventOrder; card: EventRegistration };

export function OrderStatus({ event, profile, guestFlow, changeBuyer, orderId, mode, link, expire, refresh }: Props) {
  const [result, setResult] = useState<State>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<MockPhase>();
  const [attempt, setAttempt] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  const order = result?.order;
  const card = result?.card;
  const seconds = useCountdown(order?.expiresAt);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        // A migrated v1 order has no v2 order row. Only a matching ticket on
        // this owner's central card can satisfy the old link. Never reuse a v1 QR.
        const order = orderId
          ? await getEventOrder(orderId).catch((err) => {
              if (
                err instanceof ConferenceApiError &&
                err.problem.status === 404 &&
                err.problem.code === "RESOURCE_NOT_FOUND"
              )
                return undefined;
              throw err;
            })
          : undefined;
        if (order && order.eventId !== event.id) throw Error("Order mismatch");
        const card = await getRegistration(event.id);
        if (card.eventId !== event.id) throw Error("Card mismatch");
        if (orderId && !order && (card.status !== "confirmed" || !card.tickets.some((t) => t.orderId === orderId)))
          throw Error("Order mismatch");
        if (active) {
          let saved = "";
          if (order) {
            try {
              const key = "conference:mock:" + order.orderId;
              if (order.status === "awaitingPayment" && order.paymentState === "pending")
                saved = sessionStorage.getItem(key) ?? "";
              else sessionStorage.removeItem(key);
            } catch {
              /* Storage disabled. Payment can still be resumed manually. */
            }
          }
          setAttempt(saved);
          setResult({ order, card });
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof ConferenceApiError && err.problem.status === 401) expire();
        else setError("เปิดรายการนี้ไม่ได้ กรุณาตรวจสอบบัญชีและงานประชุม");
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [event.id, orderId, expire]);

  const destination = phase === "success" && order ? link("success", order.orderId) : undefined;
  useEffect(() => {
    if (!destination) return;
    const timer = window.setTimeout(() => router.replace(destination), 1600);
    return () => window.clearTimeout(timer);
  }, [destination, router]);

  async function pay(outcome?: "succeeded" | "failed") {
    if (busy || !order || !seconds || phase === "success" || (outcome && !attempt)) return;
    if (outcome || phase === "failed") setPhase("checking");
    setBusy(true);
    setError("");
    try {
      if (!outcome) {
        const started = await startPayment(order.orderId, crypto.randomUUID());
        if (started.mode === "mock") {
          try {
            sessionStorage.setItem("conference:mock:" + order.orderId, started.attemptId);
          } catch {
            /* The current tab can continue without reload support. */
          }
          setAttempt(started.attemptId);
          setPhase(undefined);
        } else setError("ช่องทางชำระเงินนี้ยังไม่พร้อมให้บริการ");
      } else {
        const { order: updated } = await confirmEventMock(order.orderId, attempt, outcome, crypto.randomUUID());
        if (updated.status === "paid") setPhase("success");
        else if (updated.status === "awaitingPayment" && updated.paymentState === "failed") setPhase("failed");
        else {
          setPhase(undefined);
          setAttempt("");
          refresh();
        }
      }
    } catch (err) {
      if (err instanceof ConferenceApiError && err.problem.status === 401) expire();
      else setError("ยังยืนยันผลไม่ได้ กรุณาตรวจสอบรายการเดิมก่อนชำระอีกครั้ง");
    } finally {
      setBusy(false);
    }
  }

  if (error || !card)
    return (
      <ConferencePayment
        guestFlow={guestFlow}
        event={event}
        profile={profile}
        changeBuyer={changeBuyer}
        step={mode === "payment" ? "payment" : "result"}
      >
        {error ? (
          <div className={styles.form}>
            <p role="alert">{error}</p>
            <button className={styles.primary} onClick={refresh}>
              ตรวจสอบรายการเดิม
            </button>
            <Link href={link("success")}>ดูบัตรของฉัน</Link>
          </div>
        ) : (
          <p role="status">กำลังตรวจสอบรายการ…</p>
        )}
      </ConferencePayment>
    );

  const payable = order?.status === "awaitingPayment" && seconds > 0;
  const paid = order?.status === "paid";
  const underReview = order?.status === "underReview";
  const confirmed = card.status === "confirmed" && card.code && card.qrPayload;
  const pending = card.pendingOrderId && card.pendingOrderId !== orderId;
  const paymentStep = order ? !paid : pending && !confirmed;
  const canBuyMore = !card.pendingOrderId && event.availability?.status !== "ended" && !underReview;

  let meta: EServiceActionBarProps["meta"] = undefined;
  let actions: EServiceActionBarProps["actions"] = undefined;

  if (order && attempt && (payable || phase === "checking" || phase === "success")) {
    return (
      <ConferencePayment
        guestFlow={guestFlow}
        event={event}
        profile={profile}
        step="payment"
        rawCards
        hideParticipant
        meta={{ title: "เลือกผลการชำระเงินจำลอง", subtitle: "ไม่มีการเรียกเก็บเงินจริง" }}
        actions={[
          {
            label: "จำลองชำระไม่สำเร็จ",
            onClick: () => void pay("failed"),
            disabled: busy || !!phase,
            variant: "outline",
          },
          {
            label: "จำลองชำระสำเร็จ",
            onClick: () => void pay("succeeded"),
            disabled: busy || !!phase,
            variant: "primary",
          },
        ]}
      >
        <MockPayment order={order} seconds={seconds} phase={phase} retry={() => void pay()} />
      </ConferencePayment>
    );
  }

  if (order && !paid) {
    meta = {
      title: `ยอดชำระรวม ${formatMoney(order.totalAmount, order.currency)}`,
      subtitle: payable
        ? `ชำระภายใน ${countdownText(seconds)} นาที`
        : underReview
          ? "รอตรวจสอบยอดชำระ"
          : "หมดเวลาชำระเงิน",
    };
    if (payable) {
      actions = [
        { label: "ตรวจสอบผลการชำระเงิน", onClick: refresh, disabled: busy, variant: "outline" },
        { label: "ยืนยันและชำระเงิน", onClick: () => void pay(), disabled: busy, variant: "primary" },
      ];
    } else if (underReview) {
      actions = [{ label: "ตรวจสอบผลการชำระเงิน", onClick: refresh, disabled: busy, variant: "primary" }];
    } else {
      actions = [
        { label: "ตรวจสอบผลการชำระเงิน", onClick: refresh, disabled: busy, variant: "outline" },
        ...(canBuyMore
          ? [
              {
                label: card.code ? "ซื้อกิจกรรมเพิ่ม" : "เลือกบัตร",
                href: link("checkout"),
                variant: "primary" as const,
              },
            ]
          : []),
      ];
    }
  } else if (canBuyMore) {
    if (confirmed) meta = { title: "บัตรเข้างานของฉัน", subtitle: "ซื้อกิจกรรมเพิ่มได้โดยใช้ QR เดิม" };
    actions = [
      { label: "รายละเอียดงาน", href: "/meeting/" + event.id, variant: "outline" },
      { label: card.code ? "ซื้อกิจกรรมเพิ่ม" : "เลือกบัตร", href: link("checkout"), variant: "primary" },
    ];
  }

  const summary = order && (
    <OrderSummaryCard
      orderNumber={order.number}
      items={order.items.map((i) => ({ id: i.ticketTypeId, name: i.ticketName, kind: i.kind, amount: i.amount }))}
      totalAmount={order.totalAmount}
      currency={order.currency}
    />
  );
  return (
    <ConferencePayment
      guestFlow={guestFlow}
      event={event}
      profile={profile}
      hideParticipant={Boolean(confirmed && !paymentStep)}
      rawCards
      changeBuyer={busy ? undefined : changeBuyer}
      step={paymentStep ? "payment" : "result"}
      meta={meta}
      actions={actions}
      free={
        order
          ? Number(order.totalAmount) === 0
          : !card.pendingOrderId && card.tickets.length > 0 && card.tickets.every((t) => Number(t.amount) === 0)
      }
    >
      {order && (
        <>
          {!paid && summary}
          {!paid &&
            (payable || underReview ? (
              <>
                <PaymentMethodCard />
                {underReview ? (
                  <p role="status">รอตรวจสอบยอดชำระ กรุณาเก็บเลขที่คำสั่งซื้อไว้ติดต่อผู้จัด และรอผลก่อนชำระอีกครั้ง</p>
                ) : (
                  <>
                    {order.paymentState === "failed" && <p role="alert">ชำระไม่สำเร็จ กรุณาลองใหม่ภายในเวลาเดิม</p>}
                    <p role="status" className={ui.notice}>
                      โหมดจำลอง · ไม่มีการเรียกเก็บเงินจริง
                    </p>
                  </>
                )}
              </>
            ) : (
              <PaymentTerminalCard
                kind="expired"
                title="หมดเวลาชำระเงิน"
                description="ที่นั่งถูกคืนเข้าสู่ระบบแล้ว กรุณาเลือกบัตรเพื่อเริ่มลงทะเบียนใหม่"
              />
            ))}

          {paid && order.emailStatus === "failed" && (
            <section className={`${shell.card} ${ui.paymentCard} ThaiFont`}>
              {!message && (
                <div className={styles.form}>
                  <p>อีเมลยืนยันส่งไม่สำเร็จ คุณยังเปิดบัตรที่นี่ได้</p>
                  <button
                    className={styles.secondary}
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        const data = await sendOrderMessage(order.orderId, crypto.randomUUID());
                        setMessage(
                          data.queued ? "นำอีเมลเข้าคิวส่งอีกครั้งแล้ว" : "กรุณาติดต่อผู้จัดเพื่อตรวจสอบอีเมล",
                        );
                      } catch (err) {
                        if (err instanceof ConferenceApiError && err.problem.status === 401) expire();
                        else setMessage("ยังส่งอีเมลไม่ได้ ใช้บัตรบนหน้านี้ได้ตามปกติ");
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    ส่งอีเมลอีกครั้ง
                  </button>
                </div>
              )}
              {message && <p role="status">{message}</p>}
            </section>
          )}
        </>
      )}

      {(pending || (!confirmed && mode === "success")) && (
        <section className={shell.card}>
          <div className={`${styles.wrap} ${ui.content}`}>
            <div className={styles.form}>
              {pending && card.pendingOrderId && (
                <Link className={styles.primary} href={link("payment", card.pendingOrderId)}>
                  {card.underReview ? "ตรวจสอบรายการที่รอผล" : "ชำระต่อ"}
                </Link>
              )}
              {!confirmed && mode === "success" && <p>ยังไม่มีบัตรที่ได้รับการยืนยันสำหรับงานนี้</p>}
            </div>
          </div>
        </section>
      )}
      {confirmed && card.qrPayload && (
        <>
          <AdmissionPass paymentStep={Boolean(paymentStep)} card={card} event={event} profile={profile} />
          {!paymentStep && changeBuyer && (
            <button className={ui.switchBuyer} disabled={busy} onClick={changeBuyer}>
              เปลี่ยนผู้เข้าร่วม
            </button>
          )}
        </>
      )}
      {!paymentStep && <OrderHistory card={card} order={order} orderId={orderId} />}
    </ConferencePayment>
  );
}
