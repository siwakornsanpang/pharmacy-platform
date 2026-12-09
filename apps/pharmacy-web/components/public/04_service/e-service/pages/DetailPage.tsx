"use client";

import { PromptPayIcon } from "../PaymentCards";
import { startTransition, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CircleCheck, CircleX, Hourglass, MapPin, MessageSquare, MessageSquareWarning, Pencil, Receipt, Wallet, XCircle } from "lucide-react";
import { eServiceHref, type EServiceModule } from "../eServiceConfig";
import EServiceShell from "../EServiceShell";
import { SAP78_DECISION } from "../mockData";
import {
  COUNCIL_ADDRESS,
  MOCK_COURSES,
  MOCK_SAVED_ADDRESSES,
  SAP12_APPLICATION_ITEMS,
  USER_ADDRESS,
  paymentLines,
} from "../mockData";
import { getEServicePaymentLines, loadSap33Selection } from "../selectionStorage";
import { courseRequestLabel, getCourseFlow } from "../courseFlows";
import { AddressEditModal, ToastBanner } from "../modals";
import styles from "../EServiceShell.module.css";
import summary from "./RequestSummary.module.css";

// approved/denied = ผลพิจารณาของคำขอที่ต้องอนุญาต เช่น สภ.78 (Figma 396:26385 / 395:26010)
type DetailState = "preparing" | "edit-saved" | "edit-cancel" | "rejected" | "refund" | "approved" | "denied";

/**
 * Figma S3: กำลังจัดเตรียมเอกสาร
 */
export default function DetailPage({
  module,
  initialState = "preparing",
  showSubmissionNotice = false,
  replacement = false,
  pickup = false,
}: {
  module: EServiceModule;
  initialState?: DetailState;
  showSubmissionNotice?: boolean;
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
  const [state, setState] = useState<DetailState>(initialState);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [submissionNotice, setSubmissionNotice] = useState(showSubmissionNotice);
  const [addressName, setAddressName] = useState(pickup ? COUNCIL_ADDRESS.title : USER_ADDRESS.name);
  const [addressPhone, setAddressPhone] = useState(pickup ? COUNCIL_ADDRESS.phone : USER_ADDRESS.phone);
  const [addressLines, setAddressLines] = useState(pickup ? COUNCIL_ADDRESS.lines : USER_ADDRESS.lines);
  const sap22Lines = isSap22 ? getEServicePaymentLines(module.slug, [], replacement, pickup) : [];
  const [orderItems, setOrderItems] = useState<string[]>(() =>
    getCourseFlow(module.slug)
      ? [module.title, ...(getCourseFlow(module.slug)?.courses ?? MOCK_COURSES).slice(0, 4).map((c) => courseRequestLabel(c, module.slug))]
      : module.slug === "sap-12" ? SAP12_APPLICATION_ITEMS.map((row) => row.item) : [module.title]
  );

  useEffect(() => {
    if (!getCourseFlow(module.slug)) return;
    const selection = loadSap33Selection(module.slug);
    const def = MOCK_SAVED_ADDRESSES.find((a) => a.isDefault) ?? MOCK_SAVED_ADDRESSES[0];
    startTransition(() => {
      if (selection?.courses?.length) {
        setOrderItems([module.title, ...selection.courses.map((c) => courseRequestLabel(c, module.slug))]);
      }
      if (isSap28 && pickup) {
        setAddressName(COUNCIL_ADDRESS.title);
        setAddressPhone(COUNCIL_ADDRESS.phone);
        setAddressLines(COUNCIL_ADDRESS.lines);
      } else if (def) {
        setAddressName(def.name);
        setAddressPhone(def.phone);
        setAddressLines([def.line1, def.line2]);
      }
    });
  }, [isSap28, module.slug, module.title, pickup]);

  const payTotal = useMemo(() => {
    const flow = getCourseFlow(module.slug);
    if (flow) {
      const courses = Math.max(0, orderItems.length - 1);
      return courses * flow.feePerItem + 20 + 50;
    }
    return paymentLines(module.slug).reduce((sum, row) => sum + row.price, 0);
  }, [module.slug, orderItems.length]);
  const displayedTotal = isSap22 ? sap22Lines.reduce((sum, row) => sum + row.price, 0) : payTotal;
  const displayedItems = isSap22 ? sap22Lines.filter((row) => row.kind === "header").map((row) => row.item) : orderItems;

  const decision = state === "approved" || state === "denied" ? SAP78_DECISION : null;
  const statusBanner = decision ? (
      <div className={`${styles.decision} ThaiFont`} role="status">
        {state === "approved" ? <CircleCheck size={40} color="#3d9b35" strokeWidth={1.5} /> : <CircleX size={40} color="#ed1313" strokeWidth={1.5} />}
        <strong>{state === "approved" ? decision.approvedTitle : decision.deniedTitle}</strong>
      </div>
    ) :
    state === "rejected" || state === "refund" ? (
      <div className={`${styles.statusBanner} ThaiFont`} style={{ color: "#c0392b" }}>
        <XCircle size={18} />
        {state === "refund" ? "สถานะ - ไม่ผ่าน คืนเงิน" : "สถานะ - ไม่ผ่าน"}
      </div>
    ) : (
      <div className={`${styles.statusBanner} ${isSap12 || isSap28 || isSap78 ? summary.status : ""} ThaiFont`}>
        <Hourglass size={18} color="#c47a12" />
        {isSap78 ? "อยู่ระหว่างดำเนินการ" : "กำลังดำเนินการ"} ใช้เวลาดำเนินการ 2-3 วัน
      </div>
    );

  return (
    <>
      <EServiceShell
        module={module}
        replacement={replacement}
        pickup={pickup}
        activeStep="detail"
        requestNo={module.requestNo}
        breadcrumbs={isSap12 ? undefined : [
          { label: "หน้าแรก", href: "/home" },
          { label: "งานบริการ", href: "/service" },
          { label: "ประวัติการยื่นคำขอ", href: historyHref },
          { label: `หมายเลขคำขอ ${module.requestNo}` },
        ]}
        mobileFooterOnly={mobileHistory}
        footerMeta={inlineHistory && !mobileHistory ? undefined : { title: module.title }}
        footerActions={mobileHistory ? [{ label: "กลับไปหน้าประวัติ", href: historyHref, variant: "outline" }] : inlineHistory ? undefined : [
          {
            label: "กลับไปหน้าประวัติ",
            href: historyHref,
            variant: "ghost",
          },
          {
            desktopOnly: true,
            label: "ดูสถานะจัดส่ง",
            href: eServiceHref(module.slug, "delivery", { replacement, pickup, state: isSap22 ? undefined : "success" }),
            variant: "outline",
          },
        ]}
      >
        {submissionNotice && <div className={isSap12 || isSap21 || isSap22 || isSap28 || isSap78 ? undefined : styles.sap12MobileOnly}>
          <ToastBanner mobileFlow={!isSap21 && !isSap78} message="ยื่นคำขอสำเร็จ" detail="รอดำเนินการภายใน 2-3 วัน" onDone={() => setSubmissionNotice(false)} />
        </div>}
        {statusBanner}

        {decision && (
          <section className={`${styles.card} ${styles.decisionNote} ThaiFont`}>
            {state === "approved" ? <MessageSquare size={22} color="#3d9b35" aria-hidden /> : <MessageSquareWarning size={22} color="#ed1313" aria-hidden />}
            <div>
              <strong>{state === "approved" ? `เริ่มหยุดประกอบวิชาชีพวันที่ ${decision.startOn}` : "สาเหตุ"}</strong>
              <p>{state === "approved" ? decision.approvedNote : decision.deniedReason}</p>
            </div>
            <span className={styles.decisionDate}>วันที่พิจารณา: {decision.reviewedOn}</span>
          </section>
        )}

        {(state === "rejected" || state === "refund") && (
          <div className={`${styles.warningBox} ThaiFont`} style={{ marginBottom: "1rem" }}>
            {state === "refund"
              ? "คำขอไม่ผ่านและอยู่ระหว่างคืนเงิน — หากที่อยู่ผิดพลาดอาจแก้ไขได้บางกรณี"
              : "คำขอไม่ผ่านเนื่องจากเอกสาร/ข้อมูลไม่ครบ กรุณาตรวจสอบหมายเหตุจากเจ้าหน้าที่"}
          </div>
        )}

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
          <div className={styles.cardHead}>
            <h2 className={`${styles.cardTitle} ThaiFont`}>
              <MapPin size={18} color="#686804" /> ที่อยู่จัดส่ง
            </h2>
            {!inlineHistory && !pickup && <button
              type="button"
              className={`${styles.linkBtn} ThaiFont`}
              onClick={() => setEditing(true)}
            >
              <Pencil size={14} /> เปลี่ยนที่อยู่
            </button>}
          </div>
          <div className={`${styles.infoBox} ThaiFont`}>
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
          <div className={`${styles.infoBox} ThaiFont`}>
            <div className={styles.paymentFact}><span>ยอดชำระเงิน : </span><span>{displayedTotal.toLocaleString("th-TH")} บาท</span></div>
            <div className={styles.paymentFact}><span>ช่องทางชำระเงิน : </span><span className={styles.payWithIcon}><PromptPayIcon size={28} /> QR Prompt Pay</span></div>
            <div className={styles.paymentFact}><span>เวลาชำระเงิน : </span><span>04-01-2026 16:00</span></div>
            {state === "refund" && <div>สถานะคืนเงิน : กำลังคืนเงิน</div>}
          </div>
        </section>
        {inlineHistory && <Link href={historyHref} className={`${styles.btnOutline} ${mobileHistory ? summary.historyLink : styles.idCardHistory} ThaiFont`}>
          กลับไปหน้าประวัติ
        </Link>}
      </EServiceShell>

      {editing && (
        <AddressEditModal
          onClose={() => {
            setEditing(false);
            setState("edit-cancel");
            setToast("แก้ไขที่อยู่จัดส่ง - ไม่ได้บันทึก");
          }}
          onSave={() => {
            setAddressLines(["ที่อยู่จัดส่งที่บันทึกใหม่แล้ว"]);
            setEditing(false);
            setState("edit-saved");
            setToast("แก้ไขที่อยู่จัดส่ง - บันทึกสำเร็จ");
          }}
        />
      )}
      {toast && (
        <ToastBanner
          message={toast}
          tone={state === "edit-cancel" ? "warning" : "success"}
          onDone={() => setToast(null)}
        />
      )}
    </>
  );
}
