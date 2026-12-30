"use client";

import { PaymentInfoCard } from "../PaymentCards";
import {
  HistoryBackLink,
  RequestItemsCard,
  ShippingAddressCard,
} from "../RequestSummaryCards";
import { startTransition, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Copy, Truck } from "lucide-react";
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
import { useDeliveryChoice } from "../paymentForm";

/** Figma S4: จัดส่งสำเร็จ + EMS */
export default function DeliveryPage({
  module,
  state: stateParam = "success",
  replacement = false,
  pickup: pickupParam = false,
  requestNo = module.requestNo,
}: {
  module: EServiceModule;
  state?: "pickup" | "shipping" | "success";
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
  const delivery = useDeliveryChoice(module.slug);
  const choice = requestNo === module.requestNo ? delivery : undefined;
  const pickup = pickupParam || Boolean(choice?.pickup);
  const state = choice?.pickup && !pickupParam && stateParam === "shipping" ? "pickup" : stateParam;
  const historyHref = eServiceHref(module.slug, "history", { replacement, pickup: pickupParam });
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
      return courses * flow.feePerItem + 20 + (pickup && !isSap28 ? 0 : 50);
    }
    return paymentLines(module.slug).reduce((sum, row) => sum + row.price, 0);
  }, [isSap28, module.slug, orderItems.length, pickup]);

  const shipToCouncil = state === "pickup" || pickup;
  const sap22Lines = isSap22 ? getEServicePaymentLines(module.slug, [], replacement, shipToCouncil) : [];
  const displayedItems = isSap22 ? sap22Lines.filter((row) => row.kind === "header").map((row) => row.item) : orderItems;
  const displayedTotal = isSap22 ? sap22Lines.reduce((sum, row) => sum + row.price, 0) : payTotal;
  const savedAddress = choice?.address
    ?? MOCK_SAVED_ADDRESSES.find((address) => address.isDefault)
    ?? MOCK_SAVED_ADDRESSES[0];
  const addressName = shipToCouncil ? COUNCIL_ADDRESS.title : savedAddress.name;
  const addressPhone = shipToCouncil ? COUNCIL_ADDRESS.phone : savedAddress.phone;
  const addressLines = shipToCouncil ? COUNCIL_ADDRESS.lines : [savedAddress.line1, savedAddress.line2];

  const statusLabel =
    state === "pickup"
      ? "พร้อมรับที่สภา"
      : state === "shipping"
        ? isSap19 || isSap21 || documentDelivery || isSap28 || isSap78 ? "อยู่ระหว่างจัดส่งเอกสาร" : "อยู่ระหว่างจัดส่ง"
        : "จัดส่งสำเร็จ";

  return (
    <>
      <EServiceShell
        module={module}
        replacement={replacement}
        pickup={pickupParam}
        activeStep="delivery"
        requestNo={requestNo}
        breadcrumbs={isSap12 ? undefined : [
          { label: "หน้าแรก", href: "/home" },
          { label: "งานบริการ", href: "/service" },
          {
            label: "ประวัติการยื่นคำขอ",
            href: historyHref,
          },
          { label: `หมายเลขคำขอ ${requestNo}` },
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
          <div className={`${styles.deliveryStatusTitle} ${isSap19 || documentDelivery || isSap28 || isSap78 ? summary.deliveryTitle : ""}`}>
            {(module.slug !== "pharmacist-id-card") && state === "shipping"
              ? <Truck size={22} color="var(--es-text-secondary)" /> : <CheckCircle2 size={22} color="var(--es-success)" />}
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
          name={addressName}
          phone={addressPhone}
          lines={addressLines}
        />

        <PaymentInfoCard
          total={displayedTotal}
          alternateMobileTitle={module.slug !== "pharmacist-id-card"}
        />
        {inlineHistory && (
          <HistoryBackLink
            href={historyHref}
            className={mobileHistory ? summary.historyLink : styles.idCardHistory}
          />
        )}
      </EServiceShell>

      {toast && <ToastBanner message={toast} onDone={() => setToast(null)} />}
    </>
  );
}
