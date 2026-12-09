"use client";

import { PromptPayIcon } from "../PaymentCards";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Copy, MapPin, Receipt, Truck, Wallet } from "lucide-react";
import { eServiceHref, type EServiceModule } from "../eServiceConfig";
import EServiceShell from "../EServiceShell";
import {
  COUNCIL_ADDRESS,
  MOCK_COURSES,
  MOCK_SAVED_ADDRESSES,
  SAP12_APPLICATION_ITEMS,
  paymentLines,
} from "../mockData";
import { getEServicePaymentLines, loadSap33Selection } from "../selectionStorage";
import { getCourseFlow } from "../courseFlows";
import { ToastBanner } from "../modals";
import styles from "../EServiceShell.module.css";

/** Figma S4: จัดส่งสำเร็จ + EMS */
export default function DeliveryPage({
  module,
  state = "success",
  replacement = false,
  pickup = false,
}: {
  module: EServiceModule;
  state?: "pickup" | "shipping" | "success";
  replacement?: boolean;
  pickup?: boolean;
}) {
  const isSap22 = module.slug === "sap-22";
  const historyHref = eServiceHref(module.slug, "history", { replacement, pickup });
  const [toast, setToast] = useState<string | null>(null);
  const [orderItems, setOrderItems] = useState<string[]>(() =>
    getCourseFlow(module.slug)
      ? [module.title, ...(getCourseFlow(module.slug)?.courses ?? MOCK_COURSES).slice(0, 4).map((c) => c.course)]
      : module.slug === "sap-12" ? SAP12_APPLICATION_ITEMS.map((row) => row.item) : [module.title]
  );

  useEffect(() => {
    if (!getCourseFlow(module.slug)) return;
    const selection = loadSap33Selection(module.slug);
    if (selection?.courses?.length) {
      setOrderItems([module.title, ...selection.courses.map((c) => c.course)]);
    }
  }, [module.slug, module.title]);

  const payTotal = useMemo(() => {
    const flow = getCourseFlow(module.slug);
    if (flow) {
      const courses = Math.max(0, orderItems.length - 1);
      return courses * flow.feePerItem + 20 + 50;
    }
    return paymentLines(module.slug).reduce((sum, row) => sum + row.price, 0);
  }, [module.slug, orderItems.length]);

  const shipToCouncil = state === "pickup" || (isSap22 ? pickup : state === "success");
  const sap22Lines = isSap22 ? getEServicePaymentLines(module.slug, [], replacement, shipToCouncil) : [];
  const displayedItems = isSap22 ? sap22Lines.filter((row) => row.kind === "header").map((row) => row.item) : orderItems;
  const displayedTotal = isSap22 ? sap22Lines.reduce((sum, row) => sum + row.price, 0) : payTotal;
  const addressName = shipToCouncil
    ? COUNCIL_ADDRESS.title
    : (MOCK_SAVED_ADDRESSES.find((a) => a.isDefault) ?? MOCK_SAVED_ADDRESSES[0]).name;
  const addressPhone = shipToCouncil
    ? COUNCIL_ADDRESS.phone
    : (MOCK_SAVED_ADDRESSES.find((a) => a.isDefault) ?? MOCK_SAVED_ADDRESSES[0]).phone;
  const addressLines = shipToCouncil
    ? COUNCIL_ADDRESS.lines
    : [
        (MOCK_SAVED_ADDRESSES.find((a) => a.isDefault) ?? MOCK_SAVED_ADDRESSES[0]).line1,
        (MOCK_SAVED_ADDRESSES.find((a) => a.isDefault) ?? MOCK_SAVED_ADDRESSES[0]).line2,
      ];

  const statusLabel =
    state === "pickup"
      ? "พร้อมรับที่สภา"
      : state === "shipping"
        ? "อยู่ระหว่างจัดส่ง"
        : "จัดส่งสำเร็จ";

  return (
    <>
      <EServiceShell
        module={module}
        replacement={replacement}
        pickup={pickup}
        activeStep="delivery"
        requestNo={module.requestNo}
        breadcrumbs={[
          { label: "หน้าแรก", href: "/home" },
          { label: "งานบริการ", href: "/service" },
          {
            label: "ประวัติการยื่นคำขอ",
            href: historyHref,
          },
          { label: `หมายเลขคำขอ ${module.requestNo}` },
        ]}
        footerMeta={module.slug === "pharmacist-id-card" ? undefined : { title: module.title }}
        footerActions={module.slug === "pharmacist-id-card" ? undefined : [
          {
            label: "กลับไปหน้าประวัติ",
            href: historyHref,
            variant: "ghost",
          },
        ]}
      >
        <div className={`${styles.deliveryStatusBlock} ThaiFont`}>
          <div className={styles.deliveryStatusTitle}>
            {(module.slug !== "pharmacist-id-card") && state === "shipping"
              ? <Truck size={22} color="#636363" /> : <CheckCircle2 size={22} color="#3d6b1f" />}
            {statusLabel}
          </div>
          {state !== "pickup" && (
            <>
              <div className={styles.emsRow}>
                <span className={styles.desktopEmsLabel}>หมายเลข EMS : 124-2-13245-1</span>
                <span className={styles.mobileEmsLabel}>หมายเลข EMS :</span>
                <span className={styles.mobileEmsValue}>124-2-13245-1</span>
                <button
                  type="button"
                  className={styles.linkBtn}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText("124-2-13245-1");
                      setToast("คัดลอกหมายเลข EMS แล้ว");
                    } catch {
                      setToast("คัดลอกหมายเลข EMS ไม่สำเร็จ");
                    }
                  }}
                >
                  <Copy size={14} /> คัดลอก
                </button>
              </div>
              <a href="https://track.thailandpost.co.th/" target="_blank" rel="noopener noreferrer" className={`${styles.btnOutline} ThaiFont`}>ติดตามสถานะ</a>
             </>
          )}
          {state === "pickup" && (
            <p className={styles.muted} style={{ margin: "0.5rem 0 0" }}>
              เอกสารพร้อมให้รับที่สำนักงานเลขาธิการสภาเภสัชกรรม
            </p>
          )}
        </div>

        <section className={styles.card}>
          <h2 className={`${styles.cardTitle} ThaiFont`}>
            <Receipt size={18} color="#686804" /> หมายเลขคำขอ {module.requestNo}
          </h2>
          <div className={styles.tableWrap} style={{ marginTop: "0.75rem" }}>
            <table className={styles.table}>
              <thead>
                <tr className="ThaiFont">
                  <th>รายการ</th>
                  <th style={{ width: 100, textAlign: "center" }}>จำนวน</th>
                </tr>
              </thead>
              <tbody>
                {displayedItems.map((item, index) => (
                  <tr key={`${item}-${index}`} className="ThaiFont">
                    <td>{item}</td>
                    <td style={{ textAlign: "center" }}>1</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className={styles.card}>
          <h2 className={`${styles.cardTitle} ThaiFont`}>
            <MapPin size={18} color="#686804" /> ที่อยู่จัดส่ง
          </h2>
          <div className={`${styles.infoBox} ThaiFont`} style={{ marginTop: "0.75rem" }}>
            <div className={styles.shipInfoName}>
              <strong>{addressName}</strong>
              <span className={styles.savedCardSep} />
              <span>{addressPhone}</span>
            </div>
            {addressLines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        </section>

        <section className={styles.card}>
          <h2 className={`${styles.cardTitle} ThaiFont`}>
            <Wallet size={18} color="#686804" /> <span className={styles.sap12DesktopOnly}>ข้อมูลชำระเงิน</span>
            {module.slug !== "pharmacist-id-card" && <span className={styles.sap12MobileOnly}>ช่องทางการชำระเงิน</span>}
          </h2>
          <div className={`${styles.infoBox} ThaiFont`} style={{ marginTop: "0.75rem" }}>
            <div className={styles.paymentFact}><span>ยอดชำระเงิน : </span><span>{displayedTotal.toLocaleString("th-TH")} บาท</span></div>
            <div className={styles.paymentFact}><span>ช่องทางชำระเงิน : </span><span className={styles.payWithIcon}><PromptPayIcon size={28} /> QR Prompt Pay</span></div>
            <div className={styles.paymentFact}><span>เวลาชำระเงิน : </span><span>04-01-2026 16:00</span></div>
          </div>
        </section>
        {module.slug === "pharmacist-id-card" && <Link href="/service/e-service/pharmacist-id-card/history" className={`${styles.btnOutline} ${styles.idCardHistory} ThaiFont`}>
          กลับไปหน้าประวัติ
        </Link>}
      </EServiceShell>

      {toast && <ToastBanner message={toast} onDone={() => setToast(null)} />}
    </>
  );
}
