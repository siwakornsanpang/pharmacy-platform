"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, CircleCheck, CreditCard, Hourglass, ScrollText, SquarePen, XCircle } from "lucide-react";
import EServiceShell from "../../EServiceShell";
import PromptPayCard from "../../PromptPayCard";
import { PromptPayIcon, PaymentMethodCard, ReceiptCard } from "../../PaymentCards";
import { eServiceHref, type EServiceModule } from "../../eServiceConfig";
import { MOCK_JURISTIC_RECEIPT, MOCK_PHARMACIST_RECEIPT } from "../../mockData";
import { ReceiptEditModal, ToastBanner } from "../../modals";
import shell from "../../EServiceShell.module.css";
import form from "../Sap22ApplyPage.module.css";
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

const profile = [
  ["ชื่อภาษาไทย", "ภก. สมชาย รักชาติ"],
  ["ชื่อภาษาอังกฤษ", "Mr.Somchai Rakchat"],
  ["เลขประจำตัวสภ.", "ภ.1234"],
  ["เลขบัตรประจำตัวประชาชน", "1 5021 31549 878"],
] as const;

const money = (value: number) => value.toLocaleString("th-TH", { minimumFractionDigits: 2 });
const credit = (value: number) => value.toFixed(1);

/** เลือกรอบไว้ระหว่างเปิดแท็บ (ยังไม่มี API บันทึกแบบร่าง) */
// Figma S1: รอบเดียวที่ขาดหน่วยกิตถูกเลือกไว้ให้แล้ว
let draftRound: string | null = SAP701_ROUND.id;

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
  const [selected, setSelected] = useState<string | null>(draftRound);
  const [message, setMessage] = useState("");
  const round = SAP701_ROUND;
  const passes = creditTotal(round) >= SAP701_MIN_TOTAL && round.years.every((y) => y.credits >= SAP701_MIN_PER_YEAR);

  function goNext() {
    if (!selected) return setMessage("กรุณาเลือกรอบการศึกษาต่อเนื่องที่ต้องการสอบ");
    draftRound = selected;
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
            draftRound = selected;
            setMessage("เก็บแบบร่างไว้ระหว่างที่เปิดแท็บนี้");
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
              <SquarePen size={18} aria-hidden /> ตรวจสอบข้อมูลเพิ่มเติม
            </a>
          </div>
          <dl className={form.profile}>
            {profile.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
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
              <label className={styles.check}>
                <input
                  type="checkbox"
                  checked={selected === round.id}
                  onChange={(event) => {
                    setSelected(event.target.checked ? round.id : null);
                    setMessage("");
                  }}
                />
                {round.label}
              </label>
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

function RequestCard({ withPrice, detailed }: { withPrice: boolean; detailed: boolean }) {
  return (
    <section className={shell.card}>
      <h2 className={`${shell.cardTitle} ThaiFont`}>
        <ScrollText size={18} color="#686804" /> หมายเลขคำขอ {SAP701_REQUEST_NO}
      </h2>
      <div className={shell.tableWrap}>
        <table className={`${shell.table} ${styles.items}`}>
          <thead>
            <tr className="ThaiFont">
              <th>รายการ</th>
              <th className={withPrice ? styles.center : styles.right}>จำนวน</th>
              {withPrice && <th className={styles.right}>ราคา</th>}
            </tr>
          </thead>
          <tbody>
            {detailed ? (
              <>
                <tr className={`ThaiFont ${styles.formRow}`}>
                  <td colSpan={withPrice ? 3 : 2}>{SAP701_FORM}</td>
                </tr>
                {SAP701_FEES.map((row) => (
                  <tr key={row.item} className="ThaiFont">
                    <td className={styles.muted}>{row.item}</td>
                    <td className={withPrice ? styles.center : styles.right}>{row.qty}</td>
                    {withPrice && <td className={styles.right}>{money(row.price)}</td>}
                  </tr>
                ))}
              </>
            ) : (
              <tr className="ThaiFont">
                <td>{SAP701_FORM}</td>
                <td className={styles.right}>1</td>
              </tr>
            )}
            {withPrice && (
              <>
                <tr aria-hidden>
                  <td colSpan={3} className={shell.paySepCell} />
                </tr>
                <tr className={`ThaiFont ${styles.feeRow}`}>
                  <td>ค่าธรรมเนียม</td>
                  <td className={styles.center}>1</td>
                  <td className={styles.right}>{money(0)}</td>
                </tr>
                <tr className={`ThaiFont ${styles.feeRow}`}>
                  <td>ค่าจัดส่ง</td>
                  <td className={styles.center}>1</td>
                  <td className={styles.right}>{money(0)}</td>
                </tr>
                <tr className={`${shell.payTotalRow} ThaiFont`}>
                  <td colSpan={2}>
                    <strong>ยอดชำระรวม</strong>
                  </td>
                  <td className={styles.right}>
                    <strong>{money(SAP701_TOTAL)}</strong>
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const SAP701_REQUEST_NO = "2569/012";

export function Sap701PaymentPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [phase, setPhase] = useState<"form" | "qr" | "checking" | "success">("form");
  const [seconds, setSeconds] = useState(14 * 60 + 59);
  const [toast, setToast] = useState<string | null>(null);
  const [receipt, setReceipt] = useState(MOCK_PHARMACIST_RECEIPT);
  const [editingReceipt, setEditingReceipt] = useState(false);

  useEffect(() => {
    if (phase !== "qr") return;
    const tick = window.setInterval(() => setSeconds((s) => (s > 0 ? s - 1 : 0)), 1000);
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
      const t = window.setTimeout(() => router.push(eServiceHref(module.slug, "detail", { submitted: true })), 1600);
      return () => window.clearTimeout(t);
    }
  }, [phase, module.slug, router]);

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
          { label: "ชำระเงิน", variant: "primary", onClick: () => setPhase("qr"), disabled: phase !== "form" },
        ]}
      >
        {toast && <ToastBanner mobileFlow message={toast} onDone={() => setToast(null)} />}
        {phase !== "form" ? (
          <PromptPayCard seconds={seconds} />
        ) : (
          <>
            <RequestCard withPrice detailed />
            <PaymentMethodCard />
            <ReceiptCard mode="pharmacist" pharmacist={receipt} onEdit={() => setEditingReceipt(true)} />
          </>
        )}
      </EServiceShell>

      {editingReceipt && (
        <ReceiptEditModal
          mode="pharmacist"
          pharmacist={receipt}
          juristic={MOCK_JURISTIC_RECEIPT}
          onClose={() => setEditingReceipt(false)}
          onSavePharmacist={(data) => {
            setReceipt(data);
            setEditingReceipt(false);
            setToast("บันทึกการแก้ไขข้อมูลใบเสร็จสำเร็จ");
          }}
          onSaveJuristic={() => setEditingReceipt(false)}
        />
      )}
      {phase === "checking" && (
        <div className={shell.overlay} role="dialog" aria-modal="true">
          <div className={shell.modal}>
            <Hourglass size={48} color="#c47a12" />
            <h2 className={`${shell.modalTitle} ThaiFont`}>กำลังตรวจสอบการชำระเงิน</h2>
            <p className={`${shell.modalDesc} ThaiFont`}>กรุณารอสักครู่</p>
          </div>
        </div>
      )}
      {phase === "success" && (
        <div className={shell.overlay} role="dialog" aria-modal="true">
          <div className={shell.modal}>
            <CheckCircle2 size={52} color="#3d6b1f" />
            <h2 className={`${shell.modalTitle} ThaiFont`}>ชำระเงินเรียบร้อย</h2>
            <p className={`${shell.modalDesc} ThaiFont`}>ระบบจะนำท่านเข้าสู่หน้าสถานะโดยอัตโนมัติ</p>
          </div>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------- S3 / S4 */

function PaymentInfo() {
  return (
    <section className={shell.card}>
      <h2 className={`${shell.cardTitle} ThaiFont`}>
        <CreditCard size={18} color="#686804" /> ข้อมูลชำระเงิน
      </h2>
      <dl className={`${styles.payInfo} ThaiFont`}>
        <dt>ยอดชำระเงิน :</dt>
        <dd>{SAP701_TOTAL.toLocaleString("th-TH")} บาท</dd>
        <dt>ช่องทางชำระเงิน :</dt>
        <dd>
          <PromptPayIcon size={24} /> QR Prompt Pay
        </dd>
        <dt>เวลาชำระเงิน :</dt>
        <dd>{SAP701_REVIEW.paidAt}</dd>
      </dl>
    </section>
  );
}

function Actions({ module, demos }: { module: EServiceModule; demos: { href: string; label: string }[] }) {
  return (
    <div className={styles.actions}>
      <Link href={eServiceHref(module.slug, "history")} className={`${shell.btnOutline} ${styles.back} ThaiFont`}>
        กลับไปหน้าประวัติ
      </Link>
      {demos.map((demo) => (
        <Link key={demo.href} href={demo.href} className={`${shell.btnGhost} ${styles.demo} ThaiFont`}>
          ตัวอย่างหน้า {demo.label}
        </Link>
      ))}
    </div>
  );
}

export function Sap701ReviewPage({
  module,
  state,
  showSubmissionNotice = false,
}: {
  module: EServiceModule;
  state: Sap701ReviewState;
  showSubmissionNotice?: boolean;
}) {
  const [toast, setToast] = useState<string | null>(showSubmissionNotice ? "ยื่นคำขอสำเร็จ · รอดำเนินการภายใน 2-3 วัน" : null);
  return (
    <EServiceShell
      module={module}
      activeStep="detail"
      requestNo={module.requestNo}
      breadcrumbs={crumbs(module, true)}
      footerMeta={{ title: module.title }}
      footerActions={[{ label: "กลับไปหน้าประวัติ", variant: "outline", href: eServiceHref(module.slug, "history") }]}
      mobileFooterOnly
    >
      {toast && <ToastBanner mobileFlow message={toast} onDone={() => setToast(null)} />}
      {state === "waiting" ? (
        <div className={`${shell.statusBanner} ThaiFont`}>
          <Hourglass size={18} color="#c47a12" /> กำลังดำเนินการ ใช้เวลาดำเนินการ 2-3 วัน
        </div>
      ) : (
        <div className={`${styles.status} ThaiFont`} role="status">
          <CircleCheck size={40} className={styles.green} aria-hidden />
          <p>อนุญาตให้สอบประเมินความรู้ระหว่างวันที่ {SAP701_REVIEW.examWindow}</p>
          {/* ระบบสอบอยู่นอกเว็บนี้ และส่งอีเมลแจ้งเภสัชกรเหมือนเดิม (Figma note 410:33764) */}
          <button type="button" className={`${shell.btnOutline} ${styles.examBtn} ThaiFont`} onClick={() => setToast("ส่งลิงก์ข้อสอบไปที่อีเมลของท่านแล้ว (ตัวอย่าง)")}>
            รับข้อสอบ
          </button>
        </div>
      )}
      <RequestCard withPrice={false} detailed />
      <PaymentInfo />
      <Actions
        module={module}
        demos={[
          state === "waiting"
            ? { href: eServiceHref(module.slug, "detail"), label: "อนุญาตให้สอบ" }
            : { href: eServiceHref(module.slug, "detail", { state: "waiting" }), label: "รอตรวจสอบ" },
          { href: eServiceHref(module.slug, "result"), label: "ผลการดำเนินการ" },
        ]}
      />
    </EServiceShell>
  );
}

export function Sap701ResultPage({ module, state }: { module: EServiceModule; state: Sap701ResultState }) {
  return (
    <EServiceShell
      module={module}
      activeStep="result"
      requestNo={module.requestNo}
      breadcrumbs={crumbs(module, true)}
      footerMeta={{ title: module.title }}
      footerActions={[{ label: "กลับไปหน้าประวัติ", variant: "outline", href: eServiceHref(module.slug, "history") }]}
      mobileFooterOnly
    >
      <div className={`${styles.result} ThaiFont`} role="status">
        <span>ผลสอบประเมินความรู้</span>
        {state === "passed" ? (
          <strong className={styles.green}>
            <CircleCheck size={28} aria-hidden /> ผ่าน
          </strong>
        ) : (
          <strong className={styles.red}>
            <XCircle size={28} aria-hidden /> สิ้นสุดระยะเวลาการสอบ
          </strong>
        )}
      </div>

      <section className={shell.card}>
        <div className={styles.cpeHead}>
          <span className={styles.cpeBadge}>CPE</span>
          <h2 className="ThaiFont">ผลการปรับหน่วยกิต</h2>
          <span className={styles.reviewedOn}>วันที่พิจารณา: {SAP701_REVIEW.reviewedOn}</span>
        </div>
        <div className={styles.roundCard}>
          <div className={styles.roundHead}>{SAP701_ROUND.label}</div>
          <CreditTable round={state === "passed" ? SAP701_ADJUSTED : SAP701_ROUND} highlightShortfall={false} />
        </div>
      </section>

      <RequestCard withPrice={false} detailed={false} />
      <PaymentInfo />
      <Actions
        module={module}
        demos={[
          state === "passed"
            ? { href: eServiceHref(module.slug, "result", { state: "expired" }), label: "สิ้นสุดระยะเวลาการสอบ" }
            : { href: eServiceHref(module.slug, "result"), label: "ผ่าน" },
        ]}
      />
    </EServiceShell>
  );
}
