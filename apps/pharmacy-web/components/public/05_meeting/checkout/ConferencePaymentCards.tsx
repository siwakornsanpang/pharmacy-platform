"use client";

import { Fragment } from "react";
import type { ReactNode, Ref } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock3,
  CreditCard,
  FlaskConical,
  Receipt,
  RotateCcw,
  XCircle,
} from "lucide-react";
import shell from "@/components/public/04_service/e-service/EServiceShell.module.css";
import receiptStyles from "@/components/public/04_service/e-service/PaymentCards.module.css";
import { PromptPayIcon } from "@/components/public/04_service/e-service/PaymentCards";
import { formatMoney } from "@/lib/conference/checkout";
import type { TaxInvoiceRequest } from "@/lib/conference/types";
import ui from "./conference-payment.module.css";

export type SummaryLine = {
  id: string;
  name: string;
  kind: "primary" | "supplementary";
  amount: string;
  currency?: string;
  note?: string;
};

export function countdownText(seconds: number) {
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  return `${minutes}:${String(safe % 60).padStart(2, "0")}`;
}

export function OrderSummaryCard({
  headingRef,
  title = "รายการคำสั่งซื้อ",
  orderNumber,
  items,
  totalAmount,
  currency = "THB",
  headerExtra,
}: {
  headingRef?: Ref<HTMLHeadingElement>;
  title?: string;
  orderNumber?: string;
  items: SummaryLine[];
  totalAmount: string;
  currency?: string;
  headerExtra?: ReactNode;
}) {
  return (
    <section className={`${shell.card} ${ui.paymentCard}`}>
      <div className={ui.cardHeader}>
        <h2 ref={headingRef} tabIndex={headingRef ? -1 : undefined} className={`${shell.cardTitle} ThaiFont`}>
          <Receipt size={18} color="var(--es-olive)" aria-hidden /> {title}
        </h2>
        {(headerExtra || orderNumber) && (
          <span className={`${ui.orderNoBadge} ThaiFont`}>{headerExtra ?? `เลขที่ ${orderNumber}`}</span>
        )}
      </div>
      <div className={ui.tableWrap}>
        <table className={`${ui.orderTable} ThaiFont`}>
          <thead>
            <tr>
              <th>รายการ</th>
              <th className={ui.colType}>ประเภท</th>
              <th className={ui.colPrice}>ราคา</th>
            </tr>
          </thead>
          <tbody>
            {[...items]
              .sort((a, b) => Number(b.kind === "primary") - Number(a.kind === "primary"))
              .map((item) => {
                const typeLabel = item.kind === "primary" ? "บัตรหลัก" : "กิจกรรมเสริม";
                return (
                  <tr key={item.id}>
                    <td>
                      <span className={ui.itemName}>{item.name}</span>
                      <span className={ui.mobileType}>{typeLabel}</span>
                      {item.note && <small className={ui.itemNote}>{item.note}</small>}
                    </td>
                    <td className={ui.colType}>
                      <span className={ui.typeBadge}>{typeLabel}</span>
                    </td>
                    <td className={ui.colPrice}>{formatMoney(item.amount, item.currency ?? currency)}</td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
      <div className={`${shell.payTotalBar} ${ui.payTotal} ThaiFont`}>
        <strong>ยอดชำระรวม</strong>
        <strong>{formatMoney(totalAmount, currency)}</strong>
      </div>
    </section>
  );
}

export function PaymentMethodTimerCard({
  providerLabel = "ธนาคารกรุงไทย / QR PromptPay",
  secondsLeft,
  showTimer = true,
  isMock = false,
  failedMessage,
  error,
  underReviewMessage,
  hasActiveAttempt,
  busy = false,
  onMockSuccess,
  onMockFail,
  mockSuccessLabel = "จำลองชำระสำเร็จ",
  mockFailLabel = "จำลองชำระไม่สำเร็จ",
  onRetryAttempt,
  retryLabel = "สร้างรายการชำระเงินใหม่",
  onCancel,
  cancelLabel = "ยกเลิกคำสั่งซื้อและคืนที่นั่ง",
  useBankIcon = false,
}: {
  providerLabel?: string;
  secondsLeft?: number;
  showTimer?: boolean;
  isMock?: boolean;
  failedMessage?: string | null;
  error?: string | null;
  underReviewMessage?: string | null;
  hasActiveAttempt?: boolean;
  busy?: boolean;
  onMockSuccess?: () => void;
  onMockFail?: () => void;
  mockSuccessLabel?: string;
  mockFailLabel?: string;
  onRetryAttempt?: () => void;
  retryLabel?: string;
  onCancel?: () => void;
  cancelLabel?: string;
  useBankIcon?: boolean;
}) {
  const warning = typeof secondsLeft === "number" && secondsLeft <= 180;
  return (
    <section className={`${shell.card} ${ui.paymentCard}`}>
      <div className={ui.cardHeader}>
        <h2 className={`${shell.cardTitle} ThaiFont`}>
          <CreditCard size={18} color="var(--es-olive)" aria-hidden /> ช่องทางการชำระเงิน
        </h2>
        {showTimer && typeof secondsLeft === "number" && !underReviewMessage && (
          <div className={`${ui.timerPill} ${warning ? ui.timerWarning : ""} ThaiFont`} role="timer" aria-live="off">
            <Clock3 size={16} aria-hidden />
            <span>ชำระภายใน {countdownText(secondsLeft)} นาที</span>
          </div>
        )}
      </div>

      <div className={`${ui.methodBox} ThaiFont`}>
        {useBankIcon ? (
          <span className={ui.bankIcon} aria-hidden>
            <Building2 size={20} />
          </span>
        ) : (
          <PromptPayIcon size={32} />
        )}
        <div>
          <strong>{providerLabel}</strong>
          <small>สแกน QR หรือชำระผ่านแอปพลิเคชันธนาคาร</small>
        </div>
      </div>

      {underReviewMessage ? (
        <div className={`${ui.infoNotice} ThaiFont`}>
          <Clock3 size={18} aria-hidden />
          <span>{underReviewMessage}</span>
        </div>
      ) : (
        <>
          {failedMessage && (
            <div className={`${ui.alertBox} ThaiFont`} role="alert">
              <AlertTriangle size={18} aria-hidden />
              <div>
                <strong>{failedMessage}</strong>
                <span>ยังถือสิทธิ์ไว้ คุณสามารถลองชำระใหม่ก่อนหมดเวลา</span>
              </div>
            </div>
          )}

          {error && (
            <div className={`${ui.alertBox} ThaiFont`} role="alert">
              <AlertTriangle size={18} aria-hidden />
              <span>{error}</span>
            </div>
          )}

          {isMock && hasActiveAttempt && (
            <div className={`${ui.mockBox} ThaiFont`}>
              <div className={ui.mockHead}>
                <FlaskConical size={16} aria-hidden />
                <strong>โหมดทดสอบ (Mock) · ไม่มีการเรียกเก็บเงินจริง</strong>
              </div>
              <div className={ui.mockActions}>
                <button type="button" className={ui.mockSuccessBtn} disabled={busy} onClick={onMockSuccess}>
                  <CheckCircle2 size={18} aria-hidden />
                  {busy ? "กำลังประมวลผล…" : mockSuccessLabel}
                </button>
                <button type="button" className={ui.mockFailBtn} disabled={busy} onClick={onMockFail}>
                  <XCircle size={18} aria-hidden />
                  {mockFailLabel}
                </button>
              </div>
            </div>
          )}

          {!hasActiveAttempt && onRetryAttempt && (
            <div className={ui.retryWrap}>
              <button type="button" className={ui.retryBtn} disabled={busy} onClick={onRetryAttempt}>
                <RotateCcw size={16} aria-hidden />
                {busy ? "กำลังสร้างรายการ…" : retryLabel}
              </button>
            </div>
          )}

          {onCancel && (
            <div className={ui.cancelWrap}>
              <button type="button" className={`${ui.cancelLink} ThaiFont`} disabled={busy} onClick={onCancel}>
                {cancelLabel}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export function TaxInvoiceSummaryCard({ taxInvoice }: { taxInvoice?: TaxInvoiceRequest | null }) {
  return (
    <section className={`${shell.card} ${receiptStyles.receiptCard} ${ui.paymentCard} ThaiFont`}>
      <div className={ui.cardHeader}>
        <h2 className={`${shell.cardTitle} ThaiFont`}>
          <Receipt size={18} color="var(--es-olive)" aria-hidden /> ข้อมูลใบกำกับภาษี / ใบเสร็จรับเงิน
        </h2>
        {taxInvoice && <span className={ui.readonlyBadge}>บันทึกแล้ว</span>}
      </div>
      {taxInvoice ? (
        <>
          <div className={`${receiptStyles.receiptBox} ${ui.receiptReadonlyBox}`}>
            <div>
              <p className={receiptStyles.receiptName}>
                <strong>{taxInvoice.taxpayerName}</strong>
                {taxInvoice.phone && <span className={receiptStyles.receiptDivider} aria-hidden />}
                {taxInvoice.phone && <span>{taxInvoice.phone}</span>}
              </p>
              <p>
                {taxInvoice.taxpayerType === "juristic" ? "นิติบุคคล" : "บุคคลธรรมดา"}
                {taxInvoice.maskedTaxId ? ` · เลขประจำตัวผู้เสียภาษี ${taxInvoice.maskedTaxId}` : ""}
              </p>
              {taxInvoice.addressLine && (
                <p>
                  {taxInvoice.addressLine} {taxInvoice.subdistrict} {taxInvoice.district} {taxInvoice.province}{" "}
                  {taxInvoice.postalCode}
                </p>
              )}
              {taxInvoice.email && <p>อีเมล {taxInvoice.email}</p>}
            </div>
          </div>
          <p className={receiptStyles.receiptWarning}>ข้อมูลใบกำกับภาษีไม่สามารถแก้ไขภายหลังได้</p>
        </>
      ) : (
        <p className={ui.mutedLine}>ไม่ได้ขอใบกำกับภาษี</p>
      )}
    </section>
  );
}

export function PaymentTerminalCard({
  kind,
  title,
  description,
  action,
}: {
  kind: "expired" | "cancelled";
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <section className={`${shell.card} ${ui.terminalCard} ThaiFont`}>
      <span className={kind === "expired" ? ui.terminalIconExpired : ui.terminalIconCancelled} aria-hidden>
        {kind === "expired" ? <Clock3 size={28} /> : <XCircle size={28} />}
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </section>
  );
}

export function ReviewTable({
  items,
  totalAmount,
  currency = "THB",
  headingRef,
}: {
  items: SummaryLine[];
  totalAmount: string;
  currency?: string;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  const sorted = [...items].sort((a, b) => Number(b.kind === "primary") - Number(a.kind === "primary"));
  const amount = (value: string) =>
    currency === "THB"
      ? Number(value).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : formatMoney(value, currency);
  return (
    <section className={`${shell.card} ${ui.reviewCard}`}>
      <h2 ref={headingRef} tabIndex={-1} className={`${shell.cardTitle} ThaiFont`}>
        <Receipt size={18} color="var(--es-olive)" aria-hidden />
        ตรวจสอบรายการ
      </h2>
      <div className={shell.tableWrap} style={{ marginTop: "0.75rem" }}>
        <table className={shell.table}>
          <thead>
            <tr className="ThaiFont">
              <th>รายการ</th>
              <th style={{ width: 120, textAlign: "right" }}>จำนวน</th>
              <th style={{ width: 130, textAlign: "right" }}>ราคา</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((item, index) => (
              <Fragment key={item.id}>
                {index > 0 && sorted[index - 1].kind !== item.kind && (
                  <tr aria-hidden>
                    <td colSpan={3} className={shell.paySepCell} />
                  </tr>
                )}
                <tr className={`ThaiFont ${item.kind === "primary" ? shell.payHeaderRow : ""}`}>
                  <td>
                    {item.name}
                    {item.note && " · " + item.note}
                  </td>
                  <td style={{ textAlign: "right" }}>1</td>
                  <td style={{ textAlign: "right" }}>{amount(item.amount)}</td>
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <div className={`${shell.payTotalBar} ${ui.reviewTotal} ThaiFont`}>
        <strong>ยอดชำระรวม</strong>
        <strong>{amount(totalAmount)}</strong>
      </div>
    </section>
  );
}
