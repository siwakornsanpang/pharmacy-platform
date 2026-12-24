"use client";

import { PaymentInfoCard } from "../PaymentCards";
import {
  HistoryBackLink,
  ProcessingStatusBanner,
  RequestItemsCard,
  ShippingAddressCard,
} from "../RequestSummaryCards";
import { startTransition, useEffect, useMemo, useState } from "react";
import { CircleCheck, CircleX, MessageSquare, MessageSquareWarning, XCircle } from "lucide-react";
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
import { getDeliveryAddress } from "../deliveryAddress";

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
  requestNo = module.requestNo,
}: {
  module: EServiceModule;
  initialState?: DetailState;
  showSubmissionNotice?: boolean;
  replacement?: boolean;
  pickup?: boolean;
  requestNo?: string;
}) {
  const isSap19 = module.slug === "sap-19";
  const isSap21 = module.slug === "sap-21";
  const isSap22 = module.slug === "sap-22";
  const { documentDelivery } = module;
  const isSap28 = module.slug === "sap-28";
  const isSap78 = module.slug === "sap-78";
  const isSap12 = module.slug === "sap-12";
  const mobileHistory = isSap12 || isSap19 || isSap21 || documentDelivery || isSap28 || isSap78;
  const inlineHistory = module.slug === "pharmacist-id-card" || mobileHistory;
  const historyHref = eServiceHref(module.slug, "history", { replacement, pickup });
  const [state, setState] = useState<DetailState>(initialState);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [submissionNotice, setSubmissionNotice] = useState(showSubmissionNotice);
  const selectedShippingAddress = documentDelivery ? getDeliveryAddress(module.slug) : undefined;
  const savedAddress = documentDelivery ? selectedShippingAddress ?? MOCK_SAVED_ADDRESSES[0] : undefined;
  const [editedAddress, setEditedAddress] = useState<{ name: string; phone: string; address: string }>();
  const [addressName, setAddressName] = useState(pickup ? COUNCIL_ADDRESS.title : savedAddress?.name ?? USER_ADDRESS.name);
  const [addressPhone, setAddressPhone] = useState(pickup ? COUNCIL_ADDRESS.phone : savedAddress?.phone ?? USER_ADDRESS.phone);
  const [addressLines, setAddressLines] = useState(pickup ? COUNCIL_ADDRESS.lines : savedAddress ? [savedAddress.line1, savedAddress.line2] : USER_ADDRESS.lines);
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
        {state === "approved" ? <CircleCheck size={40} color="var(--es-success)" strokeWidth={1.5} /> : <CircleX size={40} color="var(--es-error)" strokeWidth={1.5} />}
        <strong>{state === "approved" ? decision.approvedTitle : decision.deniedTitle}</strong>
      </div>
    ) :
    state === "rejected" || state === "refund" ? (
      <div className={`${styles.statusBanner} ThaiFont`} style={{ color: "var(--es-error)" }}>
        <XCircle size={18} />
        {state === "refund" ? "สถานะ - ไม่ผ่าน คืนเงิน" : "สถานะ - ไม่ผ่าน"}
      </div>
    ) : (
      <ProcessingStatusBanner
        label={isSap78 ? "อยู่ระหว่างดำเนินการ" : "กำลังดำเนินการ"}
        plain={isSap12 || isSap19 || documentDelivery || isSap28 || isSap78}
      />
    );

  return (
    <>
      <EServiceShell
        module={module}
        replacement={replacement}
        pickup={pickup}
        activeStep="detail"
        requestNo={requestNo}
        breadcrumbs={isSap12 ? undefined : [
          { label: "หน้าแรก", href: "/home" },
          { label: "งานบริการ", href: "/service" },
          { label: "ประวัติการยื่นคำขอ", href: historyHref },
          { label: `หมายเลขคำขอ ${requestNo}` },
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
        {submissionNotice && <div className={isSap12 || isSap19 || isSap21 || isSap22 || documentDelivery || isSap28 || isSap78 ? undefined : styles.sap12MobileOnly}>
          <ToastBanner mobileFlow message="ยื่นคำขอสำเร็จ" detail="รอดำเนินการภายใน 2-3 วัน" onDone={() => setSubmissionNotice(false)} />
        </div>}
        {statusBanner}

        {/* shortcut: ปุ่มสลับสถานะจำลองของ สภ.78 สำหรับตรวจ UI, ถอดออกเมื่อต่อ API ผลพิจารณาจริง */}
        {isSap78 && (
          <div className={`${styles.decisionDemo} ThaiFont`} role="group" aria-label="จำลองสถานะพิจารณา สภ.78">
            {([
              ["preparing", "อยู่ระหว่างดำเนินการ"],
              ["approved", "อนุญาต"],
              ["denied", "ไม่อนุญาต"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`${styles.decisionDemoBtn} ${state === value ? styles.decisionDemoBtnActive : ""}`}
                aria-pressed={state === value}
                onClick={() => setState(value)}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {decision && (
          <section className={`${styles.card} ${styles.decisionNote} ThaiFont`}>
            <span className={`${styles.decisionIcon} ${state === "denied" ? styles.decisionIconDenied : ""}`} aria-hidden>
              {state === "approved" ? <MessageSquare size={22} color="var(--es-success)" /> : <MessageSquareWarning size={22} color="var(--es-error)" />}
            </span>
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

        <RequestItemsCard
          requestNo={requestNo}
          iconVariant={module.requestIcon}
          formCode={documentDelivery ? module.formCode : undefined}
          tableClassName={isSap19 || isSap21 || documentDelivery || isSap28 || isSap78 ? summary.orderTable : undefined}
          qtyAlign={isSap19 || isSap21 || documentDelivery || isSap28 || isSap78 ? "right" : "center"}
          rows={displayedItems.map((item, index) => ({
            item,
            qty: isSap28 && index === 0 ? null : 1,
            cellClassName: isSap28 && index > 0 ? summary.orderItem : undefined,
          }))}
        />

        <ShippingAddressCard
          name={editedAddress?.name ?? addressName}
          phone={editedAddress?.phone ?? addressPhone}
          lines={editedAddress ? editedAddress.address.split("\n") : addressLines}
          onEdit={!inlineHistory && !pickup ? () => setEditing(true) : undefined}
        />

        <PaymentInfoCard
          total={displayedTotal}
          refundStatus={state === "refund" ? "กำลังคืนเงิน" : undefined}
          alternateMobileTitle={module.slug !== "pharmacist-id-card"}
        />
        {inlineHistory && (
          <HistoryBackLink
            href={historyHref}
            className={mobileHistory ? summary.historyLink : styles.idCardHistory}
          />
        )}
      </EServiceShell>

      {editing && (
        <AddressEditModal
          address={editedAddress ?? (selectedShippingAddress && {
            name: selectedShippingAddress.name,
            phone: selectedShippingAddress.phone,
            address: [selectedShippingAddress.line1, selectedShippingAddress.line2].join("\n"),
          })}
          onClose={() => {
            setEditing(false);
            setState("edit-cancel");
            setToast("แก้ไขที่อยู่จัดส่ง - ไม่ได้บันทึก");
          }}
          onSave={(address) => {
            setEditedAddress(address);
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
