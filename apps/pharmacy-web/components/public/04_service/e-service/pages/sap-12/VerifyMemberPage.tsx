"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import EServiceShell from "../../EServiceShell";
import type { EServiceModule } from "../../eServiceConfig";
import useMobileEService from "../../useMobileEService";
import styles from "./Sap12.module.css";

type Draft = { fields: Record<string, string>; working: boolean; addressSource: string };
const draftKey = "eservice:sap-12:member-draft";
const initialDraft: Draft = { fields: {}, working: true, addressSource: "other" };
const addressFields = [
  ["number", "เลขที่", "กรุณาระบุเลขที่"],
  ["building", "หมู่บ้าน/อาคาร", "กรุณาระบุหมู่บ้าน/อาคาร"],
  ["village", "หมู่ที่", "กรุณาระบุหมู่ที่"],
  ["lane", "ตรอก/ซอย", "กรุณาระบุตรอก/ซอย"],
  ["road", "ถนน", "กรุณาระบุถนน"],
  ["subdistrict", "ตำบล/แขวง", "กรุณาระบุตำบล/แขวง"],
  ["district", "อำเภอ/เขต", "กรุณาระบุอำเภอ/เขต"],
  ["province", "จังหวัด", "กรุณาระบุจังหวัด"],
  ["postal", "รหัสไปรษณีย์", "กรุณาระบุรหัสไปรษณีย์"],
] as const;

function loadDraft(): Draft {
  if (typeof window === "undefined") return initialDraft;
  try {
    const value = sessionStorage.getItem(draftKey);
    return value ? JSON.parse(value) as Draft : initialDraft;
  } catch {
    return initialDraft;
  }
}

export default function VerifyMemberPage({ module }: { module: EServiceModule }) {
  const [draft, setDraft] = useState(initialDraft);
  const [message, setMessage] = useState("");
  const mobile = useMobileEService();
  const selectionHint = mobile ? undefined : "กรุณาเลือก";
  const router = useRouter();
  const { userName } = useAuth();
  const memberName = /^(ภก\.|ภญ\.)\s+(\S+)\s+(.+)$/.exec(userName);
  const memberFields: Record<string, string | undefined> = {
    prefix: memberName?.[1], firstName: memberName?.[2], lastName: memberName?.[3],
  };
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDraft(loadDraft()));
    return () => cancelAnimationFrame(frame);
  }, []);

  function setField(name: string, value: string) {
    setDraft((current) => ({ ...current, fields: { ...current.fields, [name]: value } }));
  }

  function saveDraft() {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(draft));
      setMessage("บันทึกแบบร่างแล้ว");
    } catch {
      setMessage("ไม่สามารถบันทึกแบบร่างได้");
    }
  }

  function next(event: FormEvent) {
    event.preventDefault();
    saveDraft();
    router.push("/service/e-service/sap-12/evidence");
  }

  function field(name: string, label: string, options: { required?: boolean; type?: string; wide?: boolean; source?: string; placeholder?: string; suggestions?: string[]; pattern?: string; hint?: string } = {}) {
    return (
      <label key={name} className={options.wide ? styles.wide : undefined}>
        <span>{label}{options.required && <span className={styles.asterisk}>*</span>}</span>
        <input
          type={options.type ?? "text"}
          value={memberFields[name] ?? draft.fields[options.source ?? name] ?? ""}
          list={options.suggestions ? `sap12-${name}` : undefined}
          placeholder={options.type === "date" ? undefined : options.placeholder ?? label}
          onChange={(event) => setField(name, event.target.value)}
          required={options.required}
          pattern={options.pattern}
          title={options.hint}
          readOnly={Boolean(options.source || memberFields[name])}
          inputMode={name.endsWith(".postal") ? "numeric" : undefined}
        />
        {options.suggestions && <datalist id={`sap12-${name}`}>{options.suggestions.map((item) => <option key={item} value={item} />)}</datalist>}
      </label>
    );
  }

  function address(prefix: string, required: boolean, source?: string) {
    return addressFields.map(([name, label, hint]) => {
      const useFallback = mobile && (prefix === "registered" || name === "district");
      const desktopContactSubdistrict = !mobile && prefix === "contact" && name === "subdistrict";
      const placeholder = desktopContactSubdistrict ? "กรุณาระตำบล/แขวง" : hint;
      return field(`${prefix}.${name}`, label, {
        placeholder: useFallback ? undefined : placeholder,
        required: required && !source && !["building", "village", "lane"].includes(name),
        source: source ? `${source}.${name}` : undefined,
      });
    });
  }

  return (
    <EServiceShell
      module={module}
      activeStep="apply"
      requestNo={module.requestNo}
      footerMeta={{ title: module.title }}
      footerActions={[
        { label: "บันทึกแบบร่าง", variant: "outline", onClick: saveDraft },
        { label: "ต่อไป", variant: "primary", onClick: () => form.current?.requestSubmit() },
      ]}
    >
      <form className={styles.form} onSubmit={next} ref={form}>
        <section className={styles.panel}>
          <h2>ข้อมูลสมาชิก</h2>
          <div className={styles.three}>
            <label><span>คำนำหน้าภาษาไทย</span><select disabled={Boolean(memberFields.prefix)} value={memberFields.prefix ?? draft.fields.prefix ?? ""} onChange={(e) => setField("prefix", e.target.value)} required>
              <option value="">เลือกคำนำหน้า</option><option>ภก.</option><option>ภญ.</option><option>นาย</option><option>นาง</option><option>นางสาว</option>
            </select></label>
            {field("firstName", "ชื่อภาษาไทย", { required: true })}
            {field("lastName", "นามสกุลภาษาไทย", { required: true })}
            <fieldset>
              <legend>คำนำหน้าภาษาอังกฤษ<span className={styles.asterisk}>*</span></legend>
              <div className={styles.choices}>{["Mr.", "Miss", "Mrs."].map((name) => (
                <label key={name}><input type="radio" name="prefixEn" required checked={draft.fields.prefixEn === name} onChange={() => setField("prefixEn", name)} />{name}</label>
              ))}</div>
            </fieldset>
            {field("firstNameEn", "ชื่อภาษาอังกฤษ", { required: true, placeholder: mobile ? undefined : "กรุณาระบุชื่อภาษาอังกฤษ" })}
            {field("lastNameEn", "นามสกุลภาษาอังกฤษ", { required: true, placeholder: mobile ? undefined : "กรุณาระบุนามสกุลภาษาอังกฤษ" })}
            {field("nationalId", "เลขประจำตัวประชาชน", { required: !draft.fields.passport, pattern: "[0-9]{13}", hint: "ตัวเลข 13 หลัก" })}
            {field("passport", "เลขพาสปอร์ต", { required: !draft.fields.nationalId, placeholder: "กรอกเลขพาสปอร์ต" })}
            {field("birthDate", "วัน/เดือน/ปีเกิด (พ.ศ.)", { type: "date", required: true })}
            {field("nationality", "สัญชาติ", { placeholder: selectionHint, suggestions: ["ไทย"] })}
            {field("ethnicity", "เชื้อชาติ", { placeholder: selectionHint, suggestions: ["ไทย"] })}
            {field("religion", "ศาสนา", { placeholder: selectionHint, suggestions: ["พุทธ", "คริสต์", "อิสลาม", "ฮินดู", "ซิกข์", "ไม่นับถือศาสนา"] })}
            {field("university", "สำเร็จการศึกษาจากสถาบันศึกษา", { placeholder: "ชื่อสถาบันการศึกษา", wide: true, required: true })}
            {field("graduationDate", "วัน/เดือน/ปีจบ (พ.ศ.)", { type: "date", required: true })}
          </div>
        </section>
        <section className={styles.panel}>
          <h2>ที่อยู่ตามบัตรประชาชน</h2>
          <div className={styles.three}>{address("registered", draft.addressSource === "registered")}</div>
        </section>
        <section className={styles.panel}>
          <div className={styles.heading}>
            <h2>สถานที่ปฏิบัติงานปัจจุบัน</h2>
            <fieldset aria-label="สถานะการทำงาน" className={styles.choices}>
              <label><input type="radio" name="working" checked={draft.working} onChange={() => setDraft({ ...draft, working: true })} />ปฏิบัติงาน</label>
              <label><input type="radio" name="working" checked={!draft.working} onChange={() => setDraft({ ...draft, working: false, addressSource: draft.addressSource === "work" ? "other" : draft.addressSource })} />ไม่ได้ปฏิบัติงาน</label>
            </fieldset>
          </div>
          {draft.working ? <div className={styles.three}>
            {field("workplace", "ชื่อหน่วยงาน", { wide: true, placeholder: "กรุณาระบุชื่อหน่วยงาน" })}
            {field("workPhone", "เบอร์โทรศัพท์", { type: "tel", placeholder: "กรุณาระบุเบอร์โทรศัพท์สถานที่ปฏิบัติงาน" })}
            {address("work", true)}
          </div> : <p className={styles.emptyWork}>สามารถเพิ่มรายละเอียดสถานที่ทำงานภายหลังได้</p>}
        </section>
        <section className={styles.panel}>
          <div className={styles.heading}>
            <h2>ที่อยู่ปัจจุบัน / ที่อยู่ที่ติดต่อได้</h2>
            <fieldset aria-label="เลือกที่อยู่ติดต่อ" className={styles.choices}>
              {[["other", "อื่น ๆ"], ["registered", "ใช้ที่อยู่บัตรประชาชน"], ["work", "ใช้ที่อยู่ที่ปฏิบัติงานปัจจุบัน"]].map(([key, text]) => (
                <label key={key}><input type="radio" name="addressSource" disabled={key === "work" && !draft.working} checked={draft.addressSource === key} onChange={() => setDraft({ ...draft, addressSource: key })} />{text}</label>
              ))}
            </fieldset>
          </div>
          <div className={styles.three}>{address("contact", true, draft.addressSource === "other" ? undefined : draft.addressSource)}</div>
        </section>
        <label className={styles.consent}>
          <input type="checkbox" required checked={draft.fields.consent === "yes"} onChange={(event) => setField("consent", event.target.checked ? "yes" : "")} />
          <span>ขอสมัครเป็นสมาชิกสภาเภสัช<span className={styles.asterisk}>*</span>
            <small>ข้าพเจ้าขอรับรองว่าข้าพเจ้ามีคุณสมบัติครบถ้วนตามมาตรา 12 แห่งพระราชบัญญัติวิชาชีพเภสัชกรรม พ.ศ. 2537 และได้แนบหลักฐานตามข้อบังคับสภาเภสัชกรรม ว่าด้วยการสมัครสมาชิกสภาเภสัชกรรม</small>
          </span>
        </label>
        {message && <p role="status">{message}</p>}
      </form>
    </EServiceShell>
  );
}
