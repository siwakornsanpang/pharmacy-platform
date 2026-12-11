"use client";

import { startTransition, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CircleCheckBig } from "lucide-react";
import EServiceShell from "../../EServiceShell";
import { eServiceHref, type EServiceModule } from "../../eServiceConfig";
import MemberProfileFields from "../../MemberProfileFields";
import { HistoryBackLink, RequestItemsCard, mobileHistoryFooter } from "../../RequestSummaryCards";
import { PaymentInfoCard } from "../../PaymentCards";
import { ToastBanner } from "../../modals";
import shell from "../../EServiceShell.module.css";
import {
  ACTIVITIES, CREDIT_MINIMUM, EXAMPLE_SUBMITTED_PLAN, ROUNDS, TRANSFER_FEE,
  calculateRound, hasIncompleteYears, loadTransferPlan, roundRange, roundTitle, storeTransferPlan,
  type Round, type TransferPlan,
} from "./sap29Data";
import styles from "./Sap29.module.css";
import Sap29TransferWarning from "./Sap29TransferWarning";

function CreditRound({ round, plan, transferHref, reviewHref }: { round: Round; plan: TransferPlan; transferHref?: string; reviewHref?: string }) {
  const isCurrent = round === 3;
  const config = ROUNDS[round];
  const credits = calculateRound(round, plan);
  return <section className={styles.round} aria-label={roundTitle(round)}>
    <header>
      <span>รอบที่ {round}{isCurrent && <span className={styles.currentRound}> (รอบปัจจุบัน)</span>}</span>
      {transferHref && <Link href={transferHref} className={shell.btnOutline}>
        {isCurrent ? "โอนย้ายภายในรอบ" : "โอนย้ายข้ามรอบ"}
      </Link>}
      {reviewHref && <Link href={reviewHref} className={`${shell.btnOutline} ${styles.reviewLink}`}>โอนย้ายภายในรอบ</Link>}
    </header>
    <div className={styles.roundScroll}>
      <div className={styles.roundValues}>
        <dl className={styles.renewal}>
          <div><dt>รอบต่ออายุ</dt><dd><strong>รอบที่ {round}</strong></dd></div>
          <div><dt>ระยะเวลา</dt><dd>{roundRange(round)}</dd></div>
          <div><dt>เกินกำหนด</dt><dd>-</dd></div>
        </dl>
        {credits.map((credit, i) => {
          const change = credit - config.credits[i];
          const future = isCurrent && i === 4;
          return <div className={styles.creditYear} key={i} data-future={future || undefined}>
            <div><strong>ปีที่ {i + 1}</strong><span>{config.firstYear + i}</span></div>
            <div className={transferHref && !future && credit < CREDIT_MINIMUM ? styles.negative : undefined}>
              {transferHref && change !== 0 &&
                <small className={change > 0 ? styles.positive : styles.negative}>({change > 0 ? "+" : ""}{change})</small>}
              <span>{future ? credit : credit.toFixed(1)}</span>
            </div>
          </div>;
        })}
        <div className={styles.roundTotal}><strong>รวมหน่วยกิต</strong><span>{credits.reduce((sum, value) => sum + value, 0).toFixed(1)}</span></div>
      </div>
    </div>
  </section>;
}

export function Sap29ApplyPage({ module, transferConfirmed = false }: { module: EServiceModule; transferConfirmed?: boolean }) {
  const router = useRouter();
  const [plan, setPlan] = useState<TransferPlan>({});
  const [showWarning, setShowWarning] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const applyModule = { ...module, steps: module.steps.map((step) => step.id === "result" ? { ...step, label: "จัดส่งเอกสาร" } : step) };

  useEffect(() => {
    const saved = loadTransferPlan();
    if (saved) startTransition(() => setPlan(saved));
  }, []);

  function next() {
    if (!storeTransferPlan(plan)) {
      setToast("ไม่สามารถบันทึกแบบร่างได้ กรุณาลองอีกครั้ง");
      return;
    }
    router.push(eServiceHref(module.slug, "payment"));
  }

  return <>
    <EServiceShell
      module={applyModule}
      activeStep="apply"
      requestNo={module.requestNo}
      footerMeta={{ title: module.title }}
      footerActions={[
        { label: "บันทึกแบบร่าง", variant: "outline", onClick: () => setToast(storeTransferPlan(plan) ? "บันทึกแบบร่างสำเร็จ" : "ไม่สามารถบันทึกแบบร่างได้ กรุณาลองอีกครั้ง") },
        { label: "ต่อไป", variant: "primary", onClick: () => hasIncompleteYears(plan) && (!transferConfirmed || Object.keys(plan).length === 0) ? setShowWarning(true) : next() },
      ]}
    >
      <div className={styles.applyStack}>
        <section className={`${shell.card} ${styles.panel}`}>
          <h2 className={shell.cardTitle}>ข้อมูลส่วนตัว</h2>
          <MemberProfileFields className={styles.profile} />
        </section>
        <section className={`${shell.card} ${styles.panel}`}>
          <h2 className={shell.cardTitle}>โอนย้ายหน่วยกิต</h2>
          <CreditRound round={3} plan={plan} transferHref={eServiceHref(module.slug, "transfer-current")} />
          <CreditRound round={2} plan={plan} transferHref={eServiceHref(module.slug, "transfer-previous")} />
        </section>
      </div>
      {showWarning && <Sap29TransferWarning onCancel={() => setShowWarning(false)} onConfirm={next} disabled={Object.keys(plan).length === 0} />}
    </EServiceShell>
    {toast && <ToastBanner message={toast} onDone={() => setToast(null)} />}
  </>;
}

export function Sap29ResultPage({ module, submitted }: { module: EServiceModule; submitted: boolean }) {
  const [plan, setPlan] = useState<TransferPlan>(EXAMPLE_SUBMITTED_PLAN);
  const [notice, setNotice] = useState(submitted);
  const historyHref = eServiceHref(module.slug, "history");

  useEffect(() => {
    const saved = loadTransferPlan(true);
    if (saved) startTransition(() => setPlan(saved));
  }, []);

  const applied = ACTIVITIES.filter(({ id }) => plan[id]);

  return <EServiceShell
    module={module}
    activeStep="result"
    requestNo={module.requestNo}
    breadcrumbs={[
      { label: "หน้าแรก", href: "/home" },
      { label: "งานบริการ", href: "/service" },
      { label: "ประวัติการยื่นคำขอ", href: historyHref },
      { label: `หมายเลขคำขอ ${module.requestNo}` },
    ]}
    {...mobileHistoryFooter(module, historyHref)}
  >
    {notice && <ToastBanner mobileFlow message="ยื่นคำขอสำเร็จ" detail="รอดำเนินการภายใน 2-3 วัน" onDone={() => setNotice(false)} />}
    <div className={styles.resultStack}>
      <div className={styles.status} role="status">
        <p>ผลการโอนย้ายหน่วยกิต</p>
        <h2><CircleCheckBig size={32} strokeWidth={1.5} aria-hidden />โอนย้ายหน่วยกิตเรียบร้อย</h2>
      </div>
      <section className={`${shell.card} ${styles.panel}`}>
        <header className={styles.resultHeader}>
          <h2 className={shell.cardTitle}>
            <span className={styles.cpe}><Image unoptimized src="/images/public/service/sap70-cpe.svg" alt="CPE" width={31} height={13} /></span> ผลการปรับหน่วยกิต
          </h2>
          <span>วันที่พิจารณา: 01/12/2569</span>
        </header>
        <CreditRound round={3} plan={plan} />
        <CreditRound round={2} plan={plan} reviewHref={eServiceHref(module.slug, "transfer-previous", { state: "review" })} />
      </section>
      <RequestItemsCard requestNo={module.requestNo} qtyAlign="right" iconVariant="scroll" tableClassName={styles.resultTable}
        rows={[
          { item: module.title.replace(`${module.formCode} `, `${module.formCode}\n`), qty: 1 },
          ...applied.map((item) => ({ item: `${item.credits} หน่วยกิต - ${item.title}`, muted: true, qty: 1 })),
        ]} />
      <PaymentInfoCard total={TRANSFER_FEE} />
      <HistoryBackLink href={historyHref} />
    </div>
  </EServiceShell>;
}
