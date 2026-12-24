"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { Clock3, CheckCircle2, Hourglass, QrCode } from "lucide-react";
import styles from "./EServiceShell.module.css";

export type PromptPayPhase = "form" | "qr" | "checking" | "success";

const INITIAL_QR_SECONDS = 14 * 60 + 59;

function formatMmSs(totalSec: number) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function usePromptPayFlow({ onSuccess }: { onSuccess: () => void }) {
  const [phase, setPhase] = useState<PromptPayPhase>("form");
  const [seconds, setSeconds] = useState(INITIAL_QR_SECONDS);
  const onSuccessRef = useRef(onSuccess);
  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    if (phase !== "qr") return;
    const tick = window.setInterval(() => {
      setSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    const toCheck = window.setTimeout(() => setPhase("checking"), 5000);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(toCheck);
    };
  }, [phase]);

  useEffect(() => {
    if (phase === "checking") {
      const t = window.setTimeout(() => setPhase("success"), 1800);
      return () => window.clearTimeout(t);
    }
    if (phase === "success") {
      const t = window.setTimeout(() => onSuccessRef.current(), 1600);
      return () => window.clearTimeout(t);
    }
  }, [phase]);

  const start = () => {
    if (phase !== "form") return;
    setSeconds(INITIAL_QR_SECONDS);
    setPhase("qr");
  };

  return { phase, seconds, start };
}

export function PromptPayFlowModals({ phase }: { phase: PromptPayPhase }) {
  if (phase === "checking") {
    return (
      <div className={styles.overlay} role="dialog" aria-modal="true">
        <div className={styles.modal}>
          <Hourglass size={48} color="var(--es-warning)" />
          <h2 className={`${styles.modalTitle} ThaiFont`}>กำลังตรวจสอบการชำระเงิน</h2>
          <p className={`${styles.modalDesc} ThaiFont`}>กรุณารอสักครู่</p>
        </div>
      </div>
    );
  }
  if (phase === "success") {
    return (
      <div className={styles.overlay} role="dialog" aria-modal="true">
        <div className={styles.modal}>
          <CheckCircle2 size={52} color="var(--es-success)" />
          <h2 className={`${styles.modalTitle} ThaiFont`}>ชำระเงินเรียบร้อย</h2>
          <p className={`${styles.modalDesc} ThaiFont`}>ระบบจะนำท่านเข้าสู่หน้าสถานะโดยอัตโนมัติ</p>
        </div>
      </div>
    );
  }
  return null;
}

export default function PromptPayCard({
  seconds,
  amount,
  children,
  className,
  label,
}: {
  seconds: number;
  amount?: ReactNode;
  children?: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <section data-compact={amount ? "" : undefined} aria-label={label} className={[styles.promptPayCard, className].filter(Boolean).join(" ")}>
      <div className={`${styles.promptPayHead} ThaiFont`}>
        <span className={styles.promptPayHeadMark}>P</span>
        {amount ? "PromptPay" : "Promptpay"}
        {amount && (
          <span role="timer">
            <Clock3 size={17} aria-hidden />
            เหลือเวลา <strong>{formatMmSs(seconds)}</strong>
          </span>
        )}
      </div>
      {amount ?? (
        <p className={`${styles.payCountdown} ThaiFont`}>
          กรุณาชำระภายใน <strong>{formatMmSs(seconds)}</strong>
        </p>
      )}
      <div className={styles.promptPayBody}>
        <div className={styles.thaiQrBanner}>Thai QR Payment</div>
        <div className={styles.promptPayLogoRow}>
          <span className={styles.promptPayLogo}>PromptPay</span>
        </div>
        <div className={styles.qrBoxLarge}>
          <QrCode size={180} strokeWidth={1.2} color="#0b1f4a" />
        </div>
        <p className={`${styles.qrOrgName} ThaiFont`}>สภาเภสัชกรรม</p>
      </div>
      {children}
    </section>
  );
}
