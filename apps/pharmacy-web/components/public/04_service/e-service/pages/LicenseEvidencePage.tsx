"use client";

import Image from "next/image";
import { Fragment, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import PhotoCropEditor from "../PhotoCropEditor";
import RequestDialog from "../RequestDialog";
import EServiceShell from "../EServiceShell";
import FileUploadField, { UploadGrid, UploadSingle } from "../FileUploadField";
import { MemberProfileCard } from "../MemberProfileFields";
import { eServiceHref, type EServiceModule } from "../eServiceConfig";
import styles from "./sap-12/Sap12.module.css";
import shared from "./Sap22ApplyPage.module.css";

const identityDocuments = [
  { id: "identity", label: "สำเนาบัตรประจำตัวประชาชน", required: true },
  { id: "house", label: "สำเนาทะเบียนบ้าน", required: true },
];

const renewalDocuments = [
  ...identityDocuments,
  { id: "license", label: "ไฟล์ใบอนุญาตฯ ฉบับที่จะหมดอายุ", required: true },
  { id: "education", label: "ไฟล์ใบรายงานผลการศึกษาต่อเนื่อง", required: true },
];

const registrationDocuments = [
  ...identityDocuments,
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
const evidenceDrafts = new Map<string, Record<string, File>>();

export default function LicenseEvidencePage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const renewal = module.slug === "sap-17-1";
  const documents = renewal ? renewalDocuments : registrationDocuments;
  const [files, setFiles] = useState<Record<string, File>>(() => evidenceDrafts.get(module.slug) ?? {});
  const [message, setMessage] = useState("");
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null);
  const photo = files.photo;

  function chooseFile(id: string, file?: File) {
    if (!file) return;
    const validType = id === "photo" ? /\.(jpe?g|png)$/i.test(file.name) : /\.pdf$/i.test(file.name);
    if (!validType || !file.size || file.size > 10 * 1024 * 1024) {
      setMessage(id === "photo" ? "กรุณาเลือกรูป JPG หรือ PNG ขนาดไม่เกิน 10 MB" : "กรุณาเลือกไฟล์ PDF ขนาดไม่เกิน 10 MB");
      return;
    }
    if (id === "photo") setPendingPhoto(file);
    else setFiles((current) => ({ ...current, [id]: file }));
    setMessage("");
  }

  function removeFile(id: string) {
    const next = { ...files };
    delete next[id];
    setFiles(next);
  }

  function next() {
    const missing = !photo ? "รูปถ่าย" : documents.find(({ id, required }) => required && !files[id])?.label;
    if (missing) {
      setMessage(renewal ? `กรุณาแนบ${missing}` : "กรุณาแนบรูปถ่าย สำเนาบัตรประจำตัวประชาชน และสำเนาทะเบียนบ้าน");
      return;
    }
    evidenceDrafts.set(module.slug, files);
    router.push(eServiceHref(module.slug, "payment"));
  }

  function upload(id: string, label: string, required = false, extra?: ReactNode) {
    const image = id === "photo";
    return <FileUploadField
      label={label}
      required={required}
      extra={extra}
      fileName={files[id]?.name}
      previewFile={image ? files[id] : undefined}
      showDesktopPreview={image}
      accept={image ? ".jpg,.jpeg,.png" : ".pdf"}
      acceptLabel={image ? ".jpg, .png" : ".pdf"}
      onFile={(file) => chooseFile(id, file)}
      onRemove={() => removeFile(id)}
    />;
  }

  return (
    <EServiceShell module={module} activeStep={renewal ? "apply" : "evidence"} requestNo={module.requestNo} footerMeta={{ title: module.title }}
      footerActions={[
        { label: "บันทึกแบบร่าง", variant: "outline", onClick: () => {
          evidenceDrafts.set(module.slug, files);
          setMessage("เก็บแบบร่างไว้ระหว่างที่เปิดแท็บนี้");
        } },
        { label: "ต่อไป", variant: "primary", onClick: next },
      ]}>
      {pendingPhoto && <RequestDialog title="รูปภาพบนบัตรประจำตัว" onClose={() => setPendingPhoto(null)}>
        <h2>รูปภาพบนบัตรประจำตัว</h2>
        <PhotoCropEditor initialFile={pendingPhoto} onSave={(cropped) => {
          setFiles((current) => ({ ...current, photo: cropped }));
          setPendingPhoto(null);
        }} />
      </RequestDialog>}
      <div className={styles.form}>
        {renewal && <MemberProfileCard />}
        <section className={styles.panel}>
          <h2>แนบรูปถ่าย</h2>
          <div className={styles.photoGuidance}>
            <div>
              <p>ข้อควรปฏิบัติในการแนบรูปถ่าย เพื่อติดใบอนุญาตประกอบวิชาชีพเภสัชกรรม</p>
              <ul>{photoRules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
            </div>
            <div><p>ตัวอย่าง</p><Image src="/images/public/service/sap12-photo-example.png" alt="ตัวอย่างรูปถ่ายติดใบอนุญาต" width={144} height={180} /></div>
          </div>
          <UploadSingle>{upload("photo", "อัปโหลดไฟล์รูปถ่าย", true)}</UploadSingle>
        </section>
        <section className={`${styles.panel} ${styles.documents}`}>
          <h2>แนบหลักฐาน</h2>
          <UploadGrid>{documents.map(({ id, label, required }) => (
            <Fragment key={id}>{upload(id, label, required, id === "medical" && <a className={styles.download} href="https://www.pharmacycouncil.org/download_file.php?file=E2A7555F7CABD6E31AEF45CB8CDA4999&amp;h=7654&amp;itemid=1180" target="_blank" rel="noopener noreferrer">
              <Download size={14} aria-hidden /> ดาวน์โหลดแบบฟอร์มใบรับรองแพทย์
            </a>)}</Fragment>
          ))}</UploadGrid>
        </section>
        {message && <p role="alert" className={shared.notice}>{message}</p>}
      </div>
    </EServiceShell>
  );
}
