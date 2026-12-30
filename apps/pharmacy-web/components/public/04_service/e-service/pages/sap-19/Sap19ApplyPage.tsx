"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import EServiceShell from "../../EServiceShell";
import EsCheckbox from "../../EsCheckbox";
import FileUploadField, { UploadGrid } from "../../FileUploadField";
import MemberProfileFields from "../../MemberProfileFields";
import { type EServiceModule } from "../../eServiceConfig";
import { draftMessage, useDraftForm } from "../../requestDraft";
import styles from "../Sap22ApplyPage.module.css";
import local from "./Sap19.module.css";

// สภ.19 คำขอหนังสือรับรองการขึ้นทะเบียนเป็นผู้ประกอบวิชาชีพเภสัชกรรม (Figma S1 629:41868)
type Application = { english: boolean; reason: string; files: Record<string, File> };
const emptyApplication: Application = { english: false, reason: "", files: {} };

export default function Sap19ApplyPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [application, setApplication, saveDraft] = useDraftForm(module.slug, emptyApplication);
  const [message, setMessage] = useState("");
  const { english, reason, files } = application;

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
    if (!reason.trim()) return setMessage("กรุณาระบุสาเหตุ");
    if (!files.idCard) return setMessage("กรุณาแนบสำเนาบัตรประจำตัวประชาชน");
    if (!files.houseReg) return setMessage("กรุณาแนบสำเนาทะเบียนบ้าน");
    if (!files.license) return setMessage("กรุณาแนบสำเนาใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม");
    saveDraft();
    router.push("/service/e-service/sap-19/payment");
  }

  return (
    <EServiceShell module={module} activeStep="apply" requestNo={module.requestNo}
      breadcrumbs={[{ label: "หน้าแรก", href: "/home" }, { label: "งานบริการ", href: "/service" }, { label: "สภ.19 คำขอหนังสือรับรองฯ" }]}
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
          <MemberProfileFields className={`${styles.profile} ${local.profile}`} />
        </section>

        <section className={`${styles.panel} ${local.formPanel}`}>
          <fieldset className={local.group}>
            <legend>ภาษา<span className={styles.required}>*</span></legend>
            <div className={local.check}>
              <EsCheckbox
                id="sap19-english"
                checked={english}
                aria-label="ฉบับภาษาอังกฤษ"
                onChange={() => setApplication((current) => ({ ...current, english: !current.english }))}
              />
              <label htmlFor="sap19-english" className={local.checkLabel}>ฉบับภาษาอังกฤษ</label>
            </div>
          </fieldset>
          <hr className={local.divider} />
          <div className={local.group}>
            <label htmlFor="sap19-reason" className={local.heading}>สาเหตุ<span className={styles.required}>*</span></label>
            <input id="sap19-reason" className={`${styles.field} ${local.reasonInput}`} placeholder="ระบุสาเหตุ" value={reason}
              onChange={(event) => setApplication((current) => ({ ...current, reason: event.target.value }))} />
          </div>
        </section>

        <section className={`${styles.panel} ${styles.evidence} ${local.formPanel}`}>
          <h2>แนบหลักฐาน</h2>
          <UploadGrid>
            {uploadField("idCard", "สำเนาบัตรประจำตัวประชาชน", true)}
            {uploadField("houseReg", "สำเนาทะเบียนบ้าน", true)}
            {uploadField("license", "สำเนาใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม", true)}
            {uploadField("other", "เอกสารอื่น ๆ (ถ้ามี)", false)}
          </UploadGrid>
        </section>
        {message && <p role="status" className={styles.notice}>{message}</p>}
      </div>
    </EServiceShell>
  );
}
