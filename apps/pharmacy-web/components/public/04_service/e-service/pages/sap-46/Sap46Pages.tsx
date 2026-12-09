"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CircleCheck,
  CirclePlus,
  CreditCard,
  Hourglass,
  MessageSquareText,
  MessageSquareWarning,
  ScrollText,
  CircleMinus,
  Upload,
  XCircle,
} from "lucide-react";
import EServiceShell from "../../EServiceShell";
import EsCheckbox from "../../EsCheckbox";
import PromptPayCard from "../../PromptPayCard";
import { PromptPayIcon, PaymentMethodCard, ReceiptCard } from "../../PaymentCards";
import { eServiceHref, type EServiceModule } from "../../eServiceConfig";
import { MOCK_JURISTIC_RECEIPT, MOCK_PHARMACIST_RECEIPT } from "../../mockData";
import { ReceiptEditModal, ToastBanner } from "../../modals";
import shell from "../../EServiceShell.module.css";
import styles from "./Sap46.module.css";
import {
  SAP46_ACTIVITIES,
  SAP46_FEE_PER_REQUEST,
  SAP46_FORM,
  SAP46_RESULTS,
  activityCredits,
  emptyRow,
  formatCredits,
  loadSap46Requests,
  requestNoAt,
  rowMissing,
  saveSap46Requests,
  type Sap46Activity,
  type Sap46Request,
  type Sap46ResultState,
  type Sap46Row,
} from "./sap46Data";

const profile = [
  ["ชื่อภาษาไทย", "ภก. สมชาย รักชาติ"],
  ["ชื่อภาษาอังกฤษ", "Mr.Somchai Rakchat"],
  ["เลขประจำตัวสภ.", "ภ.1234"],
  ["เลขบัตรประจำตัวประชาชน", "1 5021 31549 878"],
] as const;

const money = (value: number) => value.toLocaleString("th-TH", { minimumFractionDigits: 2 });
const itemLabel = (request: Sap46Request) => `${formatCredits(request.credits)} หน่วยกิต - ${request.title}`;

function useRequests() {
  const [requests, setRequests] = useState<Sap46Request[] | null>(null);
  useEffect(() => {
    // อ่านจาก sessionStorage หลัง mount เพื่อไม่ให้ HTML ฝั่ง server ไม่ตรงกับ client
    const id = window.setTimeout(() => setRequests(loadSap46Requests()), 0);
    return () => window.clearTimeout(id);
  }, []);
  return requests;
}

/** หมายเลขคำขอมุมขวา: แสดงเฉพาะเมื่อมีคำขอเดียว (Figma note 408:29772) */
const bandRequestNo = (requests: Sap46Request[] | null) => (requests && requests.length === 1 ? requests[0].requestNo : undefined);

function requestCrumbs(module: EServiceModule, requests: Sap46Request[] | null) {
  return [
    { label: "หน้าแรก", href: "/home" },
    { label: "งานบริการ", href: "/service" },
    { label: "ประวัติการยื่นคำขอ", href: eServiceHref(module.slug, "history") },
    { label: requests?.length === 1 ? `หมายเลขคำขอ ${requests[0].requestNo}` : SAP46_FORM },
  ];
}

/* ------------------------------------------------------------------ S1 */

type Selection = Record<string, Sap46Row[]>;

function UploadButton({ value, onChange, invalid }: { value: string; onChange: (name: string) => void; invalid: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        hidden
        accept=".pdf,.jpg,.jpeg,.png"
        onChange={(event) => onChange(event.target.files?.[0]?.name ?? value)}
      />
      <button
        type="button"
        className={`${styles.upload} ${value ? styles.uploaded : ""} ${invalid ? styles.invalid : ""} ThaiFont`}
        onClick={() => input.current?.click()}
        title={value || "อัปโหลดหลักฐาน"}
      >
        {value ? <CircleCheck size={16} /> : <Upload size={16} />}
        <span>{value || "อัปโหลด"}</span>
      </button>
    </>
  );
}

function ActivityRows({
  activity,
  rows,
  showErrors,
  onChange,
}: {
  activity: Sap46Activity;
  rows: Sap46Row[];
  showErrors: boolean;
  onChange: (rows: Sap46Row[]) => void;
}) {
  const update = (index: number, key: string, value: string) =>
    onChange(rows.map((row, i) => (i === index ? ({ ...row, [key]: value } as Sap46Row) : row)));
  const columns = `40px minmax(0, 1fr) ${activity.fields.slice(1).map(() => "minmax(96px, 128px)").join(" ")} minmax(88px, 112px) minmax(120px, 160px) 32px`;

  return (
    <div className={styles.rows}>
      <div className={styles.rowHead} style={{ gridTemplateColumns: columns }}>
        <span>ลำดับ</span>
        {activity.fields.map((field) => (
          <span key={field.key}>
            {field.label}
            {field.required && <em>*</em>}
          </span>
        ))}
        <span>
          จำนวนหน่วยกิต{activity.creditsRequired && <em>*</em>}
        </span>
        <span>
          หลักฐาน{activity.evidenceRequired && <em>*</em>}
        </span>
        <span aria-hidden />
      </div>
      {rows.map((row, index) => (
        <div className={styles.row} key={index} style={{ gridTemplateColumns: columns }}>
          <span className={styles.rowNo}>
            <span className={styles.mobileLabel}>ลำดับ </span>
            {index + 1}
          </span>
          {activity.fields.map((field) => {
            const invalid = showErrors && field.required && !row[field.key]?.trim();
            return (
              <label key={field.key} className={styles.cell}>
                <span className={styles.mobileLabel}>
                  {field.label}
                  {field.required && <em>*</em>}
                </span>
                {field.kind === "text" ? (
                  <input
                    className={`${styles.input} ${invalid ? styles.invalid : ""} ThaiFont`}
                    value={row[field.key] ?? ""}
                    placeholder={field.placeholder}
                    aria-label={`${field.label} ลำดับที่ ${index + 1}`}
                    aria-invalid={invalid || undefined}
                    onChange={(event) => update(index, field.key, event.target.value)}
                  />
                ) : (
                  <select
                    className={`${styles.input} ${styles.select} ThaiFont`}
                    value={row[field.key] ?? ""}
                    aria-label={`${field.label} ลำดับที่ ${index + 1}`}
                    onChange={(event) => update(index, field.key, event.target.value)}
                  >
                    {field.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                )}
              </label>
            );
          })}
          <label className={styles.cell}>
            <span className={styles.mobileLabel}>จำนวนหน่วยกิต</span>
            {/* ระบบคำนวณให้ ผู้ยื่นไม่ต้องประเมินเอง (Figma note 409:33076) */}
            <input
              className={`${styles.input} ${styles.readonly} ThaiFont`}
              value={formatCredits(activity.rowCredits(row))}
              readOnly
              aria-label={`จำนวนหน่วยกิต ลำดับที่ ${index + 1}`}
            />
          </label>
          <div className={styles.cell}>
            <span className={styles.mobileLabel}>
              หลักฐาน{activity.evidenceRequired && <em>*</em>}
            </span>
            <UploadButton
              value={row.evidence}
              invalid={showErrors && activity.evidenceRequired && !row.evidence}
              onChange={(name) => update(index, "evidence", name)}
            />
          </div>
          <span className={styles.removeCell}>
            {rows.length > 1 && (
              <button
                type="button"
                className={styles.removeRow}
                aria-label={`ลบหลักฐานลำดับที่ ${index + 1}`}
                title="ลบหลักฐาน"
                onClick={() => onChange(rows.filter((_, i) => i !== index))}
              >
                <CircleMinus size={22} />
              </button>
            )}
          </span>
        </div>
      ))}
      <button type="button" className={`${styles.addRow} ThaiFont`} onClick={() => onChange([...rows, emptyRow(activity)])}>
        <CirclePlus size={18} /> เพิ่มหลักฐาน
      </button>
    </div>
  );
}

export function Sap46ApplyPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [selection, setSelection] = useState<Selection>({});
  const [showErrors, setShowErrors] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const chosen = SAP46_ACTIVITIES.filter((activity) => selection[activity.id]);
  const incomplete = chosen.some((activity) => selection[activity.id].some((row) => rowMissing(activity, row)));

  const toggle = (activity: Sap46Activity) =>
    setSelection((current) => {
      const next = { ...current };
      if (next[activity.id]) delete next[activity.id];
      else next[activity.id] = [emptyRow(activity)];
      return next;
    });

  const buildRequests = (): Sap46Request[] =>
    chosen.map((activity, index) => ({
      requestNo: requestNoAt(index),
      activityId: activity.id,
      title: activity.title,
      credits: activityCredits(activity, selection[activity.id]),
      rows: selection[activity.id],
    }));

  const next = () => {
    if (!chosen.length) return;
    if (incomplete) {
      setShowErrors(true);
      setToast("กรุณากรอกข้อมูลที่มีเครื่องหมาย * ให้ครบ");
      return;
    }
    saveSap46Requests(buildRequests());
    router.push(eServiceHref(module.slug, "payment"));
  };

  const saveDraft = () => {
    saveSap46Requests(buildRequests());
    setToast("บันทึกแบบร่างแล้ว");
  };

  return (
    <EServiceShell
      module={module}
      activeStep="apply"
      requestNo={module.requestNo}
      breadcrumbs={[
        { label: "หน้าแรก", href: "/home" },
        { label: "งานบริการ", href: "/service" },
        { label: SAP46_FORM },
      ]}
      footerMeta={{ title: module.title }}
      footerActions={[
        { label: "บันทึกแบบร่าง", variant: "outline", onClick: saveDraft, disabled: !chosen.length },
        { label: "ต่อไป", variant: "primary", onClick: next, disabled: !chosen.length },
      ]}
    >
      {toast && <ToastBanner mobileFlow message={toast} onDone={() => setToast(null)} />}
      <div className={`${styles.stack} ThaiFont`}>
        <section className={styles.panel} aria-labelledby="sap46-profile">
          <h2 id="sap46-profile">ข้อมูลส่วนตัว</h2>
          <dl className={styles.profile}>
            {profile.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={styles.panel} aria-labelledby="sap46-activities">
          <h2 id="sap46-activities">เลือกกิจกรรมที่ต้องการขอหน่วยกิต</h2>
          <p className={styles.intro}>
            จำนวนหน่วยกิตที่แสดงเป็นการคำนวณเบื้องต้น จำนวนหน่วยกิตที่ได้รับจริงขึ้นอยู่กับดุลพินิจของคณะกรรมการ
            <br />
            ท่านสามารถยื่นคำขอได้กิจกรรมละ 1 ครั้ง/ปีการศึกษาต่อเนื่อง
          </p>
          <ul className={styles.activities}>
            {SAP46_ACTIVITIES.map((activity) => {
              const rows = selection[activity.id];
              const open = !!rows;
              return (
                <li key={activity.id} className={`${styles.activity} ${open ? styles.activityOpen : ""}`}>
                  <div className={styles.activityHead}>
                    <label className={styles.activityTitle}>
                      <EsCheckbox checked={open} onChange={() => toggle(activity)} aria-label={`เลือกกิจกรรม ${activity.no}`} />
                      <span>
                        {activity.no}. {activity.title}
                      </span>
                    </label>
                    {open && <strong className={styles.credits}>{formatCredits(activityCredits(activity, rows))} หน่วยกิต</strong>}
                  </div>
                  {open && (
                    <>
                      <dl className={styles.rules}>
                        <dt>หลักเกณฑ์</dt>
                        <dd>
                          {activity.criteria.map((line) => (
                            <span key={line} className={line.startsWith("•") ? styles.bullet : undefined}>
                              {line.replace(/^•\s*/, "")}
                            </span>
                          ))}
                        </dd>
                        <dt>หลักฐาน</dt>
                        <dd>{activity.evidence}</dd>
                        <dt>หน่วยกิตที่รองรับ</dt>
                        <dd>{activity.cap}</dd>
                      </dl>
                      <ActivityRows
                        activity={activity}
                        rows={rows}
                        showErrors={showErrors}
                        onChange={(value) => setSelection((current) => ({ ...current, [activity.id]: value }))}
                      />
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <p className={styles.note}>
          หมายเหตุ: กรณีคำขอไม่ผ่านการพิจารณา สภาจะไม่คืนค่าบริการ กรุณาตรวจสอบข้อมูลและเอกสารให้ถูกต้องครบถ้วนก่อนส่งคำขอ
        </p>
      </div>
    </EServiceShell>
  );
}

/* ------------------------------------------------------------------ S2 */

function RequestCard({ request, withPrice, withFees }: { request: Sap46Request; withPrice: boolean; withFees?: boolean }) {
  return (
    <section className={shell.card}>
      <h2 className={`${shell.cardTitle} ThaiFont`}>
        <ScrollText size={18} color="#686804" /> หมายเลขคำขอ {request.requestNo}
      </h2>
      <div className={shell.tableWrap} style={{ marginTop: "0.75rem" }}>
        <table className={`${shell.table} ${styles.itemsTable}`}>
          <thead>
            <tr className="ThaiFont">
              <th>รายการ</th>
              <th style={{ width: 90, textAlign: withPrice ? "center" : "right" }}>จำนวน</th>
              {withPrice && <th style={{ width: 120, textAlign: "right" }}>ราคา</th>}
            </tr>
          </thead>
          <tbody>
            <tr className={`ThaiFont ${styles.formRow}`}>
              <td colSpan={withPrice ? 3 : 2}>{SAP46_FORM}</td>
            </tr>
            <tr className="ThaiFont">
              <td className={styles.muted}>{itemLabel(request)}</td>
              <td style={{ textAlign: withPrice ? "center" : "right" }}>1</td>
              {withPrice && <td style={{ textAlign: "right" }}>{money(SAP46_FEE_PER_REQUEST)}</td>}
            </tr>
            {withFees && (
              <>
                <tr aria-hidden>
                  <td colSpan={3} className={shell.paySepCell} />
                </tr>
                <tr className="ThaiFont">
                  <td>ค่าธรรมเนียม</td>
                  <td style={{ textAlign: "center" }}>1</td>
                  <td style={{ textAlign: "right" }}>{money(0)}</td>
                </tr>
                <tr className="ThaiFont">
                  <td>ค่าจัดส่ง</td>
                  <td style={{ textAlign: "center" }}>1</td>
                  <td style={{ textAlign: "right" }}>{money(0)}</td>
                </tr>
                <tr className={`${shell.payTotalRow} ThaiFont`}>
                  <td colSpan={2}>
                    <strong>ยอดชำระรวม</strong>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <strong>{money(SAP46_FEE_PER_REQUEST)}</strong>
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

export function Sap46PaymentPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const requests = useRequests();
  const [phase, setPhase] = useState<"form" | "qr" | "checking" | "success">("form");
  const [seconds, setSeconds] = useState(14 * 60 + 59);
  const [toast, setToast] = useState<string | null>(null);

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

  const [receipt, setReceipt] = useState(MOCK_PHARMACIST_RECEIPT);
  const [editingReceipt, setEditingReceipt] = useState(false);

  return (
    <>
      <EServiceShell
        module={module}
        activeStep="payment"
        requestNo={bandRequestNo(requests)}
        breadcrumbs={[
          { label: "หน้าแรก", href: "/home" },
          { label: "งานบริการ", href: "/service" },
          { label: SAP46_FORM },
        ]}
        footerMeta={{ title: module.title }}
        footerActions={[
          { label: "บันทึกแบบร่าง", variant: "outline", onClick: () => setToast("บันทึกแบบร่างแล้ว"), disabled: phase !== "form" },
          { label: "ชำระเงิน", variant: "primary", onClick: () => setPhase("qr"), disabled: phase !== "form" || !requests },
        ]}
      >
        {toast && <ToastBanner mobileFlow message={toast} onDone={() => setToast(null)} />}
        {phase !== "form" ? (
          <PromptPayCard seconds={seconds} />
        ) : (
          <>
            {/* แยกหมายเลขคำขอต่อหัวข้อตั้งแต่หน้าชำระเงิน (Figma note 408:25027) */}
            {requests?.map((request) => <RequestCard key={request.requestNo} request={request} withPrice withFees />)}
            {requests && requests.length > 1 && (
              <p className={`${styles.grandTotal} ThaiFont`}>
                ยอดชำระรวมทั้งหมด {requests.length} คำขอ <strong>{money(requests.length * SAP46_FEE_PER_REQUEST)} บาท</strong>
              </p>
            )}
            <PaymentMethodCard />
            {/* Figma: นิติบุคคลเป็นสถานะปิดใช้สำหรับ สภ.46 */}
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

function PaymentInfo({ total }: { total: number }) {
  return (
    <section className={shell.card}>
      <h2 className={`${shell.cardTitle} ThaiFont`}>
        <CreditCard size={18} color="#686804" /> ข้อมูลชำระเงิน
      </h2>
      <dl className={`${styles.payInfo} ThaiFont`}>
        <dt>ยอดชำระเงิน :</dt>
        <dd>{total.toLocaleString("th-TH")} บาท</dd>
        <dt>ช่องทางชำระเงิน :</dt>
        <dd>
          <PromptPayIcon size={28} /> QR Prompt Pay
        </dd>
        <dt>เวลาชำระเงิน :</dt>
        <dd>{SAP46_RESULTS.paidAt}</dd>
      </dl>
    </section>
  );
}

function HistoryButton({ module }: { module: EServiceModule }) {
  return (
    <Link href={eServiceHref(module.slug, "history")} className={`${shell.btnOutline} ${styles.back} ThaiFont`}>
      กลับไปหน้าประวัติ
    </Link>
  );
}

export function Sap46ReviewPage({ module, showSubmissionNotice = false }: { module: EServiceModule; showSubmissionNotice?: boolean }) {
  const requests = useRequests();
  const [notice, setNotice] = useState(showSubmissionNotice);
  return (
    <EServiceShell module={module} activeStep="detail" requestNo={bandRequestNo(requests)} breadcrumbs={requestCrumbs(module, requests)}>
      {notice && <ToastBanner mobileFlow message="ชำระเงินสำเร็จ · รอดำเนินการภายใน 2-3 วัน" onDone={() => setNotice(false)} />}
      <div className={`${shell.statusBanner} ThaiFont`}>
        <Hourglass size={18} color="#c47a12" /> กำลังดำเนินการ ใช้เวลาดำเนินการ 2-3 วัน
      </div>
      {requests?.map((request) => (
        <RequestCard key={request.requestNo} request={request} withPrice={requests.length > 1} />
      ))}
      {requests && <PaymentInfo total={requests.length * SAP46_FEE_PER_REQUEST} />}
      <div className={styles.actions}>
        <HistoryButton module={module} />
        <Link href={eServiceHref(module.slug, "result")} className={`${shell.btnGhost} ThaiFont`}>
          ตัวอย่างหน้า ผลการดำเนินการ
        </Link>
      </div>
    </EServiceShell>
  );
}


const RESULT_STATES: { id: Sap46ResultState; label: string }[] = [
  { id: "approved", label: "ผ่าน" },
  { id: "partial", label: "ผ่าน + ได้ไม่ครบ" },
  { id: "rejected", label: "ไม่ผ่าน" },
];

export function Sap46ResultPage({ module, state }: { module: EServiceModule; state: Sap46ResultState }) {
  const all = useRequests();
  // ผลพิจารณาเป็นของคำขอเดียว (1 กิจกรรม = 1 หมายเลข) แสดงคำขอแรกเป็นตัวอย่าง
  const request = all?.[0] ?? null;
  const requests = request ? [request] : null;
  const requested = request?.credits ?? 0;
  // ได้ไม่ครบ: ต่ำกว่าที่ขอเสมอ (ตัวอย่าง Figma ขอ 5 ได้ 4)
  const awarded = state === "partial" ? Math.max(0.5, Math.min(SAP46_RESULTS.partial.credits, requested - 1)) : requested;

  return (
    <EServiceShell module={module} activeStep="result" requestNo={request?.requestNo} breadcrumbs={requestCrumbs(module, requests)}>
      {request && (
        <>
          <div className={`${styles.result} ThaiFont`} role="status">
            {state === "rejected" ? (
              <strong className={styles.rejected}>
                <XCircle size={30} /> ไม่ผ่านการพิจารณา
              </strong>
            ) : (
              <>
                <span>จำนวนหน่วยกิตที่ได้รับ{state === "partial" && ` (ขอ ${formatCredits(requested)} หน่วยกิต)`}</span>
                <strong className={styles.approved}>
                  <CheckCircle2 size={30} /> {formatCredits(awarded)} หน่วยกิต
                </strong>
              </>
            )}
          </div>

          {/* กล่องความเห็น: ผ่าน = เขียว, ไม่ผ่าน = แดง พร้อมวันที่พิจารณา (Figma note 409:32563) */}
          {state === "partial" && (
            <section className={`${styles.remark} ${styles.remarkOk} ThaiFont`}>
              <MessageSquareText size={20} />
              <div>
                <strong>ความเห็นคณะกรรมการ</strong>
                <p>{SAP46_RESULTS.partial.remark}</p>
              </div>
              <span className={styles.reviewedOn}>วันที่พิจารณา: {SAP46_RESULTS.reviewedOn}</span>
            </section>
          )}
          {state === "rejected" && (
            <section className={`${styles.remark} ${styles.remarkBad} ThaiFont`}>
              <MessageSquareWarning size={20} />
              <div>
                <strong>คำขอรับรองหน่วยของคุณไม่ผ่านการพิจารณา เนื่องจาก</strong>
                <p>{SAP46_RESULTS.rejected.reason}</p>
              </div>
              <span className={styles.reviewedOn}>วันที่พิจารณา: {SAP46_RESULTS.reviewedOn}</span>
            </section>
          )}

          <RequestCard request={request} withPrice={false} />
          <PaymentInfo total={SAP46_FEE_PER_REQUEST} />
        </>
      )}
      <div className={styles.actions}>
        <HistoryButton module={module} />
        {RESULT_STATES.filter((item) => item.id !== state).map((item) => (
          <Link key={item.id} href={eServiceHref(module.slug, "result", { state: item.id === "approved" ? undefined : item.id })} className={`${shell.btnGhost} ThaiFont`}>
            ตัวอย่างหน้า {item.label}
          </Link>
        ))}
      </div>
    </EServiceShell>
  );
}
