"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import EsCheckbox from "../../EsCheckbox";
import MemberProfileFields from "../../MemberProfileFields";
import EServiceShell from "../../EServiceShell";
import FileUploadField, { UploadGrid } from "../../FileUploadField";
import { type EServiceModule } from "../../eServiceConfig";
import { draftMessage, useDraftForm } from "../../requestDraft";
import styles from "../Sap22ApplyPage.module.css";
import local from "./Sap78.module.css";

// สภ.78 คำขอหยุดประกอบวิชาชีพชั่วคราว (Figma S1 583:45055, mobile 583:46435)
// โน้ต 393:25020: ไม่ระบุระยะเวลาหยุด หยุดจนกว่าจะยื่น สภ.79 กลับมาใช้ใหม่
const reasons = [
  ["age", "มีอายุตั้งแต่ 70 ปี ขึ้นไป", false],
  ["abroad", "ย้ายภูมิลำเนาไปอยู่ต่างประเทศ หรือมีถิ่นที่อยู่อยู่ในต่างประเทศ", false],
  ["study", "ไปศึกษาต่อ ฝึกอบรม ดูงาน ที่มีระยะเวลาเกินกว่า 1 ปี", false],
  ["health", "มีสภาพร่างกายหรือจิตใจที่ไม่สามารถประกอบวิชาชีพได้ตามปกติ", false],
  ["notPractice", "ไม่ประสงค์จะประกอบวิชาชีพเภสัชกรรม เพราะ", true],
  ["other", "อื่น ๆ", true],
] as const;

type ReasonId = typeof reasons[number][0];
type Application = { checked: Partial<Record<ReasonId, boolean>>; notes: Partial<Record<ReasonId, string>>; files: Record<string, File> };
const emptyApplication: Application = { checked: {}, notes: {}, files: {} };

export default function Sap78ApplyPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [application, setApplication, saveDraft] = useDraftForm(module.slug, emptyApplication);
  const [message, setMessage] = useState("");
  const { checked, notes, files } = application;

  function uploadFile(id: string, file?: File) {
    if (!file) return;
    if (!/\.pdf$/i.test(file.name) || file.size > 10 * 1024 * 1024 || file.size === 0) {
      setMessage("กรุณาเลือกไฟล์ PDF ขนาดไม่เกิน 10 MB");
      return;
    }
    setApplication((current) => ({ ...current, files: { ...current.files, [id]: file } }));
    setMessage("");
  }

  function removeFile(id: string) {
    setApplication((current) => {
      const next = { ...current.files };
      delete next[id];
      return { ...current, files: next };
    });
  }

  function uploadField(id: string, label: string, required: boolean) {
    return <FileUploadField
      label={label}
      required={required}
      fileName={files[id]?.name}
      onFile={(file) => uploadFile(id, file)}
      onRemove={() => removeFile(id)}
    />;
  }

  function goNext() {
    const selected = reasons.filter(([id]) => checked[id]);
    if (!selected.length) return setMessage("กรุณาเลือกสาเหตุอย่างน้อย 1 ข้อ");
    if (selected.some(([id, , needsNote]) => needsNote && !notes[id]?.trim())) return setMessage("กรุณาระบุสาเหตุให้ครบถ้วน");
    if (!files.identity) return setMessage("กรุณาแนบสำเนาบัตรประจำตัวประชาชน");
    if (!files.license) return setMessage("กรุณาแนบสำเนาใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม");
    saveDraft();
    router.push("/service/e-service/sap-78/payment");
  }

  return (
    <EServiceShell module={module} activeStep="apply" requestNo={module.requestNo}
      breadcrumbs={[{ label: "หน้าแรก", href: "/home" }, { label: "งานบริการ", href: "/service" }, { label: module.title }]}
      footerMeta={{ title: module.title }}
      footerActions={[
        { label: "บันทึกแบบร่าง", variant: "outline", onClick: () => {
          setMessage(draftMessage(saveDraft(), files));
        } },
        { label: "ต่อไป", variant: "primary", onClick: goNext },
      ]}>
      <div className={styles.form}>
        <section className={styles.panel}>
          <h2>ข้อมูลส่วนตัว</h2>
          <MemberProfileFields className={styles.profile} />
        </section>

        <section className={`${styles.panel} ${local.reasonPanel}`}>
          <h2 id="sap78-reason">สาเหตุ<span className={`${styles.required} ${local.mobileOnly}`}>*</span></h2>
          <fieldset className={local.reasons} aria-labelledby="sap78-reason">
            {reasons.map(([id, label, needsNote]) => <div key={id}>
              <div className={local.check}>
                <EsCheckbox id={`sap78-${id}`} checked={!!checked[id]} aria-label={label}
                  onChange={() => setApplication((current) => ({ ...current, checked: { ...current.checked, [id]: !current.checked[id] } }))} />
                <label htmlFor={`sap78-${id}`}>{label}</label>
              </div>
              {needsNote && <input className={`${styles.field} ${local.note}`} placeholder="ระบุสาเหตุ" aria-label={`ระบุสาเหตุ ${label}`}
                disabled={!checked[id]} value={notes[id] ?? ""}
                onChange={(event) => setApplication((current) => ({ ...current, notes: { ...current.notes, [id]: event.target.value } }))} />}
            </div>)}
          </fieldset>
        </section>

        <section className={`${styles.panel} ${local.evidencePanel}`}>
          <h2>แนบหลักฐาน</h2>
          <UploadGrid>
            {uploadField("identity", "สำเนาบัตรประจำตัวประชาชน", true)}
            {uploadField("license", "สำเนาใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม", true)}
            {uploadField("evidence", "สำเนาหลักฐานประกอบเหตุผลการขอหยุดชั่วคราว (ถ้ามี)", false)}
          </UploadGrid>
        </section>
        {message && <p role="status" className={styles.notice}>{message}</p>}
      </div>
    </EServiceShell>
  );
}
