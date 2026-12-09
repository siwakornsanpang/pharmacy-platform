"use client";

import Image from "next/image";
import { useEffect, useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { Download, Trash2, Upload, X } from "lucide-react";
import EServiceShell from "../../EServiceShell";
import type { EServiceModule } from "../../eServiceConfig";
import styles from "./Sap12.module.css";

const documents = [
  { id: "identity", label: "สำเนาบัตรประจำตัวประชาชน", required: true },
  { id: "house", label: "สำเนาทะเบียนบ้าน", required: true },
  { id: "degree", label: "หนังสือรับรองการสำเร็จการศึกษา หรือสำเนาปริญญาบัตร", required: false },
  { id: "medical", label: "ใบรับรองแพทย์ตามแบบฟอร์มที่สภากำหนด", required: false },
  { id: "other", label: "เอกสารอื่น ๆ (ถ้ามี)", required: false },
];

const photoRules = [
  "ภาพต้องพอดีกรอบ (สัดส่วนภาพให้อยู่ประมาณช่วงหน้าอก ตามรูปตัวอย่าง)",
  "ต้องไม่เห็นขอบ หรือ กรอบของภาพ",
  "พื้นหลังสีพื้นเรียบ แสง และ ภาพคมชัด",
  "หน้าตรง ตัวตรง ยิ้มได้เล็กน้อย",
  "แต่งกายชุดสุภาพ ไม่สวมหมวกและแว่นตาดำ",
  "ไม่ใช้รูปสติ๊กเกอร์หรือโพลารอยด์",
];

// Files stay in this tab's memory for the demo flow.
let evidenceDraft: Record<string, File> = {};

export default function LicenseEvidencePage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [files, setFiles] = useState(() => evidenceDraft);
  const [photoUrl, setPhotoUrl] = useState("");
  const [message, setMessage] = useState("");
  const photo = files.photo;

  useEffect(() => {
    if (!photo) return;
    const url = URL.createObjectURL(photo);
    const frame = requestAnimationFrame(() => setPhotoUrl(url));
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(url);
    };
  }, [photo]);

  function chooseFile(id: string, file?: File) {
    if (!file) return;
    const validType = id === "photo" ? /\.(jpe?g|png)$/i.test(file.name) : /\.pdf$/i.test(file.name);
    if (!validType || file.size > 10 * 1024 * 1024) {
      setMessage(id === "photo" ? "กรุณาเลือกรูป JPG หรือ PNG ขนาดไม่เกิน 10 MB" : "กรุณาเลือกไฟล์ PDF ขนาดไม่เกิน 10 MB");
      return;
    }
    setFiles((current) => ({ ...current, [id]: file }));
    setMessage("");
  }

  function removeFile(id: string) {
    const next = { ...files };
    delete next[id];
    setFiles(next);
    if (id === "photo") setPhotoUrl("");
  }

  function drop(id: string, event: DragEvent<HTMLElement>) {
    event.preventDefault();
    chooseFile(id, event.dataTransfer.files[0]);
  }

  function next() {
    if (!photo || documents.some(({ id, required }) => required && !files[id])) {
      setMessage("กรุณาแนบรูปถ่าย สำเนาบัตรประจำตัวประชาชน และสำเนาทะเบียนบ้าน");
      return;
    }
    evidenceDraft = files;
    router.push("/service/e-service/sap-12/payment");
  }

  function upload(id: string, label: string) {
    const image = id === "photo";
    return <label className={styles.drop} onDragOver={(event) => event.preventDefault()} onDrop={(event) => drop(id, event)}>
      <input type="file" aria-label={label} accept={image ? ".jpg,.jpeg,.png" : ".pdf"} onChange={(event) => chooseFile(id, event.target.files?.[0])} />
      <Upload size={17} aria-hidden />
      <span>ลากไฟล์มาวางที่นี่ หรือคลิกเพื่อเพิ่มไฟล์</span>
      <small>Maximum : 10 MB ({image ? ".jpg, .png" : ".pdf"})</small>
    </label>;
  }

  return (
    <EServiceShell module={module} activeStep="evidence" requestNo={module.requestNo} footerMeta={{ title: module.title }}
      footerActions={[
        { label: "บันทึกแบบร่าง", variant: "outline", onClick: () => {
          evidenceDraft = files;
          setMessage("เก็บแบบร่างไว้ระหว่างที่เปิดแท็บนี้");
        } },
        { label: "ต่อไป", variant: "primary", onClick: next },
      ]}>
      <div className={styles.form}>
        <section className={styles.panel}>
          <h2>แนบรูปถ่าย</h2>
          <div className={styles.photoGuidance}>
            <div>
              <p>ข้อควรปฏิบัติในการแนบรูปถ่าย เพื่อติดใบอนุญาตประกอบวิชาชีพเภสัชกรรม</p>
              <ul>{photoRules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
            </div>
            <div><p>ตัวอย่าง</p><Image src="/images/public/service/sap12-photo-example.png" alt="ตัวอย่างรูปถ่ายติดใบอนุญาต" width={144} height={180} /></div>
          </div>
          <p className={styles.uploadTitle}>อัปโหลดไฟล์รูปถ่าย</p>
          {photo && photoUrl ? (
            <div className={styles.photoPreview}>
              <Image unoptimized src={photoUrl} alt="รูปถ่ายที่เลือก" width={222} height={260} />
              <button type="button" aria-label="ลบรูปถ่าย" onClick={() => removeFile("photo")}><Trash2 size={18} /></button>
            </div>
          ) : upload("photo", "อัปโหลดไฟล์รูปถ่าย")}
        </section>
        <section className={styles.panel}>
          <h2>แนบหลักฐาน</h2>
          <div className={styles.two}>{documents.map(({ id, label, required }) => (
            <div key={id}>
              <p className={styles.uploadTitle}>{label}{required && <span className={styles.asterisk}>*</span>}</p>
              {id === "medical" && <a className={styles.download} href="https://www.pharmacycouncil.org/download_file.php?file=E2A7555F7CABD6E31AEF45CB8CDA4999&amp;h=7654&amp;itemid=1180" target="_blank" rel="noopener noreferrer">
                <Download size={14} aria-hidden /> ดาวน์โหลดแบบฟอร์มใบรับรองแพทย์
              </a>}
              {files[id] ? <div className={styles.file}>
                <span>{files[id].name}</span>
                <button type="button" aria-label={`ลบ${label}`} onClick={() => removeFile(id)}><X size={18} /></button>
              </div> : upload(id, label)}
            </div>
          ))}</div>
        </section>
        {message && <p role="alert">{message}</p>}
      </div>
    </EServiceShell>
  );
}
