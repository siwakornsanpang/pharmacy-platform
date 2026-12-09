"use client";

import { PromptPayIcon } from "../PaymentCards";
import { startTransition, useEffect, useMemo, useState } from "react";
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
import { courseRequestLabel, getCourseFlow } from "../courseFlows";
import { ToastBanner } from "../modals";
import styles from "../EServiceShell.module.css";
import summary from "./RequestSummary.module.css";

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
  const isSap21 = module.slug === "sap-21";
  const isSap22 = module.slug === "sap-22";
  const isSap28 = module.slug === "sap-28";
  const isSap78 = module.slug === "sap-78";
  const isSap12 = module.slug === "sap-12";
  const mobileHistory = isSap12 || isSap21 || isSap28 || isSap78;
  const inlineHistory = module.slug === "pharmacist-id-card" || mobileHistory;
  const historyHref = eServiceHref(module.slug, "history", { replacement, pickup });
  const [toast, setToast] = useState<string | null>(null);
  const [orderItems, setOrderItems] = useState<string[]>(() =>
    getCourseFlow(module.slug)
      ? [module.title, ...(getCourseFlow(module.slug)?.courses ?? MOCK_COURSES).slice(0, 4).map((c) => courseRequestLabel(c, module.slug))]
      : module.slug === "sap-12" ? SAP12_APPLICATION_ITEMS.map((row) => row.item) : [module.title]
  );

  useEffect(() => {
    if (!getCourseFlow(module.slug)) return;
    const selection = loadSap33Selection(module.slug);
    if (selection?.courses?.length) {
      startTransition(() => setOrderItems([module.title, ...selection.courses.map((c) => courseRequestLabel(c, module.slug))]));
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

  const shipToCouncil = state === "pickup" || (isSap21 || isSap22 || isSap28 || isSap78 ? pickup : state === "success");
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
        ? isSap21 || isSap28 || isSap78 ? "อยู่ระหว่างจัดส่งเอกสาร" : "อยู่ระหว่างจัดส่ง"
        : "จัดส่งสำเร็จ";

  return (
    <>
      <EServiceShell
        module={module}
        replacement={replacement}
        pickup={pickup}
        activeStep="delivery"
        requestNo={module.requestNo}
        breadcrumbs={isSap12 ? undefined : [
          { label: "หน้าแรก", href: "/home" },
          { label: "งานบริการ", href: "/service" },
          {
            label: "ประวัติการยื่นคำขอ",
            href: historyHref,
          },
          { label: `หมายเลขคำขอ ${module.requestNo}` },
        ]}
        mobileFooterOnly={mobileHistory}
        footerMeta={inlineHistory && !mobileHistory ? undefined : { title: module.title }}
        footerActions={inlineHistory && !mobileHistory ? undefined : [
          {
            label: "กลับไปหน้าประวัติ",
            href: historyHref,
            variant: mobileHistory ? "outline" : "ghost",
          },
        ]}
      >
        <div className={`${styles.deliveryStatusBlock} ThaiFont`}>
          <div className={`${styles.deliveryStatusTitle} ${isSap28 || isSap78 ? summary.deliveryTitle : ""}`}>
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
            <table className={`${styles.table} ${isSap28 ? summary.orderTable : ""}`}>
              <thead>
                <tr className="ThaiFont">
                  <th>รายการ</th>
                  <th style={{ width: 100, textAlign: "center" }}>จำนวน</th>
                </tr>
              </thead>
              <tbody>
                {displayedItems.map((item, index) => (
                  <tr key={`${item}-${index}`} className="ThaiFont">
                    <td className={isSap28 && index > 0 ? summary.orderItem : undefined}>{item}</td>
                    <td style={{ textAlign: "center" }}>{isSap28 && index === 0 ? null : 1}</td>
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
        {inlineHistory && <Link href={historyHref} className={`${styles.btnOutline} ${mobileHistory ? summary.historyLink : styles.idCardHistory} ThaiFont`}>
          กลับไปหน้าประวัติ
        </Link>}
      </EServiceShell>

      {toast && <ToastBanner message={toast} onDone={() => setToast(null)} />}
    </>
  );
}
