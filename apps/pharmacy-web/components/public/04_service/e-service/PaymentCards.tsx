"use client";

import Image from "next/image";
import { Building2, CreditCard, Receipt, SquarePen, UserRound, Wallet } from "lucide-react";
import shell from "./EServiceShell.module.css";
import styles from "./PaymentCards.module.css";
import { formatReceiptAddressLines, type JuristicReceiptInfo, type PharmacistReceiptInfo } from "./mockData";

export const QR_PROMPTPAY_ICON = "/images/public/service/qr-promptpay.png";

/** ไอคอน QR Prompt Pay ที่ผู้ใช้ให้มา ใช้ทุกจุดที่แสดงช่องทางชำระเงิน */
export function PromptPayIcon({ size = 32 }: { size?: number }) {
  return <Image className={styles.payIcon} src={QR_PROMPTPAY_ICON} alt="" width={size} height={size} />;
}

export function PaymentMethodCard() {
  return <section className={shell.card}>
    <h2 className={`${shell.cardTitle} ThaiFont`}><CreditCard size={18} color="var(--es-olive)" /> ช่องทางการชำระเงิน</h2>
    <p className={`${styles.payMethod} ThaiFont`}><PromptPayIcon /> QR Prompt pay</p>
  </section>;
}

export function ReceiptCard({ mode, onModeChange, pharmacist, juristic, onEdit, showWarning = true }: {
  mode: "pharmacist" | "juristic";
  /** ไม่ส่งมา = นิติบุคคลปิดใช้ (เช่น สภ.46) */
  onModeChange?: (mode: "pharmacist" | "juristic") => void;
  pharmacist: PharmacistReceiptInfo;
  juristic?: JuristicReceiptInfo;
  onEdit: () => void;
  showWarning?: boolean;
}) {
  const juristicMode = mode === "juristic" && juristic;
  const lines = formatReceiptAddressLines(juristicMode ? juristic : pharmacist);
  return <section className={`${shell.card} ${styles.receiptCard} ThaiFont`}>
    <h2 className={styles.receiptTitle}><Receipt size={24} strokeWidth={1.5} color="var(--es-olive)" /> ข้อมูลใบเสร็จรับเงิน</h2>
    <div className={styles.receiptChoices}>
      <button type="button" className={`${styles.receiptChoice} ${!juristicMode ? styles.receiptChoiceActive : ""}`}
        aria-pressed={!juristicMode} onClick={() => onModeChange?.("pharmacist")}>
        <UserRound size={24} strokeWidth={1.5} /> นามเภสัชกร
      </button>
      <button type="button" className={`${styles.receiptChoice} ${juristicMode ? styles.receiptChoiceActive : ""}`}
        aria-pressed={!!juristicMode} disabled={!onModeChange || !juristic}
        title={onModeChange ? undefined : "ไม่เปิดให้ใช้กับคำขอนี้"} onClick={() => onModeChange?.("juristic")}>
        <Building2 size={24} strokeWidth={1.5} /> นิติบุคคล
      </button>
    </div>
    <div className={styles.receiptBox}>
      <div>
        <p className={styles.receiptName}>
          <strong>{juristicMode ? juristic.companyName : `คุณ${pharmacist.firstName} ${pharmacist.lastName}`}</strong>
          <span className={styles.receiptDivider} aria-hidden />
          <span>{juristicMode ? juristic.phone : pharmacist.phone}</span>
        </p>
        <p>หมายเลขประจำตัวผู้เสียภาษี {juristicMode ? juristic.taxId : pharmacist.taxId}</p>
        {juristicMode && <p>ผู้ติดต่อ คุณ{juristic.contactFirstName} {juristic.contactLastName}</p>}
        <p>{lines.line1}</p>
        <p>{lines.line2}</p>
      </div>
      <button type="button" className={styles.receiptEdit} onClick={onEdit}>
        <SquarePen size={24} strokeWidth={1.5} /> เปลี่ยนที่อยู่
      </button>
    </div>
    {showWarning && <p className={styles.receiptWarning}>ข้อมูลใบเสร็จรับเงินไม่สามารถเปลี่ยนภายหลังได้</p>}
  </section>;
}

export function PaymentInfoCard({
  total,
  paidAt = "04-01-2026 16:00",
  refundStatus,
  alternateMobileTitle = true,
}: {
  total: number;
  paidAt?: string;
  refundStatus?: string;
  alternateMobileTitle?: boolean;
}) {
  return (
    <section className={shell.card}>
      <h2 className={`${shell.cardTitle} ThaiFont`}>
        <Wallet size={18} color="var(--es-olive)" aria-hidden />{" "}
        {alternateMobileTitle ? (
          <>
            <span className={shell.sap12DesktopOnly}>ข้อมูลชำระเงิน</span>
            <span className={shell.sap12MobileOnly}>ช่องทางการชำระเงิน</span>
          </>
        ) : (
          "ข้อมูลชำระเงิน"
        )}
      </h2>
      <div className={`${shell.infoBox} ThaiFont`} style={{ marginTop: "0.75rem" }}>
        <div className={shell.paymentFact}>
          <span>ยอดชำระเงิน : </span>
          <span>{total.toLocaleString("th-TH")} บาท</span>
        </div>
        <div className={shell.paymentFact}>
          <span>ช่องทางชำระเงิน : </span>
          <span className={shell.payWithIcon}>
            <PromptPayIcon size={28} /> QR Prompt Pay
          </span>
        </div>
        <div className={shell.paymentFact}>
          <span>เวลาชำระเงิน : </span>
          <span>{paidAt}</span>
        </div>
        {refundStatus && <div>สถานะคืนเงิน : {refundStatus}</div>}
      </div>
    </section>
  );
}
