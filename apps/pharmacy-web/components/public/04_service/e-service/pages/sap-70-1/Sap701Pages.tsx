"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, CircleCheck, MapPin, SquarePen, XCircle } from "lucide-react";
import EServiceShell from "../../EServiceShell";
import EsCheckbox from "../../EsCheckbox";
import MemberProfileFields from "../../MemberProfileFields";
import PromptPayCard, { PromptPayFlowModals, usePromptPayFlow } from "../../PromptPayCard";
import { PaymentInfoCard, PaymentMethodCard, ReceiptCard } from "../../PaymentCards";
import {
  HistoryBackLink,
  ProcessingStatusBanner,
  RequestItemsCard,
  mobileHistoryFooter,
} from "../../RequestSummaryCards";
import { eServiceHref, type EServiceModule } from "../../eServiceConfig";
import { COUNCIL_ADDRESS, EMPTY_JURISTIC_RECEIPT, EMPTY_PHARMACIST_RECEIPT } from "../../mockData";
import { ReceiptEditModal, ToastBanner } from "../../modals";
import { draftMessage, useDraftForm } from "../../requestDraft";
import shell from "../../EServiceShell.module.css";
import form from "../Sap22ApplyPage.module.css";
import summary from "../RequestSummary.module.css";
import styles from "./Sap701.module.css";
import {
  SAP701_ADJUSTED,
  SAP701_FEES,
  SAP701_FORM,
  SAP701_MIN_PER_YEAR,
  SAP701_MIN_TOTAL,
  SAP701_REVIEW,
  SAP701_ROUND,
  SAP701_TOTAL,
  creditTotal,
  type CreditRound,
  type Sap701ResultState,
  type Sap701ReviewState,
} from "./sap701Data";

const credit = (value: number) => value.toFixed(1);

// Figma S1: รอบเดียวที่ขาดหน่วยกิตถูกเลือกไว้ให้แล้ว
const initialApplication: { round: string | null } = { round: SAP701_ROUND.id };

function crumbs(module: EServiceModule, withHistory: boolean) {
  return withHistory
    ? [
        { label: "หน้าแรก", href: "/home" },
        { label: "งานบริการ", href: "/service" },
        { label: "ประวัติการยื่นคำขอ", href: eServiceHref(module.slug, "history") },
        { label: `หมายเลขคำขอ ${module.requestNo}` },
      ]
    : [
        { label: "หน้าแรก", href: "/home" },
        { label: "งานบริการ", href: "/service" },
        { label: SAP701_FORM },
      ];
}

/* --------------------------------------------------------------- ตารางหน่วยกิต */

/** ตารางหน่วยกิตต่อรอบ: จอกว้างเป็นแถวเดียว 5 ปี, มือถือเรียงเป็นรายการ (Figma 654:71351 / 539:70524) */
function CreditTable({ round, highlightShortfall }: { round: CreditRound; highlightShortfall: boolean }) {
  const total = creditTotal(round);
  const low = (value: number) => highlightShortfall && value < SAP701_MIN_PER_YEAR;
  return (
    <div className={styles.credit}>
      <dl className={styles.roundInfo}>
        <div>
          <dt>รอบต่ออายุ</dt>
          <dd className={styles.strong}>{round.label}</dd>
        </div>
        <div>
          <dt>ระยะเวลา</dt>
          <dd>{round.period}</dd>
        </div>
        <div>
          <dt>เกินกำหนด</dt>
          <dd className={styles.red}>{round.overdue}</dd>
        </div>
      </dl>
      <ol className={styles.years}>
        {round.years.map((item, index) => (
          <li key={item.year}>
            <span className={styles.yearHead}>
              ปีที่ {index + 1} <small>{item.year}</small>
            </span>
            <span className={`${styles.yearValue} ${low(item.credits) ? styles.red : ""}`}>{credit(item.credits)}</span>
          </li>
        ))}
      </ol>
      <div className={styles.total}>
        <span>รวมหน่วยกิต</span>
        <strong className={highlightShortfall && total < SAP701_MIN_TOTAL ? styles.red : undefined}>{credit(total)}</strong>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ S1 */

export function Sap701ApplyPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [{ round: selected }, setApplication, saveDraft] = useDraftForm(module.slug, initialApplication);
  const [message, setMessage] = useState("");
  const round = SAP701_ROUND;
  const passes = creditTotal(round) >= SAP701_MIN_TOTAL && round.years.every((y) => y.credits >= SAP701_MIN_PER_YEAR);

  function goNext() {
    if (!selected) return setMessage("กรุณาเลือกรอบการศึกษาต่อเนื่องที่ต้องการสอบ");
    saveDraft();
    router.push(eServiceHref(module.slug, "payment"));
  }

  return (
    <EServiceShell
      module={module}
      activeStep="apply"
      requestNo={module.requestNo}
      breadcrumbs={crumbs(module, false)}
      footerMeta={{ title: module.title }}
      footerActions={[
        {
          label: "บันทึกแบบร่าง",
          variant: "outline",
          onClick: () => {
            setMessage(draftMessage(saveDraft()));
          },
        },
        { label: "ต่อไป", variant: "primary", onClick: goNext },
      ]}
    >
      <div className={form.form}>
        <section className={form.panel}>
          <div className={styles.panelHead}>
            <h2>ข้อมูลส่วนตัว</h2>
            <a href="#sap701-round" className={styles.moreLink}>
              <SquarePen size={24} aria-hidden /> ตรวจสอบข้อมูลเพิ่มเติม
            </a>
          </div>
          <MemberProfileFields className={form.profile} />
        </section>

        <section className={form.panel} aria-labelledby="sap701-round">
          <h2 id="sap701-round">เลือกรอบการศึกษาต่อเนื่องที่ต้องการสอบ</h2>
          <div className={styles.rules}>
            <p>การดำเนินการเก็บหน่วยกิตการศึกษาต่อเนื่องชดเชย</p>
            <ol>
              <li>
                ผู้ที่ยื่นคำขอรับการประเมินความรู้ทางการศึกษาต่อเนื่อง ให้ดำเนินการให้แล้วเสร็จภายในปีการศึกษาต่อเนื่องที่ท่านยื่นคำขอรับการประเมิน
                (31 ธันวาคมของทุกปี) หากพ้นเวลาดังกล่าวท่านต้องยื่นคำขอฯ ใหม่อีกครั้ง
              </li>
              <li>
                ค่าธรรมเนียม
                <ol>
                  <li>ค่าสมัครสอบ จำนวน 2 ชุดวิชา เป็นเงิน 2,000 บาท</li>
                  <li>ค่าเก็บหน่วยกิตชดเชย เป็นเงิน 1,000 บาท</li>
                  <li>
                    กรณีผู้ที่เก็บหน่วยกิตชดเชยครบเกิน 1 ปีนับจากวันที่หน่วยกิตไม่เป็นไปตามหลักเกณฑ์
                    ต้องชำระค่าปรับปรุงระบบฐานข้อมูลเพิ่มอีก เป็นเงิน 1,000 บาท (หากไม่เกิน 1 ปีไม่ต้องชำระค่าธรรมเนียมรายการนี้)
                  </li>
                </ol>
              </li>
              <li>การชำระค่าธรรมเนียมให้ชำระภายหลังผ่านการประเมินความรู้ฯ ตามเกณฑ์เรียบร้อยแล้ว</li>
            </ol>
          </div>

          <div className={`${styles.roundCard} ${selected === round.id ? styles.roundSelected : ""}`}>
            <div className={styles.roundHead}>
              <div className={styles.check}>
                <EsCheckbox
                  id={`sap701-${round.id}`}
                  checked={selected === round.id}
                  aria-label={round.label}
                  onChange={() => {
                    setApplication((current) => ({ round: current.round === round.id ? null : round.id }));
                    setMessage("");
                  }}
                />
                <label htmlFor={`sap701-${round.id}`}>{round.label}</label>
              </div>
              {!passes && <span className={styles.red}>ไม่ผ่านเกณฑ์</span>}
            </div>
            <CreditTable round={round} highlightShortfall />
          </div>
        </section>
        {message && (
          <p role="status" className={form.notice}>
            {message}
          </p>
        )}
      </div>
    </EServiceShell>
  );
}

/* ------------------------------------------------------------------ S2 */

function RequestCard({ requestNo, withPrice, detailed }: { requestNo: string; withPrice: boolean; detailed: boolean }) {
  return (
    <RequestItemsCard
      requestNo={requestNo}
      withPrice={withPrice}
      cardClassName={styles.itemsCard}
      tableClassName={`${summary.orderTable} ${styles.itemsTable}`}
      qtyAlign="right"
      iconVariant="scroll"
      rows={
        detailed
          ? [
              { item: SAP701_FORM, bold: true },
              ...SAP701_FEES.map((row) => ({
                item: row.item,
                qty: row.qty,
                price: withPrice ? row.price : undefined,
                muted: true,
                cellClassName: styles.mutedItem,
              })),
            ]
          : [{ item: SAP701_FORM, qty: 1 }]
      }
      fees={
        withPrice
          ? [
              { label: "ค่าธรรมเนียม", qty: 1, price: 0 },
              { label: "ค่าจัดส่ง", qty: 1, price: 0 },
            ]
          : undefined
      }
      total={withPrice ? SAP701_TOTAL : undefined}
    />
  );
}

function MobilePickupAddress() {
  return (
    <section className={`${shell.card} ${styles.pickupCard} ThaiFont`}>
      <h2 className={shell.cardTitle}>
        <MapPin size={18} color="var(--es-olive)" aria-hidden /> ที่อยู่จัดส่ง
      </h2>
      <div className={`${shell.choiceRow} ${styles.pickupOptions}`}>
        <button type="button" className={`${shell.choice} ${shell.choiceActive}`} aria-pressed="true">
          <Building2 size={16} aria-hidden /> รับเองที่สภา
        </button>
        <button type="button" className={shell.choice} disabled>
          <MapPin size={16} aria-hidden /> ที่อยู่ของฉัน
        </button>
      </div>
      <div className={`${shell.infoBox} ${styles.pickupInfo}`}>
        <p className={shell.shipInfoName}>
          <strong>{COUNCIL_ADDRESS.title}</strong>
          <span className={shell.savedCardSep} aria-hidden />
          <span>{COUNCIL_ADDRESS.phone}</span>
        </p>
        <p>{COUNCIL_ADDRESS.lines.join(" ")}</p>
      </div>
      <p className={`${shell.idCardWarning} ${styles.pickupWarning}`}>
        ที่อยู่จัดส่งไม่สามารถเปลี่ยนแปลงภายหลังได้
      </p>
    </section>
  );
}

export function Sap701PaymentPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);
  const { phase, seconds, start } = usePromptPayFlow({
    onSuccess: () => router.push(eServiceHref(module.slug, "detail", { submitted: true })),
  });
  const [receipt, setReceipt] = useState(EMPTY_PHARMACIST_RECEIPT);
  const [editingReceipt, setEditingReceipt] = useState(false);

  return (
    <>
      <EServiceShell
        module={module}
        activeStep="payment"
        requestNo={module.requestNo}
        breadcrumbs={crumbs(module, false)}
        footerMeta={{ title: module.title }}
        footerActions={[
          { label: "บันทึกแบบร่าง", variant: "outline", onClick: () => setToast("บันทึกแบบร่างแล้ว"), disabled: phase !== "form" },
          { label: "ชำระเงิน", variant: "primary", onClick: start, disabled: phase !== "form" },
        ]}
      >
        {toast && <ToastBanner mobileFlow message={toast} onDone={() => setToast(null)} />}
        {phase !== "form" ? (
          <PromptPayCard seconds={seconds} />
        ) : (
          <>
            <MobilePickupAddress />
            <RequestCard requestNo={module.requestNo} withPrice detailed />
            <PaymentMethodCard />
            <ReceiptCard mode="pharmacist" pharmacist={receipt} onEdit={() => setEditingReceipt(true)} />
          </>
        )}
      </EServiceShell>

      {editingReceipt && (
        <ReceiptEditModal
          mode="pharmacist"
          pharmacist={receipt}
          juristic={EMPTY_JURISTIC_RECEIPT}
          onClose={() => setEditingReceipt(false)}
          onSavePharmacist={(data) => {
            setReceipt(data);
            setEditingReceipt(false);
            setToast("บันทึกการแก้ไขข้อมูลใบเสร็จสำเร็จ");
          }}
          onSaveJuristic={() => setEditingReceipt(false)}
        />
      )}
      <PromptPayFlowModals phase={phase} />
    </>
  );
}

/* ------------------------------------------------------------- S3 / S4 */

export function Sap701ReviewPage({
  module,
  state,
  showSubmissionNotice = false,
}: {
  module: EServiceModule;
  state: Sap701ReviewState;
  showSubmissionNotice?: boolean;
}) {
  const [notice, setNotice] = useState(showSubmissionNotice);
  const [toast, setToast] = useState<string | null>(null);
  const historyHref = eServiceHref(module.slug, "history");
  return (
    <EServiceShell
      module={module}
      activeStep="detail"
      requestNo={module.requestNo}
      breadcrumbs={crumbs(module, true)}
      {...mobileHistoryFooter(module, historyHref)}
    >
      {notice && <ToastBanner mobileFlow message="ยื่นคำขอสำเร็จ" detail="รอดำเนินการภายใน 2-3 วัน" onDone={() => setNotice(false)} />}
      {toast && <ToastBanner mobileFlow message={toast} onDone={() => setToast(null)} />}
      {state === "waiting" ? (
        <ProcessingStatusBanner plain />
      ) : (
        <div className={`${styles.status} ThaiFont`} role="status">
          <CircleCheck size={48} className={styles.green} aria-hidden />
          <p>อนุญาตให้สอบประเมินความรู้ระหว่างวันที่ {SAP701_REVIEW.examWindow}</p>
          {/* ระบบสอบอยู่นอกเว็บนี้ และส่งอีเมลแจ้งเภสัชกรเหมือนเดิม (Figma note 410:33764) */}
          <button
            type="button"
            className={`${shell.btnOutline} ${styles.examBtn} ThaiFont`}
            onClick={() => {
              setNotice(false);
              setToast("ส่งลิงก์ข้อสอบไปที่อีเมลของท่านแล้ว (ตัวอย่าง)");
            }}
          >
            รับข้อสอบ
          </button>
        </div>
      )}

      {/* shortcut: ปุ่มสลับสถานะจำลองของ สภ.70/1 สำหรับตรวจ UI, ถอดออกเมื่อต่อ API จริง */}
      <div className={`${shell.decisionDemo} ThaiFont`} role="group" aria-label="จำลองสถานะตรวจสอบ สภ.70/1">
        <Link
          href={eServiceHref(module.slug, "detail", { state: "waiting" })}
          className={`${shell.decisionDemoBtn} ${styles.demoLink} ${state === "waiting" ? shell.decisionDemoBtnActive : ""}`}
          aria-current={state === "waiting" ? "page" : undefined}
        >
          รอตรวจสอบ
        </Link>
        <Link
          href={eServiceHref(module.slug, "detail")}
          className={`${shell.decisionDemoBtn} ${styles.demoLink} ${state === "approved" ? shell.decisionDemoBtnActive : ""}`}
          aria-current={state === "approved" ? "page" : undefined}
        >
          อนุญาตให้สอบ
        </Link>
        <Link href={eServiceHref(module.slug, "result")} className={`${shell.decisionDemoBtn} ${styles.demoLink}`}>
          ผลการดำเนินการ
        </Link>
      </div>

      <RequestCard requestNo={module.requestNo} withPrice={false} detailed />
      <PaymentInfoCard total={SAP701_TOTAL} paidAt={SAP701_REVIEW.paidAt} />
      <div className={styles.actions}>
        <HistoryBackLink href={historyHref} />
      </div>
    </EServiceShell>
  );
}

export function Sap701ResultPage({ module, state }: { module: EServiceModule; state: Sap701ResultState }) {
  const historyHref = eServiceHref(module.slug, "history");
  return (
    <EServiceShell
      module={module}
      activeStep="result"
      requestNo={module.requestNo}
      breadcrumbs={crumbs(module, true)}
      {...mobileHistoryFooter(module, historyHref)}
    >
      <div className={`${styles.result} ThaiFont`} role="status">
        <span>ผลสอบประเมินความรู้</span>
        {state === "passed" ? (
          <strong className={styles.green}>
            <CircleCheck className={styles.desktopResultIcon} size={36} aria-hidden />
            <Image unoptimized className={styles.mobileResultImage} src="/images/public/service/sap70-result-passed.svg" width={24} height={24} alt="" />
            ผ่าน
          </strong>
        ) : (
          <strong className={styles.red}>
            <XCircle className={styles.desktopResultIcon} size={36} aria-hidden />
            <Image unoptimized className={styles.mobileResultImage} src="/images/public/service/sap70-result-expired.svg" width={24} height={24} alt="" />
            สิ้นสุดระยะเวลาการสอบ
          </strong>
        )}
      </div>

      {/* shortcut: ปุ่มสลับสถานะจำลองของ สภ.70/1 สำหรับตรวจ UI, ถอดออกเมื่อต่อ API จริง */}
      <div className={`${shell.decisionDemo} ${styles.resultDemo} ThaiFont`} role="group" aria-label="จำลองผลสอบ สภ.70/1">
        <Link
          href={eServiceHref(module.slug, "result")}
          className={`${shell.decisionDemoBtn} ${styles.demoLink} ${state === "passed" ? shell.decisionDemoBtnActive : ""}`}
          aria-current={state === "passed" ? "page" : undefined}
        >
          ผ่าน
        </Link>
        <Link
          href={eServiceHref(module.slug, "result", { state: "expired" })}
          className={`${shell.decisionDemoBtn} ${styles.demoLink} ${state === "expired" ? shell.decisionDemoBtnActive : ""}`}
          aria-current={state === "expired" ? "page" : undefined}
        >
          สิ้นสุดระยะเวลาการสอบ
        </Link>
      </div>

      <section className={shell.card}>
        <div className={styles.cpeHead}>
          <span className={styles.cpeBadge}>
            <span className={styles.desktopResultIcon}>CPE</span>
            <Image unoptimized className={styles.mobileResultImage} src="/images/public/service/sap70-cpe.svg" width={31.2975} height={12.996} alt="CPE" />
          </span>
          <h2 className="ThaiFont">ผลการปรับหน่วยกิต</h2>
          <span className={styles.reviewedOn}>วันที่พิจารณา: {SAP701_REVIEW.reviewedOn}</span>
        </div>
        <div className={`${styles.roundCard} ${styles.roundSelected}`}>
          <div className={styles.roundHead}>{SAP701_ROUND.label}</div>
          <CreditTable round={state === "passed" ? SAP701_ADJUSTED : SAP701_ROUND} highlightShortfall={false} />
        </div>
      </section>

      <RequestCard requestNo={module.requestNo} withPrice={false} detailed={false} />
      <PaymentInfoCard total={SAP701_TOTAL} paidAt={SAP701_REVIEW.paidAt} />
      <div className={styles.actions}>
        <HistoryBackLink href={historyHref} />
      </div>
    </EServiceShell>
  );
}
