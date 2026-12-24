"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, MapPin, UserRound } from "lucide-react";
import EServiceShell from "@/components/public/04_service/e-service/EServiceShell";
import type { EServiceStep } from "@/components/public/04_service/e-service/eServiceConfig";
import type { EServiceActionBarProps } from "@/components/public/04_service/e-service/EServiceActionBar";
import shell from "@/components/public/04_service/e-service/EServiceShell.module.css";
import { cancelOrder, ConferenceApiError, confirmMockPayment, createPaymentAttempt, getOrder } from "@/lib/conference/api";
import { formatMoney, maskedEmail } from "@/lib/conference/checkout";
import { ensureConferenceSession } from "@/lib/conference/session";
import type { CheckoutOrder, PaymentAttempt } from "@/lib/conference/types";
import { FlowError, FlowLoading } from "./CheckoutPageClient";
import {
  countdownText,
  OrderSummaryCard,
  PaymentMethodTimerCard,
  PaymentTerminalCard,
  TaxInvoiceSummaryCard,
} from "./ConferencePaymentCards";
import "@/public/fonts/id-card/faces.css";
import ui from "./conference-payment.module.css";

const legacySteps: EServiceStep[] = [
  { id: "apply", label: "ตรวจสอบสิทธิ์", code: "01", hrefSuffix: "", kind: "main" },
  { id: "payment", label: "ชำระเงิน", code: "02", hrefSuffix: "", kind: "main" },
  { id: "result", label: "เสร็จสิ้น", code: "03", hrefSuffix: "", kind: "main" },
];

export function PaymentPageClient({ eventId, orderId }: { eventId: string; orderId: string }) {
  const router = useRouter();
  const [order, setOrder] = useState<CheckoutOrder | null>(null);
  const [attempt, setAttempt] = useState<PaymentAttempt | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const attemptIntent = useRef<string | null>(null);
  const confirmationIntents = useRef<Record<string, string>>({});
  const cancelIntent = useRef<string | null>(null);
  const actionGuard = useRef(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        await ensureConferenceSession();
        const result = await getOrder(orderId);
        if (!active) return;
        if (result.eventId !== eventId) throw new Error("Order does not belong to this Event");
        if (result.status === "paid")
          return router.replace(`/meeting/${eventId}/success?orderId=${encodeURIComponent(orderId)}`);
        setOrder(result);
        const currentAttempt = result.payment?.latestAttempt;
        if (currentAttempt?.state === "pending") {
          setAttempt({
            id: currentAttempt.id,
            paymentId: currentAttempt.paymentId,
            orderId: result.id,
            state: currentAttempt.state,
            amount: result.totalAmount,
            currency: result.currency,
            provider: "ktb",
            mode: "mock",
            redirectUrl: null,
            expiresAt: currentAttempt.expiresAt,
            reusedPending: true,
            createdAt: currentAttempt.createdAt,
          });
        } else if (result.status === "awaitingPayment") {
          const key = attemptIntent.current ?? crypto.randomUUID();
          attemptIntent.current = key;
          const created = await createPaymentAttempt(orderId, key);
          if (active) {
            setAttempt(created);
            attemptIntent.current = null;
          }
        }
      } catch (caught) {
        if (active) setError(caught instanceof ConferenceApiError ? caught.message : "ไม่สามารถโหลดคำสั่งซื้อได้");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [eventId, orderId, reload, router]);

  useEffect(() => {
    if (!order?.expiresAt || order.status !== "awaitingPayment") return;
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((new Date(order.expiresAt!).getTime() - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [order?.expiresAt, order?.status]);

  async function createNewAttempt() {
    if (actionGuard.current) return;
    actionGuard.current = true;
    setWorking(true);
    setError("");
    const key = attemptIntent.current ?? crypto.randomUUID();
    attemptIntent.current = key;
    try {
      const result = await createPaymentAttempt(orderId, key);
      setAttempt(result);
      setFailed(false);
      attemptIntent.current = null;
    } catch (caught) {
      if (caught instanceof ConferenceApiError && caught.problem.status < 500) attemptIntent.current = null;
      setError(caught instanceof ConferenceApiError ? caught.message : "การเชื่อมต่อขัดข้อง กรุณาลองอีกครั้ง");
    } finally {
      actionGuard.current = false;
      setWorking(false);
    }
  }

  async function confirm(outcome: "succeeded" | "failed") {
    if (!attempt || actionGuard.current) return;
    actionGuard.current = true;
    setWorking(true);
    setError("");
    const key = confirmationIntents.current[outcome] ?? crypto.randomUUID();
    confirmationIntents.current[outcome] = key;
    try {
      const result = await confirmMockPayment(orderId, attempt.id, outcome, key);
      delete confirmationIntents.current[outcome];
      setOrder(result.order);
      if (outcome === "succeeded")
        router.replace(`/meeting/${eventId}/success?orderId=${encodeURIComponent(orderId)}`);
      else {
        setAttempt(null);
        setFailed(true);
      }
    } catch (caught) {
      if (caught instanceof ConferenceApiError && caught.problem.status < 500) delete confirmationIntents.current[outcome];
      setError(caught instanceof ConferenceApiError ? caught.message : "การเชื่อมต่อขัดข้อง กรุณาลองคำสั่งเดิมอีกครั้ง");
    } finally {
      actionGuard.current = false;
      setWorking(false);
    }
  }

  async function cancel() {
    if (actionGuard.current) return;
    actionGuard.current = true;
    setWorking(true);
    setError("");
    const key = cancelIntent.current ?? crypto.randomUUID();
    cancelIntent.current = key;
    try {
      const result = await cancelOrder(orderId, key);
      cancelIntent.current = null;
      setOrder(result);
      setAttempt(null);
    } catch (caught) {
      if (caught instanceof ConferenceApiError && caught.problem.status < 500) cancelIntent.current = null;
      setError(caught instanceof ConferenceApiError ? caught.message : "ไม่สามารถยกเลิกคำสั่งซื้อได้");
    } finally {
      actionGuard.current = false;
      setWorking(false);
    }
  }

  if (loading) return <FlowLoading label="กำลังเตรียมรายการชำระเงิน..." />;
  if (!order) return <FlowError message={error || "ไม่พบคำสั่งซื้อ"} onRetry={() => setReload((value) => value + 1)} />;

  const expired = order.status === "expired" || (order.status === "awaitingPayment" && secondsLeft === 0);
  const cancelled = order.status === "cancelled";
  const terminal = expired || cancelled;
  const title = order.event?.nameTh || "ชำระเงินงานประชุม";
  const back = `/meeting/${eventId}`;

  const dateFormat = new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const dateRange = order.event
    ? `${dateFormat.format(new Date(order.event.startAt))} – ${dateFormat.format(new Date(order.event.endAt))}`
    : "";

  const footerMeta: EServiceActionBarProps["meta"] = {
    title: `ยอดชำระรวม ${formatMoney(order.totalAmount, order.currency)}`,
    subtitle: terminal
      ? expired
        ? "หมดเวลาถือสิทธิ์แล้ว"
        : "ยกเลิกคำสั่งซื้อแล้ว"
      : `ถือสิทธิ์อีก ${countdownText(secondsLeft)} นาที`,
    live: true,
  };

  const footerActions: EServiceActionBarProps["actions"] = terminal
    ? [{ label: "กลับไปเลือกบัตรใหม่", href: `/meeting/${eventId}/checkout`, variant: "primary" }]
    : [
        { label: "กลับไปดูรายละเอียดงาน", href: back, variant: "outline", disabled: working },
        ...(!attempt
          ? [{ label: "สร้างรายการชำระเงินใหม่", onClick: () => void createNewAttempt(), disabled: working, variant: "primary" as const }]
          : []),
      ];

  return (
    <section className={ui.flow} aria-label="ชำระเงินงานประชุม">
      <EServiceShell
        module={{
          slug: "conference",
          title,
          shortTitle: title,
          compactMobile: true,
          steps: legacySteps,
          description: "",
          requestNo: order.number,
          formCode: "",
          feeLabel: "",
          serviceApiNames: [],
        }}
        activeStep="payment"
        requestNo={order.number}
        mobileBackHref={back}
        breadcrumbs={[
          { label: "หน้าแรก", href: "/home" },
          { label: "งานประชุม", href: "/meeting" },
          { label: "รายละเอียดงาน", href: back },
          { label: "ชำระเงิน" },
        ]}
        footerMeta={footerMeta}
        footerActions={footerActions}
      >
        {(order.attendee || order.event) && (
          <section className={shell.card}>
            {order.attendee && (
              <div className={ui.person}>
                <h2 className={shell.cardTitle}>
                  <UserRound aria-hidden />
                  ผู้เข้าร่วม
                </h2>
                <strong>{order.attendee.displayName}</strong>
                {order.attendee.email && <span>{maskedEmail(order.attendee.email)}</span>}
              </div>
            )}
            {order.event && (
              <div className={ui.facts}>
                {dateRange && (
                  <span>
                    <CalendarDays size={18} aria-hidden />
                    {dateRange}
                  </span>
                )}
                {order.event.locationName && (
                  <span>
                    <MapPin size={18} aria-hidden />
                    {order.event.locationName}
                  </span>
                )}
              </div>
            )}
          </section>
        )}

        <OrderSummaryCard
          items={order.items.map((item) => ({
            id: item.id,
            name: item.ticketTypeName,
            kind: item.ticketKind,
            amount: item.amount,
            currency: item.currency,
          }))}
          totalAmount={order.totalAmount}
          currency={order.currency}
        />

        {terminal ? (
          <PaymentTerminalCard
            kind={expired ? "expired" : "cancelled"}
            title={expired ? "หมดเวลาถือสิทธิ์แล้ว" : "ยกเลิกคำสั่งซื้อแล้ว"}
            description={expired ? "ที่นั่งถูกคืนเข้าสู่ระบบ กรุณาเริ่มลงทะเบียนใหม่" : "คำสั่งซื้อนี้ไม่สามารถชำระเงินต่อได้"}
          />
        ) : (
          <PaymentMethodTimerCard
            providerLabel="ธนาคารกรุงไทย"
            useBankIcon
            secondsLeft={secondsLeft}
            isMock
            hasActiveAttempt={Boolean(attempt)}
            failedMessage={failed ? "จำลองการชำระเงินไม่สำเร็จ" : null}
            error={error || null}
            busy={working}
            onMockSuccess={() => void confirm("succeeded")}
            onMockFail={() => void confirm("failed")}
            mockSuccessLabel="จำลองชำระเงินสำเร็จ"
            mockFailLabel="จำลองชำระเงินไม่สำเร็จ"
            onRetryAttempt={() => void createNewAttempt()}
            onCancel={() => void cancel()}
          />
        )}

        <TaxInvoiceSummaryCard taxInvoice={order.taxInvoice} />
      </EServiceShell>
    </section>
  );
}
