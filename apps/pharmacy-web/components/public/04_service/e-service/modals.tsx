"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Home,
  Pencil,
  X,
} from "lucide-react";
import DatePicker from "@/components/ui/DatePicker";
import {
  formatReceiptAddressLines,
  MOCK_PAID_AT,
  MOCK_SAVED_ADDRESSES,
  type JuristicReceiptInfo,
  type PharmacistReceiptInfo,
  type ReceiptAddressFields,
  type SavedAddress,
} from "./mockData";
import styles from "./EServiceShell.module.css";

import { AddressLocationFields } from "./AddressFields";

function AddressFields({
  form,
  onChange,
  receipt = false,
}: {
  form: ReceiptAddressFields;
  onChange: (key: keyof ReceiptAddressFields, value: string) => void;
  receipt?: boolean;
}) {
  return (
    <>
      <div className={styles.field}>
        <label className="ThaiFont">
          เลขที่ <span className={styles.requiredStar}>*</span>
        </label>
        <input
          className="ThaiFont"
          required
          placeholder={receipt ? "123/12" : "บ้านเลขที่"}
          value={form.houseNo}
          onChange={(e) => onChange("houseNo", e.target.value)}
        />
      </div>
      <div className={styles.field}>
        <label className="ThaiFont">หมู่บ้าน/อาคาร</label>
        <input
          className="ThaiFont"
          placeholder={receipt ? "หมู่บ้านแมวป่า" : "ชื่อหมู่บ้านหรืออาคาร"}
          value={form.village}
          onChange={(e) => onChange("village", e.target.value)}
        />
      </div>
      <div className={styles.field}>
        <label className="ThaiFont">หมู่ที่</label>
        <input
          className="ThaiFont"
          placeholder="หมู่ที่"
          value={form.moo}
          onChange={(e) => onChange("moo", e.target.value)}
        />
      </div>
      <div className={styles.field}>
        <label className="ThaiFont">ตรอก/ซอย</label>
        <input
          className="ThaiFont"
          placeholder={receipt ? "7" : "ชื่อตรอกหรือซอย"}
          value={form.soi}
          onChange={(e) => onChange("soi", e.target.value)}
        />
      </div>
      <div className={styles.field}>
        <label className="ThaiFont">
          ถนน <span className={styles.requiredStar}>*</span>
        </label>
        <input
          className="ThaiFont"
          required
          placeholder={receipt ? "มิตรภาพ" : "ชื่อถนน"}
          value={form.road}
          onChange={(e) => onChange("road", e.target.value)}
        />
      </div>
      <AddressLocationFields
        value={{ ...form, postalCode: form.zip }}
        receipt={receipt}
        onChange={(key, next) => onChange(key === "postalCode" ? "zip" : key, next)}
      />
    </>
  );
}

export function Overlay({
  children,
  onClose,
  maxWidth,
  onSubmit,
  dismissOnBackdrop = false,
}: {
  children: React.ReactNode;
  onClose?: () => void;
  maxWidth?: number;
  /** ปิดเมื่อคลิกนอกกล่อง ใช้กับกล่องที่ไม่มีข้อมูลให้เสีย เช่น ตัวกรอง */
  dismissOnBackdrop?: boolean;
  onSubmit?: React.SubmitEventHandler<HTMLFormElement>;
}) {
  useEffect(() => {
    if (!onClose) return;
    // ฟังที่ window เพื่อให้ปฏิทินที่เปิดอยู่รับ Esc ไปปิดตัวเองก่อน (DatePicker หยุดอีเวนต์ไว้)
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);
  const style = maxWidth ? { maxWidth } : undefined;
  const content = (
    <>
      {onClose && (
        <button
          type="button"
          className={styles.modalClose}
          aria-label="ปิด"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      )}
      {children}
    </>
  );
  return (
    <div className={styles.overlay} role="dialog" aria-modal="true"
      onClick={(event) => { if (dismissOnBackdrop && event.target === event.currentTarget) onClose?.(); }}>
      {onSubmit ? (
        <form className={styles.modalWide} style={style} onSubmit={onSubmit}>
          {content}
        </form>
      ) : (
        <div className={styles.modalWide} style={style}>
          {content}
        </div>
      )}
    </div>
  );
}

type ShippingAddressFields = { name: string; phone: string; address: string };

export function AddressEditModal({
  title = "แก้ไขที่อยู่จัดส่ง",
  address,
  onClose,
  onSave,
}: {
  title?: string;
  address?: ShippingAddressFields;
  onClose: () => void;
  onSave: (data: ShippingAddressFields) => void;
}) {
  return (
    <Overlay onClose={onClose} onSubmit={(e) => {
      e.preventDefault();
      const fields = new FormData(e.currentTarget);
      onSave({
        name: String(fields.get("recipientName") ?? ""),
        phone: String(fields.get("phone") ?? ""),
        address: String(fields.get("address") ?? ""),
      });
    }}>
      <h2 className={`${styles.modalTitle} ThaiFont`} style={{ textAlign: "left", marginTop: 0 }}>
        {title}
      </h2>
      <div className={styles.fieldGrid}>
        <div className={styles.field}>
          <label className="ThaiFont">ชื่อผู้รับ</label>
          <input className="ThaiFont" name="recipientName" defaultValue={address?.name} placeholder="คุณสมชาย รักชาติ" />
        </div>
        <div className={styles.field}>
          <label className="ThaiFont">เบอร์โทรศัพท์</label>
          <input className="ThaiFont" name="phone" defaultValue={address?.phone} placeholder="081-2154-161" />
        </div>
        <div className={`${styles.field} ${styles.fieldWide}`}>
          <label className="ThaiFont">ที่อยู่</label>
          <textarea
            className="ThaiFont"
            name="address"
            rows={3}
            defaultValue={address?.address}
            placeholder="เลขที่ 123/12 หมู่บ้านแมวป่า ตรอก/ซอย 7 ถนนมิตรภาพ ตำบลปากช่อง อำเภอปากช่อง จังหวัดนครราชสีมา 30130"
          />
        </div>
      </div>
      <div className={styles.footerActions} style={{ marginTop: "1.25rem", justifyContent: "flex-end" }}>
        <button type="button" className={`${styles.btnOutline} ThaiFont`} onClick={onClose}>
          ยกเลิก
        </button>
        <button type="submit" className={`${styles.btnPrimary} ThaiFont`}>
          บันทึก
        </button>
      </div>
    </Overlay>
  );
}

export type HistoryFilters = { from: string; to: string; payment: string; process: string };
export const NO_HISTORY_FILTERS: HistoryFilters = { from: "", to: "", payment: "", process: "" };

export function FilterModal({
  initial,
  paymentOptions,
  processOptions,
  onClose,
  onApply,
}: {
  initial: HistoryFilters;
  paymentOptions: { value: string; label: string }[];
  processOptions: { value: string; label: string }[];
  onClose: () => void;
  onApply: (filters: HistoryFilters) => void;
}) {
  const [filters, setFilters] = useState(initial);
  const set = (key: keyof HistoryFilters) => (value: string) => setFilters((current) => ({ ...current, [key]: value }));

  return (
    <Overlay onClose={onClose} dismissOnBackdrop>
      <h2 className={`${styles.modalTitle} ThaiFont`} style={{ textAlign: "left", marginTop: 0 }}>
        กรองข้อมูล
      </h2>
      <div className={`${styles.fieldGrid} ${styles.filterFields}`}>
        <div className={styles.field}>
          <label className="ThaiFont" htmlFor="history-from">ยื่นคำขอตั้งแต่วันที่</label>
          <DatePicker id="history-from" label="ยื่นคำขอตั้งแต่วันที่" value={filters.from} max={filters.to || undefined} onChange={set("from")} />
        </div>
        <div className={styles.field}>
          <label className="ThaiFont" htmlFor="history-to">ถึงวันที่</label>
          <DatePicker id="history-to" label="ถึงวันที่" value={filters.to} min={filters.from || undefined} onChange={set("to")} />
        </div>
        {([
          ["payment", "สถานะชำระเงิน", paymentOptions],
          ["process", "สถานะดำเนินการ", processOptions],
        ] as const).map(([key, label, options]) => (
          <div key={key} className={styles.field}>
            <label className="ThaiFont" htmlFor={`history-${key}`}>{label}</label>
            <select id={`history-${key}`} className="ThaiFont" value={filters[key]} onChange={(event) => set(key)(event.target.value)}>
              <option value="">ทั้งหมด</option>
              {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
        ))}
      </div>
      <div className={styles.footerActions} style={{ display: "flex", gap: "0.75rem", marginTop: "1.25rem", justifyContent: "flex-end" }}>
        <button type="button" className={`${styles.btnOutline} ThaiFont`} onClick={() => onApply(NO_HISTORY_FILTERS)}>
          ล้างค่า
        </button>
        <button type="button" className={`${styles.btnPrimary} ThaiFont`} onClick={() => onApply(filters)}>
          ใช้ตัวกรอง
        </button>
      </div>
    </Overlay>
  );
}

export function ReceiptEditModal({
  mode = "pharmacist",
  pharmacist,
  juristic,
  onClose,
  onSavePharmacist,
  onSaveJuristic,
}: {
  mode?: "pharmacist" | "juristic";
  pharmacist: PharmacistReceiptInfo;
  juristic: JuristicReceiptInfo;
  onClose: () => void;
  onSavePharmacist: (data: PharmacistReceiptInfo) => void;
  onSaveJuristic: (data: JuristicReceiptInfo) => void;
}) {
  const [pharmacistForm, setPharmacistForm] =
    useState<PharmacistReceiptInfo>(pharmacist);
  const [juristicForm, setJuristicForm] = useState<JuristicReceiptInfo>(juristic);

  const setPharmacist = (key: keyof PharmacistReceiptInfo, value: string) =>
    setPharmacistForm((prev) => ({ ...prev, [key]: value }));
  const setJuristic = (key: keyof JuristicReceiptInfo, value: string) =>
    setJuristicForm((prev) => ({ ...prev, [key]: value }));

  return (
    <Overlay onClose={onClose} onSubmit={(e) => {
      e.preventDefault();
      if (mode === "pharmacist") onSavePharmacist(pharmacistForm);
      else onSaveJuristic(juristicForm);
    }}>
      <h2
        className={`${styles.modalTitle} ThaiFont`}
        style={{ textAlign: "left", marginTop: 0 }}
      >
        {mode === "pharmacist"
          ? "แก้ไขข้อมูลบุคคลธรรมดา"
          : "แก้ไขข้อมูลนิติบุคคล"}
      </h2>

      {mode === "pharmacist" ? (
        <>
          <div className={styles.fieldGrid3}>
            <div className={styles.field}>
              <label className="ThaiFont">ชื่อ</label>
              <input
                className="ThaiFont"
                placeholder="สมชาย"
                value={pharmacistForm.firstName}
                onChange={(e) => setPharmacist("firstName", e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label className="ThaiFont">นามสกุล</label>
              <input
                className="ThaiFont"
                placeholder="รักชาติ"
                value={pharmacistForm.lastName}
                onChange={(e) => setPharmacist("lastName", e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label className="ThaiFont">เบอร์โทรศัพท์</label>
              <input
                className="ThaiFont"
                placeholder="081-2154-161"
                value={pharmacistForm.phone}
                onChange={(e) => setPharmacist("phone", e.target.value)}
              />
            </div>
          </div>
          <div className={styles.field} style={{ marginTop: "0.85rem" }}>
            <label className="ThaiFont">หมายเลขประจำตัวผู้เสียภาษี</label>
            <input
              className="ThaiFont"
              placeholder="12231243142"
              value={pharmacistForm.taxId}
              onChange={(e) => setPharmacist("taxId", e.target.value)}
            />
          </div>
        </>
      ) : (
        <>
          <div className={styles.fieldGrid}>
            <div className={styles.field}>
              <label className="ThaiFont">ชื่อบริษัท / นิติบุคคล</label>
              <input
                className="ThaiFont"
                placeholder="บริษัท ตัวอย่าง จำกัด"
                value={juristicForm.companyName}
                onChange={(e) => setJuristic("companyName", e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label className="ThaiFont">หมายเลขประจำตัวผู้เสียภาษี</label>
              <input
                className="ThaiFont"
                placeholder="12231243142"
                value={juristicForm.taxId}
                onChange={(e) => setJuristic("taxId", e.target.value)}
              />
            </div>
          </div>
          <div className={styles.fieldGrid3} style={{ marginTop: "0.85rem" }}>
            <div className={styles.field}>
              <label className="ThaiFont">ชื่อผู้ติดต่อ</label>
              <input
                className="ThaiFont"
                placeholder="สมชาย"
                value={juristicForm.contactFirstName}
                onChange={(e) => setJuristic("contactFirstName", e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label className="ThaiFont">นามสกุลผู้ติดต่อ</label>
              <input
                className="ThaiFont"
                placeholder="รักชาติ"
                value={juristicForm.contactLastName}
                onChange={(e) => setJuristic("contactLastName", e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label className="ThaiFont">เบอร์โทรศัพท์</label>
              <input
                className="ThaiFont"
                placeholder="044-2141-124"
                value={juristicForm.phone}
                onChange={(e) => setJuristic("phone", e.target.value)}
              />
            </div>
          </div>
        </>
      )}

      <div className={styles.modalDivider} />
      <h3 className={`${styles.modalSectionTitle} ThaiFont`}>ที่อยู่ผู้ประกอบการ</h3>
      <div className={styles.fieldGrid3}>
        <AddressFields
          form={mode === "pharmacist" ? pharmacistForm : juristicForm}
          onChange={mode === "pharmacist" ? setPharmacist : setJuristic}
          receipt
        />
      </div>

      <div className={styles.modalStickyFooter}>
        <button
          type="button"
          className={`${styles.btnGhost} ThaiFont`}
          onClick={onClose}
        >
          ยกเลิก
        </button>
        <button
          type="submit"
          className={`${styles.btnPrimary} ThaiFont`}
        >
          บันทึก
        </button>
      </div>
    </Overlay>
  );
}

export function ReceiptPreviewModal({ onClose }: { onClose: () => void }) {
  return (
    <Overlay onClose={onClose}>
      <h2 className={`${styles.modalTitle} ThaiFont`} style={{ textAlign: "left", marginTop: 0 }}>
        ใบเสร็จรับเงิน
      </h2>
      <div className={`${styles.infoBox} ThaiFont`}>
        <strong>สภาเภสัชกรรม</strong>
        <div>เลขที่ใบเสร็จ RE-2569-00021</div>
        <div>ผู้ชำระเงิน: นาย สมชาย รักชาติ</div>
        <div>รายการ: ค่าธรรมเนียมคำขอ E-Service</div>
        <div>ยอดชำระ: 570.00 บาท</div>
        <div>ช่องทาง: QR PromptPay</div>
        <div>วันเวลา: {MOCK_PAID_AT}</div>
      </div>
      <div className={styles.footerActions} style={{ marginTop: "1.25rem", justifyContent: "flex-end" }}>
        <button type="button" className={`${styles.btnGhost} ThaiFont`} onClick={onClose}>
          ปิด
        </button>
        <button type="button" className={`${styles.btnPrimary} ThaiFont`}>
          พิมพ์ใบเสร็จ
        </button>
      </div>
    </Overlay>
  );
}

export function ToastBanner({
  message,
  tone = "success",
  onDone,
  mobileFlow = false,
  detail,
}: {
  message: string;
  /** บรรทัดที่สองใต้หัวข้อ (Figma Light Toast: "ยื่นคำขอสำเร็จ" / "รอดำเนินการภายใน 2-3 วัน") */
  detail?: string;
  tone?: "success" | "warning" | "danger";
  onDone?: () => void;
  mobileFlow?: boolean;
}) {
  useEffect(() => {
    if (!onDone) return;
    const t = setTimeout(onDone, 2500);
    return () => clearTimeout(t);
  }, [onDone]);

  const cls =
    tone === "danger"
      ? styles.badgeDanger
      : tone === "warning"
        ? styles.badgeWarning
        : styles.badgeSuccess;

  return (
    <div className={`${styles.toastFixed} ${mobileFlow ? styles.flowToast : ""} ThaiFont ${cls}`}>
      {detail ? (
        <span role="status" className={styles.toastDetail}>
          <CheckCircle2 size={20} aria-hidden="true" />
          <span><strong>{message}</strong><small>{detail}</small></span>
        </span>
      ) : (
        <span role="status"><CheckCircle2 size={16} aria-hidden="true" /> {message}</span>
      )}
      {mobileFlow && onDone && <button type="button" onClick={onDone} aria-label="ปิดข้อความ"><X size={16} /></button>}
    </div>
  );
}

/** Figma: ที่อยู่ที่บันทึกไว้ */
export function SavedAddressesModal({
  addresses = MOCK_SAVED_ADDRESSES,
  selectedId,
  onClose,
  onSave,
  onEdit,
}: {
  addresses?: SavedAddress[];
  selectedId: string;
  onClose: () => void;
  onSave: (address: SavedAddress) => void;
  onEdit: (address: SavedAddress) => void;
}) {
  const [picked, setPicked] = useState(selectedId);

  return (
    <Overlay onClose={onClose}>
      <h2
        className={`${styles.modalTitle} ThaiFont`}
        style={{ textAlign: "left", marginTop: 0 }}
      >
        ที่อยู่ที่บันทึกไว้
      </h2>
      <div className={styles.savedList}>
        {addresses.map((addr) => {
          const active = picked === addr.id;
          return (
            <button
              key={addr.id}
              type="button"
              className={`${styles.savedCard} ${active ? styles.savedCardActive : ""}`}
              onClick={() => setPicked(addr.id)}
            >
              <div className={styles.savedCardIcon}>
                {addr.type === "work" ? (
                  <Building2 size={20} color="var(--es-olive)" />
                ) : (
                  <Home size={20} color="var(--es-olive)" />
                )}
              </div>
              <div className={styles.savedCardBody}>
                <div className={styles.savedCardTop}>
                  <div className={`${styles.savedCardName} ThaiFont`}>
                    <strong>{addr.name}</strong>
                    <span className={styles.savedCardSep} />
                    <span className={styles.muted}>{addr.phone}</span>
                  </div>
                  <span
                    className={`${styles.linkBtn} ThaiFont`}
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(addr);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.stopPropagation();
                        onEdit(addr);
                      }
                    }}
                  >
                    <Pencil size={14} /> แก้ไข
                  </span>
                </div>
                <p className={`${styles.savedCardAddr} ThaiFont`}>
                  {addr.line1} {addr.line2}
                </p>
                <div className={styles.savedTags}>
                  {addr.tags.includes("default") && (
                    <span className={`${styles.tagDefault} ThaiFont`}>ค่าตั้งต้น</span>
                  )}
                  {addr.tags.includes("home") && (
                    <span className={`${styles.tagHome} ThaiFont`}>บ้าน</span>
                  )}
                  {addr.tags.includes("work") && (
                    <span className={`${styles.tagWork} ThaiFont`}>ที่ทำงาน</span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <div className={styles.modalStickyFooter}>
        <button
          type="button"
          className={`${styles.btnGhost} ThaiFont`}
          onClick={onClose}
        >
          ยกเลิก
        </button>
        <button
          type="button"
          className={`${styles.btnPrimary} ThaiFont`}
          onClick={() => {
            const addr = addresses.find((a) => a.id === picked);
            if (addr) onSave(addr);
          }}
        >
          บันทึก
        </button>
      </div>
    </Overlay>
  );
}

/** Figma: แก้ไขที่อยู่ที่ติดต่อได้ */
export function ContactAddressEditModal({
  address,
  onClose,
  onSave,
}: {
  address: SavedAddress;
  onClose: () => void;
  onSave: (address: SavedAddress) => void;
}) {
  const [type, setType] = useState<"home" | "work">(address.type);
  const [isDefault, setIsDefault] = useState(address.isDefault);
  const [form, setForm] = useState({
    firstName: address.firstName,
    lastName: address.lastName,
    phone: address.phone,
    houseNo: address.houseNo,
    village: address.village,
    moo: address.moo,
    soi: address.soi,
    road: address.road,
    subdistrict: address.subdistrict,
    district: address.district,
    province: address.province,
    zip: address.zip,
  });

  const set = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <Overlay onClose={onClose} onSubmit={(e) => {
      e.preventDefault();
      const tags: SavedAddress["tags"] = isDefault ? ["default", type] : [type];
      onSave({
        ...address,
        ...form,
        ...formatReceiptAddressLines(form),
        name: `คุณ${form.firstName} ${form.lastName}`,
        type,
        isDefault,
        tags,
      });
    }}>
      <h2
        className={`${styles.modalTitle} ThaiFont`}
        style={{ textAlign: "left", marginTop: 0 }}
      >
        แก้ไขที่อยู่ที่ติดต่อได้
      </h2>

      <div className={styles.choiceRow}>
        <button
          type="button"
          className={`${styles.choice} ${type === "home" ? styles.choiceActive : ""} ThaiFont`}
          onClick={() => setType("home")}
        >
          <Home size={16} /> บ้าน
        </button>
        <button
          type="button"
          className={`${styles.choice} ${type === "work" ? styles.choiceActive : ""} ThaiFont`}
          onClick={() => setType("work")}
        >
          <Building2 size={16} /> ที่ทำงาน
        </button>
      </div>

      <div className={styles.fieldGrid3}>
        <div className={styles.field}>
          <label className="ThaiFont">ชื่อ</label>
          <input
            className="ThaiFont"
            value={form.firstName}
            onChange={(e) => set("firstName", e.target.value)}
            placeholder="กรุณาระบุชื่อ"
          />
        </div>
        <div className={styles.field}>
          <label className="ThaiFont">นามสกุล</label>
          <input
            className="ThaiFont"
            value={form.lastName}
            onChange={(e) => set("lastName", e.target.value)}
            placeholder="กรุณาระบุนามสกุล"
          />
        </div>
        <div className={styles.field}>
          <label className="ThaiFont">เบอร์โทรศัพท์</label>
          <input
            className="ThaiFont"
            placeholder="เบอร์โทรศัพท์"
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
        </div>
        <AddressFields form={form} onChange={set} />
      </div>

      <label className={`${styles.toggleRow} ThaiFont`}>
        <button
          type="button"
          className={`${styles.toggle} ${isDefault ? styles.toggleOn : ""}`}
          aria-pressed={isDefault}
          onClick={() => setIsDefault((v) => !v)}
        >
          <span className={styles.toggleKnob} />
        </button>
        ตั้งเป็นที่อยู่เริ่มต้น
      </label>

      <div className={styles.modalStickyFooter}>
        <button
          type="button"
          className={`${styles.btnGhost} ThaiFont`}
          onClick={onClose}
        >
          ยกเลิก
        </button>
        <button
          type="submit"
          className={`${styles.btnPrimary} ThaiFont`}
        >
          บันทึก
        </button>
      </div>
    </Overlay>
  );
}
