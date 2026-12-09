"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Hourglass, MessageSquareWarning, Pencil, Receipt, XCircle } from "lucide-react";
import MemberProfileFields from "../../MemberProfileFields";
import EServiceShell from "../../EServiceShell";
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
    <section className={shell.card}>
      <h2 className={`${shell.cardTitle} ThaiFont`}>
        <Receipt size={18} color="#686804" /> หมายเลขคำขอ {module.requestNo}
      </h2>
      <div className={shell.tableWrap} style={{ marginTop: "0.75rem" }}>
        <table className={`${shell.table} ${summary.orderTable}`}>
          <thead>
            <tr className="ThaiFont"><th>รายการ</th><th style={{ width: 100, textAlign: "right" }}>จำนวน</th></tr>
          </thead>
          <tbody>
            <tr className="ThaiFont"><td>{SAP79_FORM}</td><td style={{ textAlign: "right" }}>1</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

function mobileHistory(module: EServiceModule) {
  return {
    mobileFooterOnly: true,
    footerMeta: { title: module.title },
    footerActions: [{ label: "กลับไปหน้าประวัติ", href: eServiceHref(module.slug, "history"), variant: "outline" as const }],
  };
}

function HistoryButton({ module }: { module: EServiceModule }) {
  return (
    <Link href={eServiceHref(module.slug, "history")} className={`${shell.btnOutline} ${summary.historyLink} ThaiFont`}>
      กลับไปหน้าประวัติ
    </Link>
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
  return (
    <EServiceShell module={module} activeStep="detail" requestNo={module.requestNo} breadcrumbs={requestCrumbs(module)} {...mobileHistory(module)}>
      {notice && <ToastBanner mobileFlow message="ยื่นคำขอสำเร็จ" detail="รอดำเนินการภายใน 2-3 วัน" onDone={() => setNotice(false)} />}
      <div className={`${shell.statusBanner} ${summary.status} ThaiFont`}>
        <Hourglass size={18} color="#c47a12" /> กำลังดำเนินการ ใช้เวลาดำเนินการ 2-3 วัน
      </div>
      <RequestItems module={module} />
      <div className={styles.actions}>
        <HistoryButton module={module} />
      </div>
    </EServiceShell>
  );
}

/** Figma S4: ผลการดำเนินการ — อนุมัติ / ไม่อนุมัติ (สลับด้วย ?state=rejected) */
export function Sap79ResultPage({ module, approved }: { module: EServiceModule; approved: boolean }) {
  return (
    <EServiceShell module={module} activeStep="result" requestNo={module.requestNo} breadcrumbs={requestCrumbs(module)} {...mobileHistory(module)}>
      <div className={`${styles.result} ThaiFont`} role="status">
        <span className={styles.resultLabel}>ผลสอบประเมินความรู้</span>
        <strong className={approved ? styles.approved : styles.rejected}>
          {approved ? <CheckCircle2 size={28} /> : <XCircle size={28} />}
          {approved ? "อนุมัติ" : "ไม่อนุมัติ"}
        </strong>
        <span>
          สถานะเภสัชกรของท่าน{" "}
          <span className={approved ? styles.statusOk : styles.statusBad}>{approved ? "สถานะปกติ" : "พักใบประกอบ"}</span>
        </span>
      </div>

      {!approved && (
        <section className={`${shell.card} ${styles.reason}`}>
          <MessageSquareWarning size={22} color="#ed1313" aria-hidden="true" />
          <div className="ThaiFont">
            <strong>คำขอกลับมาใช้ใบประกอบวิชาชีพเภสัชกรรมไม่ผ่านการพิจารณา เนื่องจาก</strong>
            <p>{SAP79_REJECTION.reason}</p>
          </div>
          <span className={`${styles.reviewedOn} ThaiFont`}>วันที่พิจารณา: {SAP79_REJECTION.reviewedOn}</span>
        </section>
      )}

      <RequestItems module={module} />
      <div className={styles.actions}>
        <HistoryButton module={module} />
      </div>
    </EServiceShell>
  );
}
