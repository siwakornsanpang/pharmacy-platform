"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Hourglass, XCircle } from "lucide-react";
import { eServiceHref, type EServiceModule } from "../eServiceConfig";
import PromptPayCard from "../PromptPayCard";
import EServiceShell from "../EServiceShell";
import styles from "../EServiceShell.module.css";

type StatusKind = "loading" | "success" | "fail-card" | "fail-timeout";

/**
 * Figma S2-2:
 * ตรวจสอบชำระเงิน / สำเร็จ / ไม่พบบัตรเครดิต / QR หมดเวลา
 */
export default function PaymentStatusPage({
  module,
  initialStatus = "loading",
  replacement = false,
  pickup = false,
}: {
  module: EServiceModule;
  initialStatus?: StatusKind;
  replacement?: boolean;
  pickup?: boolean;
}) {
  const router = useRouter();
  const paymentHref = eServiceHref(module.slug, "payment", { replacement, pickup });
  const [status, setStatus] = useState<StatusKind>(initialStatus);

  useEffect(() => {
    if (status !== "loading") return;
    const t = setTimeout(() => setStatus("success"), 1800);
    return () => clearTimeout(t);
  }, [status]);

  useEffect(() => {
    if (status !== "success") return;
    const t = setTimeout(() => {
      router.push(eServiceHref(module.slug, "detail", { replacement, pickup, submitted: true }));
    }, 1600);
    return () => clearTimeout(t);
  }, [status, module.slug, replacement, pickup, router]);

  return (
    <>
      <EServiceShell
        module={module}
        replacement={replacement}
        pickup={pickup}
        activeStep="payment-status"
        requestNo={module.requestNo}
        breadcrumbs={[
          { label: "หน้าแรก", href: "/home" },
          { label: "งานบริการ", href: "/service" },
          { label: module.shortTitle },
        ]}
        footerMeta={{ title: module.title, subtitle: module.feeLabel }}
        footerActions={[
          {
            label: "กลับไปชำระเงิน",
            href: paymentHref,
            variant: "ghost",
          },
        ]}
      >
        <div className={styles.statusQr}><PromptPayCard seconds={899} /></div>
        <section className={styles.statusCard} data-status={status}>
          <div className={styles.card}>
            <div className={`${styles.statusHero} ThaiFont`}>
              {status === "loading" && (
                <>
                  <Hourglass size={48} color="var(--es-warning)" />
                  <h2>กำลังตรวจสอบการชำระเงิน</h2>
                  <p className={styles.muted}>กรุณารอสักครู่</p>
                </>
              )}
              {status === "success" && (
                <>
                  <CheckCircle2 size={48} color="var(--es-success)" />
                  <h2>ชำระเงินเรียบร้อย</h2>
                  <p className={styles.muted}>ระบบจะนำท่านเข้าสู่หน้าสถานะโดยอัตโนมัติ</p>
                </>
              )}
              {status === "fail-card" && (
                <>
                  <XCircle size={48} color="var(--es-error)" />
                  <h2>ไม่สามารถทำรายการได้</h2>
                  <p className={styles.muted}>ข้อมูลบัตรไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง</p>
                  <button
                    type="button"
                    className={`${styles.btnPrimary} ThaiFont`}
                    style={{ marginTop: "1rem" }}
                    onClick={() => router.push(paymentHref)}
                  >
                    กลับไปชำระเงิน
                  </button>
                </>
              )}
              {status === "fail-timeout" && (
                <>
                  <XCircle size={48} color="var(--es-error)" />
                  <h2>ชำระเงินไม่สำเร็จ</h2>
                  <p className={styles.muted}>QR PromptPay หมดเวลา กรุณาสร้างรายการใหม่</p>
                  <button
                    type="button"
                    className={`${styles.btnPrimary} ThaiFont`}
                    style={{ marginTop: "1rem" }}
                    onClick={() => router.push(paymentHref)}
                  >
                    สร้าง QR ใหม่
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      </EServiceShell>

      {status === "loading" && (
        <div className={styles.overlay} role="dialog" aria-modal="true">
          <div className={styles.modal}>
            <Hourglass size={42} color="var(--es-warning)" />
            <h2 className={`${styles.modalTitle} ThaiFont`}>กำลังตรวจสอบการชำระเงิน</h2>
            <p className={`${styles.modalDesc} ThaiFont`}>กรุณารอสักครู่</p>
          </div>
        </div>
      )}
    </>
  );
}
