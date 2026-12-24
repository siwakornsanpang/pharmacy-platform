"use client";

import { Fragment, startTransition, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  MapPin,
  Pencil,
} from "lucide-react";
import { eServiceHref, type EServiceModule } from "../eServiceConfig";
import PromptPayCard, { PromptPayFlowModals, usePromptPayFlow } from "../PromptPayCard";
import { PaymentMethodCard, ReceiptCard } from "../PaymentCards";
import { RequestItemLabel, RequestNumberHeading } from "../RequestSummaryCards";
import EServiceShell from "../EServiceShell";
import {
  COUNCIL_ADDRESS,
  EMPTY_JURISTIC_RECEIPT,
  EMPTY_PHARMACIST_RECEIPT,
  MOCK_RENEWAL_RECEIPT,
  MOCK_SAVED_ADDRESSES,
  type SavedAddress,
  paymentLines,
} from "../mockData";
import {
  buildSap33PaymentLines,
  loadSap33Selection,
  type PaymentLine,
} from "../selectionStorage";
import { getCourseFlow } from "../courseFlows";
import { loadTransferPlan, storeTransferPlan } from "./sap-29/sap29Data";
import {
  ContactAddressEditModal,
  ReceiptEditModal,
  ReceiptPreviewModal,
  SavedAddressesModal,
  ToastBanner,
} from "../modals";
import styles from "../EServiceShell.module.css";
import summary from "./RequestSummary.module.css";
import sap29Styles from "./sap-29/Sap29.module.css";
import { saveDeliveryAddress } from "../deliveryAddress";

type ShipMode = "council" | "mine";



/**
 * Figma S2-1 → QR → loading → success → S3 detail
 */
export default function PaymentPage({ module, replacement = false, pickup = false }: {
  module: EServiceModule;
  replacement?: boolean;
  pickup?: boolean;
}) {
  const router = useRouter();
  const isIdCard = module.slug === "pharmacist-id-card";
  const isSap12 = module.slug === "sap-12";
  const isSap19 = module.slug === "sap-19";
  const isSap21 = module.slug === "sap-21";
  const isSap22 = module.slug === "sap-22";
  const { documentDelivery } = module;
  const isSap78 = module.slug === "sap-78";
  const isSap28 = module.slug === "sap-28";
  const isSap29 = module.slug === "sap-29";
  const courseFlow = getCourseFlow(module.slug);
  const mobileReceipt = isSap12 || isSap22 || !!courseFlow;
  const [shipMode, setShipMode] = useState<ShipMode>(isSap22 && !pickup ? "mine" : "council");
  const [receiptMode, setReceiptMode] = useState<"pharmacist" | "juristic">(
    "pharmacist"
  );
  const [showSavedAddresses, setShowSavedAddresses] = useState(false);
  const [editingContact, setEditingContact] = useState<SavedAddress | null>(null);
  const [editingReceipt, setEditingReceipt] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<SavedAddress[]>(MOCK_SAVED_ADDRESSES);
  const [selectedAddressId, setSelectedAddressId] = useState(
    MOCK_SAVED_ADDRESSES.find((a) => a.isDefault)?.id ?? MOCK_SAVED_ADDRESSES[0].id
  );
  const [pharmacistReceipt, setPharmacistReceipt] = useState(
    module.slug === "sap-17-1" ? MOCK_RENEWAL_RECEIPT : EMPTY_PHARMACIST_RECEIPT
  );
  const [juristicReceipt, setJuristicReceipt] = useState(EMPTY_JURISTIC_RECEIPT);
  const [sap33Lines, setSap33Lines] = useState<PaymentLine[] | null>(null);
  const shipToCouncil = (isSap19 || isSap21 || isSap22 || documentDelivery || isSap28 || isSap78) && shipMode === "council";

  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) ?? addresses[0];


  useEffect(() => {
    if (!getCourseFlow(module.slug)) return;
    const selection = loadSap33Selection(module.slug);
    startTransition(() => setSap33Lines(selection?.courses?.length
      ? buildSap33PaymentLines(selection.courses, { includeShipping: true, slug: module.slug, title: module.title })
      : null));
  }, [module.slug, module.title]);

  const { phase: payPhase, seconds: qrSeconds, start: startPayment } = usePromptPayFlow({
    onSuccess: () => {
      if (documentDelivery) saveDeliveryAddress(module.slug, shipToCouncil ? undefined : selectedAddress);
      if (isSap29) {
        const plan = loadTransferPlan();
        if (plan && Object.keys(plan).length > 0) storeTransferPlan(plan, true);
      }
      router.push(eServiceHref(module.slug, isSap29 ? "result" : "detail", {
        replacement,
        pickup: shipToCouncil,
        submitted: mobileReceipt || isSap19 || isSap21 || documentDelivery || isSap29 || isSap78,
      }));
    },
  });

  const lines: PaymentLine[] = useMemo(() => {
    if (courseFlow) {
      const base =
        sap33Lines ??
        buildSap33PaymentLines([], { includeShipping: isSap28 || shipMode === "mine", slug: module.slug, title: module.title });
      if (isSap28) return base;
      if (shipMode === "council") {
        return base.filter((row) => row.kind !== "shipping");
      }
      if (!base.some((r) => r.kind === "shipping")) {
        return [
          ...base,
          { item: "ค่าจัดส่ง", qty: 1, price: 50, kind: "shipping" },
        ];
      }
      return base;
    }
    const base = paymentLines(module.slug, replacement).map((row) => ({
      ...row,
      kind:
        row.item === "ค่าธรรมเนียม"
          ? ("fee" as const)
          : row.item === "ค่าจัดส่ง"
            ? ("shipping" as const)
            : ("header" as const),
    }));
    // สภ.78 / สภ.21 / สภ.19: Figma S2 คงค่าจัดส่ง 50 บาทแม้เลือกรับเองที่สภา (สภ.78 ไม่งั้นยอดเป็น 0 บาท)
    // และหน้าดำเนินการ/จัดส่งคิดยอดรวมค่าจัดส่งเสมอ ยอดจึงตรงกันทุกหน้า
    if (shipMode === "council" && !isSap12 && !isSap78 && !isSap21 && !isSap19 && !documentDelivery && !isIdCard && !isSap29) {
      return base.filter((row) => row.kind !== "shipping");
    }
    return base;
  }, [module.slug, module.title, courseFlow, sap33Lines, shipMode, isIdCard, isSap12, isSap19, isSap21, documentDelivery, isSap28, isSap29, isSap78, replacement]);

  const total = lines.reduce((sum, row) => sum + row.price, 0);
  const courseCount = lines.filter((l) => l.kind === "course").length;

  return (
    <>
      <EServiceShell
        module={module}
        replacement={replacement}
        pickup={shipToCouncil}
        activeStep="payment"
        requestNo={module.requestNo}
        breadcrumbs={[
          { label: "หน้าแรก", href: "/home" },
          { label: "งานบริการ", href: "/service" },
          { label: isSap12 || isIdCard || isSap29 ? module.title : isSap19 ? "สภ.19 คำขอหนังสือรับรองฯ" : documentDelivery ? module.shortTitle : courseFlow ? courseFlow.crumb : module.formCode },
        ]}
        footerMeta={{ title: module.title }}
        footerActions={[
          {
            label: "บันทึกแบบร่าง",
            variant: isSap12 || isIdCard || isSap19 || isSap21 || documentDelivery || isSap28 || isSap29 || isSap78 ? "outline" : "ghost",
            onClick: () => setToast("บันทึกแบบร่างสำเร็จ"),
            disabled: payPhase === "checking" || payPhase === "success",
          },
          {
            label: "ชำระเงิน",
            onClick: startPayment,
            variant: "primary",
            disabled: payPhase !== "form" || (isSap28 && courseCount === 0),
          },
        ]}
      >
        {payPhase !== "form" ? (
          <PromptPayCard seconds={qrSeconds} />
        ) : (
          <>
            <section className={`${styles.card}${isSap29 ? ` ${sap29Styles.paymentDelivery}` : ""}`}>
              <div className={styles.cardHead}>
                <h2 className={`${styles.cardTitle} ThaiFont`}>
                  <MapPin size={18} color="var(--es-olive)" /> ที่อยู่จัดส่ง
                </h2>
              </div>
              <div className={styles.choiceRow}>
                <button
                  type="button"
                  className={`${styles.choice} ${shipMode === "council" ? styles.choiceActive : ""} ThaiFont`}
                  aria-pressed={shipMode === "council"}
                  onClick={() => setShipMode("council")}
                >
                  <Building2 size={16} /> รับเองที่สภา
                </button>
                <button
                  type="button"
                  className={`${styles.choice} ${shipMode === "mine" ? styles.choiceActive : ""} ThaiFont`}
                  aria-pressed={shipMode === "mine"}
                  onClick={() => setShipMode("mine")}
                >
                  <MapPin size={16} /> ที่อยู่ของฉัน
                </button>
              </div>
              <div className={`${styles.infoBox} ${isSap29 ? sap29Styles.paymentAddress : ""} ThaiFont`}>
                {shipMode === "council" ? (
                  <>
                    {/* Figma: ชื่อ | เส้นคั่น | เบอร์โทร (ตัวปกติ) แบบเดียวกับที่อยู่ของฉัน */}
                    <div className={styles.shipInfoName}>
                      <strong>{COUNCIL_ADDRESS.title}</strong>
                      <span className={styles.savedCardSep} />
                      <span>{COUNCIL_ADDRESS.phone}</span>
                    </div>
                    <div className={`${styles.councilAddress}${isSap29 ? ` ${sap29Styles.paymentCouncil}` : ""}`}>
                      {COUNCIL_ADDRESS.lines.map((line) => <span key={line}>{line} </span>)}
                    </div>
                  </>
                ) : (
                  <>
                    <div className={styles.shipInfoHead}>
                      <div className={styles.shipInfoName}>
                        <strong>{selectedAddress.name}</strong>
                        <span className={styles.savedCardSep} />
                        <span className={styles.muted}>{selectedAddress.phone}</span>
                      </div>
                      <button
                        type="button"
                        className={`${styles.linkBtn} ThaiFont`}
                        onClick={() => setShowSavedAddresses(true)}
                      >
                        <Pencil size={14} /> เปลี่ยนที่อยู่
                      </button>
                    </div>
                    <div>{selectedAddress.line1}</div>
                    <div>{selectedAddress.line2}</div>
                  </>
                )}
              </div>
              <p className={styles.idCardWarning}>ที่อยู่จัดส่งไม่สามารถเปลี่ยนแปลงภายหลังได้</p>
            </section>

            <section className={`${styles.card}${isSap29 ? ` ${sap29Styles.paymentOrder}` : ""}`}>
              <RequestNumberHeading requestNo={module.requestNo} iconVariant={module.requestIcon} />
              {courseFlow && courseCount === 0 && (
                <p className={`${styles.muted} ThaiFont`} style={{ marginTop: "0.75rem" }}>
                  ยังไม่มีหลักสูตรที่เลือก — กรุณากลับไปหน้ายื่นคำขอเพื่อเลือกหลักสูตร
                </p>
              )}
              <div className={styles.tableWrap} style={{ marginTop: "0.75rem" }}>
                <table className={`${styles.table} ${isSap28 ? summary.orderTable : ""} ${isSap29 ? sap29Styles.paymentOrderTable : ""}`}>
                  <thead>
                    <tr className="ThaiFont">
                      <th>รายการ</th>
                      <th style={{ width: 120, textAlign: "right" }}>จำนวน</th>
                      <th style={{ width: 130, textAlign: "right" }}>ราคา</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((row, i) => {
                      const isFeeBlock =
                        row.kind === "fee" || row.kind === "shipping";
                      const prev = lines[i - 1];
                      const showSep =
                        isFeeBlock &&
                        prev &&
                        prev.kind !== "fee" &&
                        prev.kind !== "shipping";
                      return (
                        <Fragment key={`${row.kind ?? "row"}-${row.item}-${i}`}>
                          {showSep && (
                            <tr aria-hidden>
                              <td colSpan={3} className={styles.paySepCell} />
                            </tr>
                          )}
                          <tr
                            className={`ThaiFont ${row.kind === "header" ? styles.payHeaderRow : ""}`}
                          >
                            <td
                              className={
                                row.kind === "course" ? (isSap28 ? summary.orderItem : styles.tableCourse) : undefined
                              }
                            >
                              {isSap29 && row.kind === "header" ? <>
                                <span className={sap29Styles.desktopPaymentTitle}>{row.item}</span>
                                <span className={sap29Styles.mobilePaymentTitle}>{module.formCode}<br />{row.item.slice(module.formCode.length).trim()}</span>
                              </> : <RequestItemLabel item={row.item} formCode={documentDelivery ? module.formCode : undefined} />}
                            </td>
                            <td style={{ textAlign: "right" }}>{isSap28 && row.kind === "header" ? null : row.qty}</td>
                            <td style={{ textAlign: "right" }}>
                              {!(isSap28 && row.kind === "header") && row.price.toLocaleString("th-TH", {
                                minimumFractionDigits: 2,
                              })}
                            </td>
                          </tr>
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className={`${styles.payTotalBar} ${isSap29 ? sap29Styles.paymentTotal : ""} ThaiFont`}>
                <strong>ยอดชำระรวม</strong>
                <strong>
                  {total.toLocaleString("th-TH", {
                    minimumFractionDigits: 2,
                  })}
                </strong>
              </div>
            </section>

            <PaymentMethodCard />
            <ReceiptCard mode={receiptMode} onModeChange={setReceiptMode} pharmacist={pharmacistReceipt}
              juristic={juristicReceipt} onEdit={() => setEditingReceipt(true)} mobileAddressTitle={isSap29} />
          </>
        )}
      </EServiceShell>

      <PromptPayFlowModals phase={payPhase} />

      {showSavedAddresses && !editingContact && (
        <SavedAddressesModal
          addresses={addresses}
          selectedId={selectedAddressId}
          onClose={() => setShowSavedAddresses(false)}
          onSave={(addr) => {
            setSelectedAddressId(addr.id);
            setShowSavedAddresses(false);
            setToast("บันทึกที่อยู่จัดส่งสำเร็จ");
          }}
          onEdit={(addr) => setEditingContact(addr)}
        />
      )}

      {editingContact && (
        <ContactAddressEditModal
          address={editingContact}
          onClose={() => {
            setEditingContact(null);
            setShowSavedAddresses(true);
          }}
          onSave={(updated) => {
            setAddresses((prev) =>
              prev.map((a) => {
                if (a.id === updated.id) return updated;
                if (updated.isDefault) {
                  return {
                    ...a,
                    isDefault: false,
                    tags: a.tags.filter((t) => t !== "default"),
                  };
                }
                return a;
              })
            );
            setSelectedAddressId(updated.id);
            setEditingContact(null);
            setShowSavedAddresses(true);
            setToast("บันทึกการแก้ไขที่อยู่สำเร็จ");
          }}
        />
      )}

      {editingReceipt && (
        <ReceiptEditModal
          mode={receiptMode}
          pharmacist={pharmacistReceipt}
          juristic={juristicReceipt}
          onClose={() => setEditingReceipt(false)}
          onSavePharmacist={(data) => {
            setPharmacistReceipt(data);
            setEditingReceipt(false);
            setToast("บันทึกการแก้ไขข้อมูลใบเสร็จสำเร็จ");
          }}
          onSaveJuristic={(data) => {
            setJuristicReceipt(data);
            setEditingReceipt(false);
            setToast("บันทึกการแก้ไขข้อมูลใบเสร็จสำเร็จ");
          }}
        />
      )}

      {showReceipt && (
        <ReceiptPreviewModal onClose={() => setShowReceipt(false)} />
      )}
      {toast && <ToastBanner message={toast} onDone={() => setToast(null)} />}
    </>
  );
}
