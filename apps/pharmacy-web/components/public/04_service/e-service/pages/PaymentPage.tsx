"use client";

import { Fragment, startTransition, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  Hourglass,
  MapPin,
  Pencil,
  Receipt,
} from "lucide-react";
import { eServiceHref, type EServiceModule } from "../eServiceConfig";
import PromptPayCard from "../PromptPayCard";
import { PaymentMethodCard, ReceiptCard } from "../PaymentCards";
import EServiceShell from "../EServiceShell";
import {
  COUNCIL_ADDRESS,
  MOCK_JURISTIC_RECEIPT,
  MOCK_PHARMACIST_RECEIPT,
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
import {
  ContactAddressEditModal,
  ReceiptEditModal,
  ReceiptPreviewModal,
  SavedAddressesModal,
  ToastBanner,
} from "../modals";
import styles from "../EServiceShell.module.css";
import summary from "./RequestSummary.module.css";

type ShipMode = "council" | "mine";
type PayPhase = "form" | "qr" | "checking" | "success";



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
  const isSap21 = module.slug === "sap-21";
  const isSap22 = module.slug === "sap-22";
  const isSap78 = module.slug === "sap-78";
  const isSap28 = module.slug === "sap-28";
  const courseFlow = getCourseFlow(module.slug);
  const mobileReceipt = isSap12 || isSap22 || !!courseFlow;
  const [shipMode, setShipMode] = useState<ShipMode>(isSap22 && !pickup ? "mine" : "council");
  const [receiptMode, setReceiptMode] = useState<"pharmacist" | "juristic">(
    "pharmacist"
  );
  const [payPhase, setPayPhase] = useState<PayPhase>("form");
  const [qrSeconds, setQrSeconds] = useState(14 * 60 + 59);
  const [showSavedAddresses, setShowSavedAddresses] = useState(false);
  const [editingContact, setEditingContact] = useState<SavedAddress | null>(null);
  const [editingReceipt, setEditingReceipt] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<SavedAddress[]>(MOCK_SAVED_ADDRESSES);
  const [selectedAddressId, setSelectedAddressId] = useState(
    MOCK_SAVED_ADDRESSES.find((a) => a.isDefault)?.id ?? MOCK_SAVED_ADDRESSES[0].id
  );
  const [pharmacistReceipt, setPharmacistReceipt] = useState(MOCK_PHARMACIST_RECEIPT);
  const [juristicReceipt, setJuristicReceipt] = useState(MOCK_JURISTIC_RECEIPT);
  const [sap33Lines, setSap33Lines] = useState<PaymentLine[] | null>(null);
  const shipToCouncil = (isSap21 || isSap22 || isSap28 || isSap78) && shipMode === "council";

  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) ?? addresses[0];


  useEffect(() => {
    if (!getCourseFlow(module.slug)) return;
    const selection = loadSap33Selection(module.slug);
    startTransition(() => setSap33Lines(selection?.courses?.length
      ? buildSap33PaymentLines(selection.courses, { includeShipping: true, slug: module.slug, title: module.title })
      : null));
  }, [module.slug, module.title]);

  /** QR แสดง 5 วิ แล้วเข้า loading */
  useEffect(() => {
    if (payPhase !== "qr") return;
    const tick = window.setInterval(() => {
      setQrSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    const toCheck = window.setTimeout(() => setPayPhase("checking"), 5000);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(toCheck);
    };
  }, [payPhase]);

  /** loading → success */
  useEffect(() => {
    if (payPhase !== "checking") return;
    const t = window.setTimeout(() => setPayPhase("success"), 1800);
    return () => window.clearTimeout(t);
  }, [payPhase]);

  /** success → จัดเตรียมเอกสาร */
  useEffect(() => {
    if (payPhase !== "success") return;
    const t = window.setTimeout(() => {
      router.push(eServiceHref(module.slug, "detail", {
        replacement,
        pickup: shipToCouncil,
        submitted: mobileReceipt || isSap21 || isSap78,
      }));
    }, 1600);
    return () => window.clearTimeout(t);
  }, [payPhase, module.slug, replacement, mobileReceipt, isSap21, isSap78, shipToCouncil, router]);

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
    // สภ.78 / สภ.21: Figma S2 คงค่าจัดส่ง 50 บาทแม้เลือกรับเองที่สภา (สภ.78 ไม่งั้นยอดเป็น 0 บาท)
    // และหน้าดำเนินการ/จัดส่งคิดยอดรวมค่าจัดส่งเสมอ ยอดจึงตรงกันทุกหน้า
    if (shipMode === "council" && module.slug !== "sap-12" && module.slug !== "sap-78" && module.slug !== "sap-21" && !isIdCard) {
      return base.filter((row) => row.kind !== "shipping");
    }
    return base;
  }, [module.slug, module.title, courseFlow, sap33Lines, shipMode, isIdCard, isSap28, replacement]);

  const total = lines.reduce((sum, row) => sum + row.price, 0);
  const courseCount = lines.filter((l) => l.kind === "course").length;

  const startPayment = () => {
    if (payPhase !== "form") return;
    setQrSeconds(14 * 60 + 59);
    setPayPhase("qr");
  };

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
          { label: isSap12 || isIdCard ? module.title : courseFlow ? courseFlow.crumb : module.formCode },
        ]}
        footerMeta={{ title: module.title }}
        footerActions={[
          {
            label: "บันทึกแบบร่าง",
            variant: isSap12 || isIdCard || isSap21 || isSap28 || isSap78 ? "outline" : "ghost",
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
            <section className={styles.card}>
              <div className={styles.cardHead}>
                <h2 className={`${styles.cardTitle} ThaiFont`}>
                  <MapPin size={18} color="#686804" /> ที่อยู่จัดส่ง
                </h2>
              </div>
              <div className={styles.choiceRow}>
                <button
                  type="button"
                  className={`${styles.choice} ${shipMode === "council" ? styles.choiceActive : ""} ThaiFont`}
                  onClick={() => setShipMode("council")}
                >
                  <Building2 size={16} /> รับเองที่สภา
                </button>
                <button
                  type="button"
                  className={`${styles.choice} ${shipMode === "mine" ? styles.choiceActive : ""} ThaiFont`}
                  onClick={() => setShipMode("mine")}
                >
                  <MapPin size={16} /> ที่อยู่ของฉัน
                </button>
              </div>
              <div className={`${styles.infoBox} ThaiFont`}>
                {shipMode === "council" ? (
                  <>
                    {/* Figma: ชื่อ | เส้นคั่น | เบอร์โทร (ตัวปกติ) แบบเดียวกับที่อยู่ของฉัน */}
                    <div className={styles.shipInfoName}>
                      <strong>{COUNCIL_ADDRESS.title}</strong>
                      <span className={styles.savedCardSep} />
                      <span>{COUNCIL_ADDRESS.phone}</span>
                    </div>
                    <div className={styles.councilAddress}>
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
              {(isIdCard || isSap21 || isSap78 || mobileReceipt) && <p className={`${styles.idCardWarning} ${mobileReceipt && !isSap28 ? styles.sap12MobileOnly : ""}`}>ที่อยู่จัดส่งไม่สามารถเปลี่ยนแปลงภายหลังได้</p>}
            </section>

            <section className={styles.card}>
              <h2 className={`${styles.cardTitle} ThaiFont`}>
                <Receipt size={18} color="#686804" /> หมายเลขคำขอ {module.requestNo}
              </h2>
              {courseFlow && courseCount === 0 && (
                <p className={`${styles.muted} ThaiFont`} style={{ marginTop: "0.75rem" }}>
                  ยังไม่มีหลักสูตรที่เลือก — กรุณากลับไปหน้ายื่นคำขอเพื่อเลือกหลักสูตร
                </p>
              )}
              <div className={styles.tableWrap} style={{ marginTop: "0.75rem" }}>
                <table className={`${styles.table} ${isSap28 ? summary.orderTable : ""}`}>
                  <thead>
                    <tr className="ThaiFont">
                      <th>รายการ</th>
                      <th style={{ width: 88, textAlign: "center" }}>จำนวน</th>
                      <th style={{ width: 110, textAlign: "right" }}>ราคา</th>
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
                              {row.item}
                            </td>
                            <td style={{ textAlign: "center" }}>{isSap28 && row.kind === "header" ? null : row.qty}</td>
                            <td style={{ textAlign: "right" }}>
                              {!(isSap28 && row.kind === "header") && row.price.toLocaleString("th-TH", {
                                minimumFractionDigits: 2,
                              })}
                            </td>
                          </tr>
                        </Fragment>
                      );
                    })}
                    <tr className={`${styles.payTotalRow} ThaiFont`}>
                      <td colSpan={2}>
                        <strong>ยอดชำระรวม</strong>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <strong>
                          {total.toLocaleString("th-TH", {
                            minimumFractionDigits: 2,
                          })}
                        </strong>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <PaymentMethodCard />
            <ReceiptCard mode={receiptMode} onModeChange={setReceiptMode} pharmacist={pharmacistReceipt}
              juristic={juristicReceipt} onEdit={() => setEditingReceipt(true)} />
          </>
        )}
      </EServiceShell>

      {payPhase === "checking" && (
        <div className={styles.overlay} role="dialog" aria-modal="true">
          <div className={styles.modal}>
            <Hourglass size={48} color="#c47a12" />
            <h2 className={`${styles.modalTitle} ThaiFont`}>กำลังตรวจสอบการชำระเงิน</h2>
            <p className={`${styles.modalDesc} ThaiFont`}>กรุณารอสักครู่</p>
          </div>
        </div>
      )}

      {payPhase === "success" && (
        <div className={styles.overlay} role="dialog" aria-modal="true">
          <div className={styles.modal}>
            <CheckCircle2 size={52} color="#3d6b1f" />
            <h2 className={`${styles.modalTitle} ThaiFont`}>ชำระเงินเรียบร้อย</h2>
            <p className={`${styles.modalDesc} ThaiFont`}>
              ระบบจะนำท่านเข้าสู่หน้าสถานะโดยอัตโนมัติ
            </p>
          </div>
        </div>
      )}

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
