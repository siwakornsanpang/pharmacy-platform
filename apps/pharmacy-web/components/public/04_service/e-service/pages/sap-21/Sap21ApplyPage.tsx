"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CircleX, X } from "lucide-react";
import EServiceShell from "../../EServiceShell";
import { type EServiceModule } from "../../eServiceConfig";
import shell from "../../EServiceShell.module.css";
import styles from "../Sap22ApplyPage.module.css";
import local from "./Sap21.module.css";

// สภ.21 ใบแทนใบอนุญาต (Figma 366:27836 / S1 589:55297)
const profile = [
  ["ชื่อภาษาไทย", "ภก. สมชาย รักชาติ"],
  ["ชื่อภาษาอังกฤษ", "Mr.Somchai Rakchat"],
  ["เลขประจำตัวสภ.", "ภ.1234"],
  ["เลขบัตรประจำตัวประชาชน", "1 5021 31549 878"],
] as const;

const reasons = [
  ["lost", "สูญหาย"],
  ["damaged", "ชำรุด เสียหายในสาระสำคัญ"],
  ["laminated", "เคลือบใบอนุญาต กรณีไม่สามารถแก้ไขใบเดิมได้"],
  ["other", "อื่นๆ"],
] as const;

const photoRules = [
  "ภาพต้องพอดีกรอบ (สัดส่วนภาพให้อยู่ประมาณช่วงหน้าอก ตามรูปตัวอย่าง)",
  "ต้องไม่เห็นขอบ หรือ กรอบของภาพ",
  "พื้นหลังสีพื้นเรียบ แสง และ ภาพคมชัด",
  "หน้าตรง ตัวตรง ยิ้มได้เล็กน้อย",
  "แต่งกายชุดสุภาพ ไม่สวมหมวกและแว่นตาดำ",
  "ไม่ใช้รูปสติ๊กเกอร์หรือโพลารอยด์",
];

type Reason = typeof reasons[number][0];
type Application = { reason: Reason; otherReason: string; files: Record<string, File> };
// เก็บไว้ระหว่างเปิดแท็บ เหมือนแบบร่างของ สภ.22
let draft: Application = { reason: "lost", otherReason: "", files: {} };

function MailingInstructions() {
  return <div className={styles.mail}>
    <strong>กรุณาจัดส่งใบอนุญาตฉบับจริงมายังสภาเภสัชกรรม</strong>
    <ul>
      <li>ช่องทางแนะนำ ไปรษณีไทย EMS</li>
      <li>กรุณาเขียนชื่อเภสัชกรและหมายเลขคำขอที่หน้าซองให้ชัดเจน</li>
    </ul>
    <p className={styles.mailingAddress}><strong>สำนักงานเลขาธิการ สภาเภสัชกรรม</strong><br />
      อาคารมหิตลาธิเบศร ชั้น 8 กระทรวงสาธารณสุข เลขที่ 88/19 หมู่ 4 ถนนติวานนท์ ตำบลตลาดขวัญ อำเภอเมือง จังหวัดนนทบุรี 11000
    </p>
    <p className={styles.warning}>กรุณาส่งใบอนุญาตฯ ฉบับจริงไปที่สภาฯ มิเช่นนั้นเจ้าหน้าที่จะไม่สามารถดำเนินการตามคำขอได้</p>
  </div>;
}

function PhotoPreview({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    const frame = requestAnimationFrame(() => setUrl(objectUrl));
    return () => { cancelAnimationFrame(frame); URL.revokeObjectURL(objectUrl); };
  }, [file]);
  return url && <Image className={styles.photoPreview} unoptimized src={url} alt="รูปถ่ายที่เลือก" width={222} height={260} />;
}

export default function Sap21ApplyPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [application, setApplication] = useState(draft);
  const [nameDialog, setNameDialog] = useState(false);
  const [message, setMessage] = useState("");
  const { reason, otherReason, files } = application;

  function uploadFile(id: string, file?: File) {
    if (!file) return;
    const photo = id === "photo";
    const validType = photo ? /\.(jpe?g|png)$/i.test(file.name) : /\.pdf$/i.test(file.name);
    if (!validType || file.size > 10 * 1024 * 1024 || file.size === 0) {
      setMessage(photo ? "กรุณาเลือกไฟล์ JPG หรือ PNG ขนาดไม่เกิน 10 MB" : "กรุณาเลือกไฟล์ PDF ขนาดไม่เกิน 10 MB");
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

  function uploadField(id: string, label: string, required = false) {
    const photo = id === "photo";
    const file = files[id];
    return <div className={styles.attachment}>
      <div><span className={styles.attachmentTitle}>{label}{required && <span className={styles.required}>*</span>}</span></div>
      {file ? (
        <div className={styles.file} data-preview={photo || undefined}>
          {photo && <PhotoPreview file={file} />}
          <span>{file.name}</span>
          <button type="button" aria-label={`ลบไฟล์ ${label}`} onClick={() => removeFile(id)}>
            <Image className={styles.fileClose} unoptimized src="/images/public/service/sap22-file-close.svg" alt="" width={24} height={24} />
            {photo && <Image className={styles.mobilePhotoDelete} unoptimized src="/images/public/service/sap22-mobile-photo-delete.svg" alt="" width={18} height={20} />}
          </button>
        </div>
      ) : (
        <label className={styles.upload} onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
          event.preventDefault();
          uploadFile(id, event.dataTransfer.files[0]);
        }}>
          <input type="file" aria-label={label} aria-required={required || undefined} accept={photo ? ".jpg,.jpeg,.png" : ".pdf"}
            onChange={(event) => uploadFile(id, event.target.files?.[0])} />
          <Image unoptimized src="/images/public/service/sap22-upload.svg" alt="" width={16} height={16} />
          <span>ลากไฟล์มาวางที่นี่ หรือคลิกเพื่อเพิ่มไฟล์</span>
          <small>Maximum : 10 MB ({photo ? ".jpg, .png" : ".pdf"})</small>
        </label>
      )}
    </div>;
  }

  function goNext() {
    if (reason === "other" && !otherReason.trim()) return setMessage("กรุณาระบุสาเหตุ");
    if (reason === "lost" && !files.policeReport) return setMessage("กรุณาอัปโหลดหนังสือแจ้งความต่อพนักงานสอบสวน");
    if (!files.photo) return setMessage("กรุณาอัปโหลดไฟล์รูปถ่าย");
    if (!files.identity) return setMessage("กรุณาแนบสำเนาบัตรประชาชน");
    draft = application;
    router.push("/service/e-service/sap-21/payment");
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
          <h2 id="sap21-name">ชื่อบนใบแทนใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม</h2>
          <fieldset className={styles.license} aria-labelledby="sap21-name">
            <label className={styles.choice}><input type="radio" name="sap21-name" checked readOnly />ใช้ชื่อตามทะเบียนเดิม</label>
            {/* เปลี่ยนชื่อต้องยื่น สภ.22 ก่อน จึงแสดงป๊อปอัปแทนการเลือก (Figma 589:56631) */}
            <label className={styles.choice}><input type="radio" name="sap21-name" checked={false} onChange={() => setNameDialog(true)} />
              เปลี่ยนชื่อตัว ชื่อสกุล เพิ่มยศ หรือเพิ่มอภิไธย
            </label>
          </fieldset>
        </section>

        <section className={styles.panel}>
          <h2 id="sap21-reason">สาเหตุ<span className={`${styles.required} ${local.mobileOnly}`}>*</span></h2>
          <fieldset className={styles.reasons} aria-labelledby="sap21-reason">
            {reasons.map(([id, label]) => <div key={id}>
              <label className={styles.choice}>
                <input type="radio" name="sap21-reason" checked={reason === id}
                  onChange={() => setApplication((current) => ({ ...current, reason: id }))} />
                {label}
              </label>
              {reason === id && <div className={styles.licenseDetail}>
                {id === "lost" ? (
                  <>
                    <div className={styles.narrowUpload}>{uploadField("policeReport", "หนังสือแจ้งความต่อพนักงานสอบสวน", true)}</div>
                    {!files.policeReport && <p className={styles.warning}>กรุณาอัปโหลดหลักฐาน หนังสือแจ้งความต่อพนักงานสอบสวน มิฉะนั้นจะไม่สามารถดำเนินการคำขอได้</p>}
                  </>
                ) : (
                  <>
                    {id === "other" && <label className={styles.narrowUpload}>
                      <span className={styles.attachmentTitle}>สาเหตุ<span className={styles.required}>*</span></span>
                      <input className={styles.field} placeholder="ระบุสาเหตุ" required value={otherReason}
                        onChange={(event) => setApplication((current) => ({ ...current, otherReason: event.target.value }))} />
                    </label>}
                    <MailingInstructions />
                  </>
                )}
              </div>}
            </div>)}
          </fieldset>
        </section>

        <section className={`${styles.panel} ${styles.photoPanel}`}>
          <h2>แนบรูปถ่าย</h2>
          <div className={styles.photoGuide}>
            <div>
              <p>ข้อควรปฏิบัติในการแนบรูปถ่าย เพื่อติดใบอนุญาตประกอบวิชาชีพเภสัชกรรม</p>
              <ul>{photoRules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
            </div>
            <div><p>ตัวอย่าง</p>
              <Image src="/images/public/service/sap12-photo-example.png" alt="ตัวอย่างรูปถ่ายติดใบอนุญาต" width={144} height={180} />
            </div>
          </div>
          <div className={styles.photoUpload}>{uploadField("photo", "อัปโหลดไฟล์รูปถ่าย", true)}</div>
        </section>

        <section className={`${styles.panel} ${styles.evidence}`}>
          <h2>แนบหลักฐาน</h2>
          <div className={styles.attachments}><div>{uploadField("identity", "สำเนาบัตรประชาชน", true)}</div></div>
        </section>
        {message && <p role="status" className={styles.notice}>{message}</p>}
      </div>

      {/* desktop: กล่องกลางจอมีปุ่มปิด / mobile: bottom sheet มี ยกเลิก + ยื่นคำขอสภ.22 (Figma 654:50824) */}
      {nameDialog && <div className={local.overlay} role="dialog" aria-modal="true" aria-labelledby="sap21-name-dialog"
        onClick={(event) => { if (event.target === event.currentTarget) setNameDialog(false); }}>
        <div className={`${local.sheet} ThaiFont`}>
          <button type="button" className={local.close} aria-label="ปิด" onClick={() => setNameDialog(false)}><X size={22} /></button>
          <CircleX size={46} color="#ed1313" strokeWidth={1.5} aria-hidden />
          <h2 id="sap21-name-dialog">ไม่สามารถแก้ไขข้อมูลส่วนตัวได้</h2>
          <p>หากต้องแก้ไข กรุณายื่น สภ.22 คำขอเปลี่ยนชื่อตัว ชื่อสกุล เพิ่มยศ หรือเพิ่มอภิไธย ให้เรียบร้อยก่อน</p>
          <div className={local.sheetActions}>
            <button type="button" className={`${shell.btnOutline} ${local.cancel}`} onClick={() => setNameDialog(false)}>ยกเลิก</button>
            <Link className={shell.btnPrimary} href="/service/e-service/sap-22/apply">ยื่นคำขอสภ.22</Link>
          </div>
        </div>
      </div>}
    </EServiceShell>
  );
}
