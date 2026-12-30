"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CircleCheck,
  CircleChevronDown,
  CircleChevronUp,
  CircleMinus,
  CirclePlus,
  CircleX,
  MessageSquareText,
  Upload,
  XCircle,
} from "lucide-react";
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
import { EMPTY_JURISTIC_RECEIPT, EMPTY_PHARMACIST_RECEIPT } from "../../mockData";
import { ReceiptEditModal, ToastBanner } from "../../modals";
import shell from "../../EServiceShell.module.css";
import styles from "./Sap46.module.css";
import {
  SAP46_ACTIVITIES,
  SAP46_FEE_PER_REQUEST,
  SAP46_FORM,
  SAP46_RESULTS,
  SAP46_SAMPLE_REQUESTS,
  activityCredits,
  emptyRow,
  formatCredits,
  loadSap46Draft,
  loadSap46Requests,
  requestNoAt,
  rowMissing,
  saveSap46Draft,
  saveSap46Requests,
  type Sap46Activity,
  type Sap46Request,
  type Sap46ResultState,
  type Sap46Row,
} from "./sap46Data";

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
  const serviceCrumbs = [
    { label: "หน้าแรก", href: "/home" },
    { label: "งานบริการ", href: "/service" },
  ];
  return requests?.length === 1 ? [
    ...serviceCrumbs,
    { label: "ประวัติการยื่นคำขอ", href: eServiceHref(module.slug, "history") },
    { label: `หมายเลขคำขอ ${requests[0].requestNo}` },
  ] : [...serviceCrumbs, { label: SAP46_FORM }];
}

/* ------------------------------------------------------------------ S1 */

type Selection = Record<string, Sap46Row[]>;

const FILE_RULE = "กรุณาเลือกไฟล์ PDF, JPG หรือ PNG ขนาดไม่เกิน 10 MB";

function UploadButton({ index, value, onChange, onReject, invalid }: { index: number; value: string; onChange: (name: string) => void; onReject: () => void; invalid: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const clearFile = () => {
    if (input.current) input.current.value = "";
    onChange("");
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        hidden
        accept=".pdf,.jpg,.jpeg,.png"
        aria-invalid={invalid || undefined}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          if (!/\.(pdf|jpe?g|png)$/i.test(file.name) || !file.size || file.size > 10 * 1024 * 1024) onReject();
          else onChange(file.name);
        }}
      />
      {value ? (
        <div className={`${styles.uploadedBox} ${invalid ? styles.invalid : ""} ThaiFont`}>
          <button
            type="button"
            className={`${styles.uploadTrigger} ThaiFont`}
            onClick={() => input.current?.click()}
            title={value}
            aria-label={`อัปโหลดหลักฐานลำดับที่ ${index + 1}: ${value}`}
          >
            <CircleCheck size={16} aria-hidden />
            <span>{value}</span>
          </button>
          <button
            type="button"
            className={styles.uploadRemove}
            onClick={clearFile}
            title="ลบไฟล์"
            aria-label={`ลบหลักฐานลำดับที่ ${index + 1}`}
          >
            <CircleX size={16} aria-hidden />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={`${styles.upload} ${invalid ? styles.invalid : ""} ThaiFont`}
          onClick={() => input.current?.click()}
          title="อัปโหลดหลักฐาน"
          aria-label={`อัปโหลดหลักฐานลำดับที่ ${index + 1}`}
        >
          <Upload size={16} aria-hidden />
          <span>อัปโหลด</span>
        </button>
      )}
    </>
  );
}

function ActivityRows({
  activity,
  rows,
  showErrors,
  onChange,
  onRejectFile,
}: {
  activity: Sap46Activity;
  rows: Sap46Row[];
  showErrors: boolean;
  onChange: (rows: Sap46Row[]) => void;
  onRejectFile: () => void;
}) {
  const update = (index: number, key: string, value: string) =>
    onChange(rows.map((row, i) => (i === index ? ({ ...row, [key]: value } as Sap46Row) : row)));
  // สัดส่วนคอลัมน์ตาม Figma S1 (node 372:48766): 1-field 512/248/248, 2-field 500/164x3, 3-field 450/131.5x4
  const columns =
    activity.fields.length === 1
      ? "48px minmax(0, 512fr) minmax(0, 248fr) minmax(0, 248fr)"
      : activity.fields.length === 2
        ? "48px minmax(0, 500fr) repeat(3, minmax(0, 164fr))"
        : "48px minmax(0, 450fr) repeat(4, minmax(0, 131.5fr))";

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
      </div>
      {rows.map((row, index) => (
        <div className={styles.row} key={index} style={{ gridTemplateColumns: columns }}>
          <span className={styles.rowNo}>
            <span className={styles.mobileLabel}>ลำดับ </span>
            {index + 1}
          </span>
          {activity.fields.map((field, fieldIndex) => {
            const invalid = showErrors && field.required && !row[field.key]?.trim();
            return (
              <label key={field.key} className={`${styles.cell} ${fieldIndex === 0 ? styles.cellTopic : ""}`}>
                <span className={styles.mobileLabel}>
                  {fieldIndex === 0 && <span className={styles.mobileRowNum}>{index + 1}. </span>}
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
                    aria-required={field.required || undefined}
                    onChange={(event) => update(index, field.key, event.target.value)}
                  />
                ) : (
                  <select
                    className={`${styles.input} ${styles.select} ThaiFont`}
                    value={row[field.key] ?? ""}
                    aria-label={`${field.label} ลำดับที่ ${index + 1}`}
                    aria-required={field.required || undefined}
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
          <label className={`${styles.cell} ${styles.cellCredits} ${activity.fields.length !== 2 ? styles.cellCreditsFull : ""}`}>
            <span className={styles.mobileLabel}>
              จำนวนหน่วยกิต{activity.creditsRequired && <em>*</em>}
            </span>
            {/* ระบบคำนวณให้ ผู้ยื่นไม่ต้องประเมินเอง (Figma note 409:33076) */}
            <input
              className={`${styles.input} ${styles.readonly} ThaiFont`}
              value={formatCredits(activity.rowCredits(row))}
              readOnly
              aria-label={`จำนวนหน่วยกิต ลำดับที่ ${index + 1}`}
            />
          </label>
          <div className={`${styles.cell} ${styles.cellEvidence}`}>
            <span className={styles.mobileLabel}>
              หลักฐาน{activity.evidenceRequired && <em>*</em>}
            </span>
            <UploadButton
              index={index}
              value={row.evidence}
              invalid={showErrors && activity.evidenceRequired && !row.evidence}
              onChange={(name) => update(index, "evidence", name)}
              onReject={onRejectFile}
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
        <CirclePlus size={24} aria-hidden /> เพิ่มหลักฐาน
      </button>
    </div>
  );
}

export function Sap46ApplyPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [selection, setSelection] = useState<Selection>({});
  const [collapsedRules, setCollapsedRules] = useState<Record<string, boolean>>({});
  const [showErrors, setShowErrors] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setSelection(loadSap46Draft()), 0);
    return () => window.clearTimeout(id);
  }, []);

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
    const requests = buildRequests();
    saveSap46Requests(requests);
    saveSap46Draft(requests);
    router.push(eServiceHref(module.slug, "payment"));
  };

  const saveDraft = () => {
    saveSap46Draft(buildRequests());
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
      {toast && <ToastBanner mobileFlow message={toast} tone={toast === FILE_RULE ? "danger" : "success"} onDone={() => setToast(null)} />}
      <div className={`${styles.stack} ThaiFont`}>
        <section className={styles.panel} aria-labelledby="sap46-profile">
          <h2 id="sap46-profile">ข้อมูลส่วนตัว</h2>
          <MemberProfileFields className={styles.profile} />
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
              const rulesCollapsed = !!collapsedRules[activity.id];
              return (
                <li key={activity.id} className={`${styles.activity} ${open ? styles.activityOpen : ""}`}>
                  <div className={styles.activityHead}>
                    <div className={styles.activityTitle}>
                      <EsCheckbox id={`sap46-${activity.id}`} checked={open} onChange={() => toggle(activity)} aria-label={`${activity.no}. ${activity.title}`} />
                      <label htmlFor={`sap46-${activity.id}`}>
                        {activity.no}. {activity.title}
                      </label>
                    </div>
                    {open && <strong className={styles.credits}>{formatCredits(activityCredits(activity, rows))} หน่วยกิต</strong>}
                  </div>
                  {open && (
                    <>
                      <dl className={`${styles.rules} ${rulesCollapsed ? styles.rulesCollapsed : ""}`}>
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
                      <button
                        type="button"
                        className={`${styles.rulesToggle} ThaiFont`}
                        aria-expanded={!rulesCollapsed}
                        onClick={() => setCollapsedRules((current) => ({ ...current, [activity.id]: !current[activity.id] }))}
                      >
                        {rulesCollapsed ? (
                          <><CircleChevronDown size={16} aria-hidden /> อ่านหลักเกณฑ์</>
                        ) : (
                          <><CircleChevronUp size={16} aria-hidden /> ดูน้อยลง</>
                        )}
                      </button>
                      <ActivityRows
                        activity={activity}
                        rows={rows}
                        showErrors={showErrors}
                        onChange={(value) => setSelection((current) => ({ ...current, [activity.id]: value }))}
                        onRejectFile={() => setToast(FILE_RULE)}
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
    <RequestItemsCard
      requestNo={request.requestNo}
      withPrice={withPrice}
      cardClassName={styles.requestCard}
      tableClassName={styles.itemsTable}
      qtyAlign="right"
      iconVariant="scroll"
      rows={[
        { item: SAP46_FORM, bold: true },
        { item: itemLabel(request), qty: 1, price: withPrice ? SAP46_FEE_PER_REQUEST : undefined, muted: true },
      ]}
      fees={withFees ? [
        { label: "ค่าธรรมเนียม", qty: 1, price: 0 },
        { label: "ค่าจัดส่ง", qty: 1, price: 0 },
      ] : undefined}
      total={withFees ? SAP46_FEE_PER_REQUEST : undefined}
    />
  );
}

export function Sap46PaymentPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const requests = useRequests();
  const [toast, setToast] = useState<string | null>(null);
  const { phase, seconds, start } = usePromptPayFlow({
    onSuccess: () => {
      if (requests) saveSap46Requests(requests);
      router.push(eServiceHref(module.slug, "detail", { submitted: true }));
    },
  });

  const [receipt, setReceipt] = useState(EMPTY_PHARMACIST_RECEIPT);
  const [editingReceipt, setEditingReceipt] = useState(false);

  return (
    <>
      <EServiceShell
        module={module}
        activeStep="payment"
        requestNo={requests?.[0]?.requestNo}
        breadcrumbs={[
          { label: "หน้าแรก", href: "/home" },
          { label: "งานบริการ", href: "/service" },
          { label: SAP46_FORM },
        ]}
        footerMeta={{ title: module.title }}
        footerActions={[
          { label: "บันทึกแบบร่าง", variant: "outline", onClick: () => {
            if (requests) saveSap46Draft(requests);
            setToast("บันทึกแบบร่างแล้ว");
          }, disabled: phase !== "form" || !requests },
          { label: "ชำระเงิน", variant: "primary", onClick: start, disabled: phase !== "form" || !requests },
        ]}
      >
        {toast && <ToastBanner mobileFlow message={toast} onDone={() => setToast(null)} />}
        {phase !== "form" ? (
          <PromptPayCard seconds={seconds} />
        ) : (
          <div className={styles.paymentStack}>
            {/* แยกหมายเลขคำขอต่อหัวข้อตั้งแต่หน้าชำระเงิน (Figma note 408:25027) */}
            {requests?.map((request) => <RequestCard key={request.requestNo} request={request} withPrice withFees />)}
            <PaymentMethodCard />
            {/* Figma: นิติบุคคลเป็นสถานะปิดใช้สำหรับ สภ.46 */}
            <ReceiptCard mode="pharmacist" pharmacist={receipt} onEdit={() => setEditingReceipt(true)} showWarning={false} />
          </div>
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

export function Sap46ReviewPage({ module, showSubmissionNotice = false }: { module: EServiceModule; showSubmissionNotice?: boolean }) {
  const requests = useRequests();
  const [notice, setNotice] = useState(showSubmissionNotice);
  const historyHref = eServiceHref(module.slug, "history");
  return (
    <EServiceShell module={module} activeStep="detail" requestNo={bandRequestNo(requests)} breadcrumbs={requestCrumbs(module, requests)} {...mobileHistoryFooter(module, historyHref)}>
      {notice && <ToastBanner mobileFlow message="ยื่นคำขอสำเร็จ" detail="รอดำเนินการภายใน 2-3 วัน" onDone={() => setNotice(false)} />}
      <div className={`${styles.reviewStack} ThaiFont`}>
        <ProcessingStatusBanner plain className={styles.reviewStatus} />
        {requests?.map((request) => (
          <RequestCard key={request.requestNo} request={request} withPrice={requests.length > 1} />
        ))}
        {requests && <PaymentInfoCard total={requests.length * SAP46_FEE_PER_REQUEST} paidAt={SAP46_RESULTS.paidAt} />}
        <HistoryBackLink href={historyHref} className={styles.back} />
      </div>
    </EServiceShell>
  );
}


export function Sap46ResultPage({ module, state, requestNo }: { module: EServiceModule; state: Sap46ResultState; requestNo?: string }) {
  const all = useRequests();
  const historyHref = eServiceHref(module.slug, "history");
  const request = all && (requestNo
    ? all.find((item) => item.requestNo === requestNo) ?? { ...SAP46_SAMPLE_REQUESTS[0], requestNo }
    : all[0]);
  const requests = request ? [request] : null;
  const requested = request?.credits ?? 0;
  const awarded = state === "partial" ? Math.max(0, Math.min(SAP46_RESULTS.partial.credits, requested - 1)) : requested;
  const remark = state === "rejected" ? {
    title: "คำขอรับรองหน่วยกิตของคุณไม่ผ่านการพิจารณา เนื่องจาก",
    text: SAP46_RESULTS.rejected.reason,
  } : state === "partial" ? {
    title: "ความเห็นคณะกรรมการ",
    text: SAP46_RESULTS.partial.remark,
  } : null;

  return (
    <EServiceShell module={module} activeStep="result" requestNo={request?.requestNo} breadcrumbs={requestCrumbs(module, requests)} {...mobileHistoryFooter(module, historyHref)}>
      <div className={`${styles.reviewStack} ThaiFont`}>
        {request && <>
          <div className={`${styles.result} ThaiFont`} role="status">
            {state === "rejected" ? (
              <strong className={styles.rejected}>
                <XCircle size={36} strokeWidth={1.5} aria-hidden /> ไม่ผ่านการพิจารณา
              </strong>
            ) : (
              <>
                <span>จำนวนหน่วยกิตที่ได้รับ</span>
                <strong className={styles.approved}>
                  <CheckCircle2 size={36} strokeWidth={1.5} aria-hidden /> {formatCredits(awarded)} หน่วยกิต
                </strong>
              </>
            )}
          </div>

          {remark && (
            <section className={`${shell.card} ${styles.remark} ${state === "rejected" ? styles.remarkBad : styles.remarkOk}`}>
              <span className={styles.remarkIcon}><MessageSquareText size={24} strokeWidth={1.5} aria-hidden /></span>
              <div>
                <h2>{remark.title}</h2>
                <p>{remark.text}</p>
              </div>
              <span className={styles.reviewedOn}>วันที่พิจารณา: {SAP46_RESULTS.reviewedOn}</span>
            </section>
          )}

          <RequestCard request={request} withPrice={false} />
          <PaymentInfoCard total={SAP46_FEE_PER_REQUEST} paidAt={SAP46_RESULTS.paidAt} />
        </>}
        <HistoryBackLink href={historyHref} className={styles.back} />
      </div>
    </EServiceShell>
  );
}
