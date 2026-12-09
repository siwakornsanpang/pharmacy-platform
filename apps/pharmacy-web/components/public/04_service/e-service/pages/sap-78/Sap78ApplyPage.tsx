"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CircleCheck } from "lucide-react";
import EServiceShell from "../../EServiceShell";
import { type EServiceModule } from "../../eServiceConfig";
import styles from "../Sap22ApplyPage.module.css";
import local from "./Sap78.module.css";

// สภ.78 คำขอหยุดประกอบวิชาชีพชั่วคราว (Figma S1 583:45055, mobile 583:46435)
// โน้ต 393:25020: ไม่ระบุระยะเวลาหยุด หยุดจนกว่าจะยื่น สภ.79 กลับมาใช้ใหม่
const profile = [
  ["ชื่อภาษาไทย", "ภก. สมชาย รักชาติ"],
  ["ชื่อภาษาอังกฤษ", "Mr.Somchai Rakchat"],
  ["เลขประจำตัวสภ.", "ภ.1234"],
  ["เลขบัตรประจำตัวประชาชน", "1 5021 31549 878"],
] as const;

const reasons = [
  ["age", "มีอายุตั้งแต่ 70 ปี ขึ้นไป", false],
  ["abroad", "ย้ายภูมิลำเนาไปอยู่ต่างประเทศ หรือมีถิ่นที่อยู่อยู่ในต่างประเทศ", false],
  ["study", "ไปศึกษาต่อ ฝึกอบรม ดูงาน ที่มีระยะเวลาเกินกว่า 1 ปี", false],
  ["health", "มีสภาพร่างกายหรือจิตใจที่ไม่สามารถประกอบวิชาชีพได้ตามปกติ", false],
  ["notPractice", "ไม่ประสงค์จะประกอบวิชาชีพเภสัชกรรม เพราะ", true],
  ["other", "อื่นๆ", true],
] as const;

type ReasonId = typeof reasons[number][0];
type Application = { checked: Partial<Record<ReasonId, boolean>>; notes: Partial<Record<ReasonId, string>>; files: Record<string, File> };
let draft: Application = { checked: {}, notes: {}, files: {} };

export default function Sap78ApplyPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [application, setApplication] = useState(draft);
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
    const file = files[id];
    return <div className={styles.attachment}>
      <div><span className={styles.attachmentTitle}>{label}{required && <span className={styles.required}>*</span>}</span></div>
      {file ? (
        <div className={styles.file}>
          <span>{file.name}</span>
          <button type="button" aria-label={`ลบไฟล์ ${label}`} onClick={() => removeFile(id)}>
            <Image className={styles.fileClose} unoptimized src="/images/public/service/sap22-file-close.svg" alt="" width={24} height={24} />
          </button>
        </div>
      ) : (
        <label className={styles.upload} onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
          event.preventDefault();
          uploadFile(id, event.dataTransfer.files[0]);
        }}>
          <input type="file" aria-label={label} aria-required={required || undefined} accept=".pdf"
            onChange={(event) => uploadFile(id, event.target.files?.[0])} />
          <Image unoptimized src="/images/public/service/sap22-upload.svg" alt="" width={16} height={16} />
          <span>ลากไฟล์มาวางที่นี่ หรือคลิกเพื่อเพิ่มไฟล์</span>
          <small>Maximum : 10 MB (.pdf)</small>
        </label>
      )}
    </div>;
  }

  function goNext() {
    const selected = reasons.filter(([id]) => checked[id]);
    if (!selected.length) return setMessage("กรุณาเลือกสาเหตุอย่างน้อย 1 ข้อ");
    if (selected.some(([id, , needsNote]) => needsNote && !notes[id]?.trim())) return setMessage("กรุณาระบุสาเหตุให้ครบถ้วน");
    if (!files.license) return setMessage("กรุณาแนบสำเนาใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม");
    draft = application;
    router.push("/service/e-service/sap-78/payment");
  }

  return (
    <EServiceShell module={module} activeStep="apply" requestNo={module.requestNo}
      breadcrumbs={[{ label: "หน้าแรก", href: "/home" }, { label: "งานบริการ", href: "/service" }, { label: module.title }]}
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
          <h2 id="sap78-reason">สาเหตุ<span className={`${styles.required} ${local.mobileOnly}`}>*</span></h2>
          <fieldset className={local.reasons} aria-labelledby="sap78-reason">
            {reasons.map(([id, label, needsNote]) => <div key={id}>
              <label className={local.check}>
                <input type="checkbox" checked={!!checked[id]}
                  onChange={(event) => setApplication((current) => ({ ...current, checked: { ...current.checked, [id]: event.target.checked } }))} />
                {label}
              </label>
              {needsNote && <input className={`${styles.field} ${local.note}`} placeholder="ระบุสาเหตุ" aria-label={`ระบุสาเหตุ ${label}`}
                disabled={!checked[id]} value={notes[id] ?? ""}
                onChange={(event) => setApplication((current) => ({ ...current, notes: { ...current.notes, [id]: event.target.value } }))} />}
            </div>)}
          </fieldset>
        </section>

        <section className={`${styles.panel} ${styles.evidence}`}>
          <h2>แนบหลักฐาน</h2>
          <div className={local.evidence}>
            {/* สำเนาบัตรประชาชนดึงจาก ThaiD อัตโนมัติ (Figma) */}
            <div className={styles.attachment}>
              <div><span className={styles.attachmentTitle}>สำเนาบัตรประจำตัวประชาชน<span className={styles.required}>*</span></span></div>
              <div className={local.thaid}>
                <span>สำเนาบัตรประชาชน.pdf</span>
                <span className={local.thaidMark}><CircleCheck size={18} aria-hidden /> ThaiD</span>
              </div>
            </div>
            {uploadField("license", "สำเนาใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม", true)}
            {uploadField("evidence", "สำเนาหลักฐานประกอบเหตุผลการขอหยุดชั่วคราว (ถ้ามี)", false)}
          </div>
        </section>
        {message && <p role="status" className={styles.notice}>{message}</p>}
      </div>
    </EServiceShell>
  );
}
