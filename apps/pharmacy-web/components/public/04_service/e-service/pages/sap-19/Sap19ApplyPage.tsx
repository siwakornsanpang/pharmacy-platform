"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import EServiceShell from "../../EServiceShell";
import FileUploadField, { UploadGrid } from "../../FileUploadField";
import { type EServiceModule } from "../../eServiceConfig";
import styles from "../Sap22ApplyPage.module.css";
import local from "./Sap19.module.css";

// สภ.19 คำขอหนังสือรับรองการขึ้นทะเบียนเป็นผู้ประกอบวิชาชีพเภสัชกรรม (Figma S1 629:41868)
const profile = [
  ["ชื่อภาษาไทย", "ภก. สมชาย รักชาติ"],
  ["ชื่อภาษาอังกฤษ", "Mr.Somchai Rakchat"],
  ["เลขประจำตัวสภ.", "ภ.1234"],
  ["เลขบัตรประจำตัวประชาชน", "1 5021 31549 878"],
] as const;

type Application = { english: boolean; reason: string; files: Record<string, File> };
let draft: Application = { english: false, reason: "", files: {} };

export default function Sap19ApplyPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [application, setApplication] = useState(draft);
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
    if (!files.license) return setMessage("กรุณาแนบสำเนาใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม");
    draft = application;
    router.push("/service/e-service/sap-19/payment");
  }

  return (
    <EServiceShell module={module} activeStep="apply" requestNo={module.requestNo}
      breadcrumbs={[{ label: "หน้าแรก", href: "/home" }, { label: "งานบริการ", href: "/service" }, { label: "สภ.19 คำขอหนังสือรับรองฯ" }]}
      footerMeta={{ title: module.title }}
      footerActions={[
        { label: "บันทึกแบบร่าง", variant: "outline", onClick: () => {
          draft = application;
          setMessage("เก็บแบบร่างไว้ระหว่างที่เปิดแท็บนี้");
        } },
        { label: "ต่อไป", variant: "primary", onClick: goNext },
      ]}>
      <div className={styles.form}>
        <section className={styles.panel}>
          <h2>ข้อมูลส่วนตัว</h2>
          <dl className={styles.profile}>
            {profile.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>

        <section className={styles.panel}>
          <fieldset className={local.group}>
            <legend>ภาษา<span className={styles.required}>*</span></legend>
            <label className={local.check}>
              <input type="checkbox" checked={english}
                onChange={(event) => setApplication((current) => ({ ...current, english: event.target.checked }))} />
              ฉบับภาษาอังกฤษ
            </label>
          </fieldset>
          <hr className={local.divider} />
          <div className={local.group}>
            <label htmlFor="sap19-reason" className={local.heading}>สาเหตุ<span className={styles.required}>*</span></label>
            <input id="sap19-reason" className={styles.field} placeholder="ระบุสาเหตุ" value={reason}
              onChange={(event) => setApplication((current) => ({ ...current, reason: event.target.value }))} />
          </div>
        </section>

        <section className={`${styles.panel} ${styles.evidence}`}>
          <h2>แนบหลักฐาน</h2>
          <UploadGrid>
            {/* บัตรประชาชนและทะเบียนบ้านดึงจาก ThaiD อัตโนมัติ (Figma) */}
            <FileUploadField label="สำเนาบัตรประจำตัวประชาชน" required fileName="สำเนาบัตรประชาชน.pdf" verifiedBy="ThaiD" />
            <FileUploadField label="สำเนาทะเบียนบ้าน" required fileName="สำเนาทะเบียนบ้าน.pdf" verifiedBy="ThaiD" />
            {uploadField("license", "สำเนาใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม", true)}
            {uploadField("other", "เอกสารอื่น ๆ (ถ้ามี)", false)}
          </UploadGrid>
        </section>
        {message && <p role="status" className={styles.notice}>{message}</p>}
      </div>
    </EServiceShell>
  );
}
