"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, MessageSquareMore, Pencil, XCircle } from "lucide-react";
import MemberProfileFields from "../../MemberProfileFields";
import EServiceShell from "../../EServiceShell";
import {
  HistoryBackLink,
  ProcessingStatusBanner,
  RequestItemsCard,
  mobileHistoryFooter,
} from "../../RequestSummaryCards";
import { eServiceHref, type EServiceModule } from "../../eServiceConfig";
import { SAP79_FORM, SAP79_REJECTION, SAP79_STOPPED_ON } from "../../mockData";
import { ToastBanner } from "../../modals";
import shell from "../../EServiceShell.module.css";
import styles from "./Sap79.module.css";
import summary from "../RequestSummary.module.css";

const draftKey = "eservice:sap-79:draft";

function requestCrumbs(module: EServiceModule) {
  return [
    { label: "หน้าแรก", href: "/home" },
    { label: "งานบริการ", href: "/service" },
    { label: "ประวัติการยื่นคำขอ", href: eServiceHref(module.slug, "history") },
    { label: `หมายเลขคำขอ ${module.requestNo}` },
  ];
}

function RequestItems({ module }: { module: EServiceModule }) {
  return (
    <RequestItemsCard
      requestNo={module.requestNo}
      cardClassName={styles.itemsCard}
      tableClassName={`${summary.orderTable} ${styles.itemsTable}`}
      qtyAlign="right"
      iconVariant="scroll"
      rows={[{ item: SAP79_FORM, qty: 1 }]}
    />
  );
}

/** Figma S1: ยื่นคำขอ — ข้อมูลทั้งหมดมาจากระบบ ไม่มีช่องกรอกหรือค่าธรรมเนียม */
export function Sap79ApplyPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);

  function saveDraft() {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ stoppedOn: SAP79_STOPPED_ON, savedAt: Date.now() }));
      setToast("บันทึกแบบร่างแล้ว");
    } catch {
      setToast("ไม่สามารถบันทึกแบบร่างได้");
    }
  }

  return (
    <EServiceShell
      module={module}
      activeStep="apply"
      requestNo={module.requestNo}
      breadcrumbs={[
        { label: "หน้าแรก", href: "/home" },
        { label: "งานบริการ", href: "/service" },
        { label: "สภ.79 คำขอกลับมาใช้ใบประกอบวิชาชีพเภสัชกรรม" },
      ]}
      footerMeta={{ title: module.title }}
      footerActions={[
        { label: "บันทึกแบบร่าง", variant: "outline", onClick: saveDraft },
        { label: "ต่อไป", variant: "primary", onClick: () => router.push(eServiceHref(module.slug, "detail", { submitted: true })) },
      ]}
    >
      {toast && <ToastBanner mobileFlow message={toast} onDone={() => setToast(null)} />}
      <div className={styles.stack}>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>ข้อมูลส่วนตัว</h2>
            <Link href="/profile" className={styles.moreInfo}><Pencil size={24} /> ตรวจสอบข้อมูลเพิ่มเติม</Link>
          </div>
          <MemberProfileFields className={styles.profile} />
        </section>
        <section className={styles.panel}>
          <h2>รายละเอียดคำขอ</h2>
          <dl className={styles.detail}>
            <dt>หยุดประกอบวิชาชีพเมื่อวันที่</dt>
            <dd>{SAP79_STOPPED_ON}</dd>
          </dl>
        </section>
      </div>
    </EServiceShell>
  );
}

/** Figma S3: ตรวจสอบข้อมูล — รอเจ้าหน้าที่พิจารณา */
export function Sap79ReviewPage({ module, showSubmissionNotice = false }: { module: EServiceModule; showSubmissionNotice?: boolean }) {
  const [notice, setNotice] = useState(showSubmissionNotice);
  const historyHref = eServiceHref(module.slug, "history");
  return (
    <EServiceShell module={module} activeStep="detail" requestNo={module.requestNo} breadcrumbs={requestCrumbs(module)} {...mobileHistoryFooter(module, historyHref)}>
      {notice && <ToastBanner mobileFlow message="ยื่นคำขอสำเร็จ" detail="รอดำเนินการภายใน 2-3 วัน" onDone={() => setNotice(false)} />}
      <ProcessingStatusBanner plain />
      <RequestItems module={module} />
      <div className={styles.actions}>
        <HistoryBackLink href={historyHref} />
      </div>
    </EServiceShell>
  );
}

/** Figma S4: ผลการดำเนินการ — อนุมัติ / ไม่อนุมัติ (สลับด้วย ?state=rejected หรือปุ่มจำลอง) */
export function Sap79ResultPage({ module, approved }: { module: EServiceModule; approved: boolean }) {
  const [isApproved, setIsApproved] = useState(approved);
  const historyHref = eServiceHref(module.slug, "history");
  return (
    <EServiceShell module={module} activeStep="result" requestNo={module.requestNo} breadcrumbs={requestCrumbs(module)} {...mobileHistoryFooter(module, historyHref)}>
      <div className={`${styles.result} ThaiFont`} role="status">
        <span className={styles.resultLabel}>ผลสอบประเมินความรู้</span>
        <strong className={isApproved ? styles.approved : styles.rejected}>
          {isApproved ? <CheckCircle2 size={28} /> : <XCircle size={28} />}
          {isApproved ? "อนุมัติ" : "ไม่อนุมัติ"}
        </strong>
        <span className={styles.resultStatus}>
          สถานะเภสัชกรของท่าน{" "}
          <span className={isApproved ? styles.statusOk : styles.statusBad}>{isApproved ? "สถานะปกติ" : "พักใบประกอบ"}</span>
        </span>
      </div>

      {/* shortcut: ปุ่มสลับสถานะจำลองของ สภ.79 สำหรับตรวจ UI, ถอดออกเมื่อต่อ API ผลพิจารณาจริง */}
      <div className={`${shell.decisionDemo} ${styles.demoToggle} ThaiFont`} role="group" aria-label="จำลองผลพิจารณา สภ.79">
        {([
          [true, "อนุมัติ"],
          [false, "ไม่อนุมัติ"],
        ] as const).map(([value, label]) => (
          <button
            key={label}
            type="button"
            className={`${shell.decisionDemoBtn} ${isApproved === value ? shell.decisionDemoBtnActive : ""}`}
            aria-pressed={isApproved === value}
            onClick={() => setIsApproved(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {!isApproved && (
        <section className={`${shell.card} ${styles.reason}`}>
          <span className={styles.reasonIcon} aria-hidden="true">
            <MessageSquareMore size={22} color="var(--es-error)" />
          </span>
          <div className="ThaiFont">
            <strong>คำขอกลับมาใช้ใบประกอบวิชาชีพเภสัชกรรมไม่ผ่านการพิจารณา เนื่องจาก</strong>
            <p>{SAP79_REJECTION.reason}</p>
          </div>
          <span className={`${styles.reviewedOn} ThaiFont`}>วันที่พิจารณา: {SAP79_REJECTION.reviewedOn}</span>
        </section>
      )}

      <RequestItems module={module} />
      <div className={styles.actions}>
        <HistoryBackLink href={historyHref} />
      </div>
    </EServiceShell>
  );
}
