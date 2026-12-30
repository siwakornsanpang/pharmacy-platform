"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import EServiceShell from "../../EServiceShell";
import FileUploadField, { UploadGrid } from "../../FileUploadField";
import MemberProfileFields from "../../MemberProfileFields";
import { eServiceHref, type EServiceModule } from "../../eServiceConfig";
import { draftMessage, useDraftForm } from "../../requestDraft";
import shared from "../Sap22ApplyPage.module.css";
import styles from "./Sap23ApplyPage.module.css";

type Curriculum = "5" | "6";

const addressFields = [
  { id: "houseNo", label: "House No.", placeholder: "123/12", required: true },
  { id: "village", label: "Village / Building", placeholder: "Maewpa Village", required: false },
  { id: "moo", label: "Moo", placeholder: "Moo", required: false },
  { id: "alley", label: "Alley / Lane", placeholder: "7", required: false },
  { id: "road", label: "Road", placeholder: "Mittraphap Rd.", required: false },
  { id: "subdistrict", label: "Sub-district", placeholder: "Ladprao", required: false },
  { id: "district", label: "City / District", placeholder: "Ladprao", required: true },
  { id: "province", label: "State / Province", required: true },
  { id: "postalCode", label: "Postal Code", placeholder: "10230", required: true },
] as const;

const initialAddress = {
  houseNo: "",
  village: "",
  moo: "",
  alley: "",
  road: "",
  subdistrict: "",
  district: "",
  province: "",
  postalCode: "",
};

const evidence = [
  { id: "identity", label: "สำเนาบัตรประจำตัวประชาชน", required: true },
  { id: "registration", label: "สำเนาทะเบียนบ้าน", required: true },
  { id: "license", label: "สำเนาใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม", required: true },
  { id: "other", label: "เอกสารอื่น ๆ (ถ้ามี)", required: false },
] as const;

type Draft = {
  curriculum: Curriculum | "";
  reason: string;
  address: typeof initialAddress;
  files: Partial<Record<(typeof evidence)[number]["id"], File>>;
};

const formId = "sap23-application";
const emptyDraft: Draft = { curriculum: "", reason: "", address: initialAddress, files: {} };

export default function Sap23ApplyPage({ module, provinces }: {
  module: EServiceModule;
  provinces: string[];
}) {
  const router = useRouter();
  const [draft, setDraft, saveDraft] = useDraftForm(module.slug, emptyDraft);
  const [message, setMessage] = useState<{ error?: boolean; text: string }>();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.curriculum) {
      setMessage({ error: true, text: "กรุณาเลือกหลักสูตร" });
      return;
    }
    if (!draft.reason.trim() || addressFields.some((field) => field.required && !draft.address[field.id].trim())) {
      setMessage({ error: true, text: "กรุณากรอกสาเหตุและที่อยู่ตามทะเบียนบ้านให้ครบถ้วน" });
      return;
    }
    const missingFile = evidence.find(({ id, required }) => required && !draft.files[id]);
    if (missingFile) {
      setMessage({ error: true, text: `กรุณาแนบ${missingFile.label}` });
      return;
    }
    saveDraft();
    router.push(eServiceHref(module.slug, "payment"));
  }

  return (
    <EServiceShell module={module} activeStep="apply" requestNo={module.requestNo}
      footerMeta={{ title: module.title }}
      footerActions={[
        { label: "บันทึกแบบร่าง", variant: "outline", onClick: () => {
          const saved = saveDraft();
          setMessage({ error: !saved, text: draftMessage(saved, draft.files) });
        } },
        { label: "ต่อไป", variant: "primary", submitForm: formId },
      ]}
    >
      <form id={formId} className={shared.form} onSubmit={submit}>
        <section className={shared.panel}>
          <h2>ข้อมูลส่วนตัว</h2>
          <MemberProfileFields className={shared.profile} />
        </section>

        <section className={`${shared.panel} ${styles.details}`}>
          <fieldset className={styles.curriculum}>
            <legend>ปริญญาเภสัชศาสตรบัณฑิต หลักสูตร</legend>
            <div className={styles.options}>
              {(["5", "6"] as const).map((years) => (
                <label className={styles.option} key={years}>
                  <input type="radio" name="curriculum" value={years} checked={draft.curriculum === years} required
                    onChange={() => setDraft((current) => ({ ...current, curriculum: years }))} />
                  {years} ปี
                </label>
              ))}
            </div>
          </fieldset>
          <hr className={styles.divider} />
          <label className={styles.group}>
            <span className={styles.heading}>สาเหตุ<span className={shared.required}>*</span></span>
            <input name="reason" className={`${shared.field} ${styles.input}`} required value={draft.reason} placeholder="ระบุสาเหตุ"
              onChange={(event) => {
                const reason = event.target.value;
                setDraft((current) => ({ ...current, reason }));
              }} />
          </label>
          <hr className={styles.divider} />
          <div className={styles.group}>
            <h2>ที่อยู่ตามทะเบียนบ้าน ภาษาอังกฤษ</h2>
            <div className={styles.addressGrid}>
              {addressFields.map((field) => {
                const { required } = field;
                const isProvince = field.id === "province";
                const attributes = {
                  name: field.id,
                  className: `${shared.field} ${styles.input}`,
                  required,
                  value: draft.address[field.id],
                  onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
                    const value = event.target.value;
                    setDraft((current) => ({ ...current, address: { ...current.address, [field.id]: value } }));
                  },
                };
                return (
                  <label key={field.id} className={styles.addressField} data-strong={required || ["alley", "road", "subdistrict"].includes(field.id) || undefined}>
                    <span>{field.label}{required && <span className={shared.required}>*</span>}</span>
                    {isProvince
                      ? <select {...attributes}><option value="" disabled>เลือกจังหวัด</option>{provinces.map((province) => <option key={province}>{province}</option>)}</select>
                      : <input {...attributes} placeholder={field.placeholder} inputMode={field.id === "postalCode" ? "numeric" : undefined}
                        autoComplete={field.id === "postalCode" ? "postal-code" : undefined}
                        pattern={field.id === "postalCode" ? "[0-9]{5}" : undefined} />}
                  </label>
                );
              })}
            </div>
          </div>
        </section>

        <section className={`${shared.panel} ${shared.evidence}`}>
          <h2>แนบหลักฐาน</h2>
          <UploadGrid>
            {evidence.map(({ id, label, required }) => (
              <FileUploadField key={id} label={label} required={required} fileName={draft.files[id]?.name}
                onFile={(file) => {
                  if (!file) return;
                  if (!/\.pdf$/i.test(file.name) || !file.size || file.size > 10 * 1024 * 1024) {
                    setMessage({ error: true, text: "กรุณาเลือกไฟล์ PDF ขนาดไม่เกิน 10 MB" });
                    return;
                  }
                  setDraft((current) => ({ ...current, files: { ...current.files, [id]: file } }));
                  setMessage(undefined);
                }}
                onRemove={() => setDraft((current) => ({ ...current, files: { ...current.files, [id]: undefined } }))} />
            ))}
          </UploadGrid>
        </section>
        {message && <p role={message.error ? "alert" : "status"} className={shared.notice}>{message.text}</p>}
      </form>
    </EServiceShell>
  );
}
