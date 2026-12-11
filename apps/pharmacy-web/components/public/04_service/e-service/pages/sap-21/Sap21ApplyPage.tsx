"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import EServiceShell from "../../EServiceShell";
import FileUploadField, { UploadGrid, UploadSingle } from "../../FileUploadField";
import MemberProfileFields from "../../MemberProfileFields";
import PhotoCropEditor from "../../PhotoCropEditor";
import RequestDialog from "../../RequestDialog";
import { type EServiceModule } from "../../eServiceConfig";
import shell from "../../EServiceShell.module.css";
import styles from "../Sap22ApplyPage.module.css";
import local from "./Sap21.module.css";

// สภ.21 ใบแทนใบอนุญาต (Figma 366:27836 / S1 589:55297)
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
      <li>ช่องทางแนะนำ ไปรษณีย์ไทย EMS</li>
      <li>กรุณาเขียนชื่อเภสัชกรและหมายเลขคำขอที่หน้าซองให้ชัดเจน</li>
    </ul>
    <p className={styles.mailingAddress}><strong>สำนักงานเลขาธิการ สภาเภสัชกรรม</strong><br />
      อาคารมหิตลาธิเบศร ชั้น 8 กระทรวงสาธารณสุข เลขที่ 88/19 หมู่ 4 ถนนติวานนท์ ตำบลตลาดขวัญ อำเภอเมือง จังหวัดนนทบุรี 11000
    </p>
    <p className={styles.warning}>กรุณาส่งใบอนุญาตฯ ฉบับจริงไปที่สภาฯ มิเช่นนั้นเจ้าหน้าที่จะไม่สามารถดำเนินการตามคำขอได้</p>
  </div>;
}

export default function Sap21ApplyPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [application, setApplication] = useState(draft);
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null);
  const nameDialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  const { reason, otherReason, files } = application;
  const lost = reason === "lost";

  function uploadFile(id: string, file?: File) {
    if (!file) return;
    const photo = id === "photo";
    const validType = photo ? /\.(jpe?g|png)$/i.test(file.name) : /\.pdf$/i.test(file.name);
    if (!validType || file.size > 10 * 1024 * 1024 || file.size === 0) {
      setMessage(photo ? "กรุณาเลือกไฟล์ JPG หรือ PNG ขนาดไม่เกิน 10 MB" : "กรุณาเลือกไฟล์ PDF ขนาดไม่เกิน 10 MB");
      return;
    }
    if (photo) {
      setPendingPhoto(file);
      setMessage("");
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
    return <FileUploadField
      label={label}
      required={required}
      fileName={files[id]?.name}
      previewFile={photo ? files[id] : undefined}
      showDesktopPreview={photo}
      accept={photo ? ".jpg,.jpeg,.png" : ".pdf"}
      acceptLabel={photo ? ".jpg, .png" : ".pdf"}
      onFile={(file) => uploadFile(id, file)}
      onRemove={() => removeFile(id)}
    />;
  }

  function goNext() {
    if (reason === "other" && !otherReason.trim()) return setMessage("กรุณาระบุสาเหตุ");
    if (lost && !files.policeReport) return setMessage("กรุณาอัปโหลดหนังสือแจ้งความต่อพนักงานสอบสวน");
    if (!files.photo) return setMessage("กรุณาอัปโหลดไฟล์รูปถ่าย");
    if (lost && !files.identity) return setMessage("กรุณาแนบสำเนาบัตรประชาชน");
    draft = application;
    router.push("/service/e-service/sap-21/payment");
  }

  return (
    <EServiceShell module={module} activeStep="apply" requestNo={module.requestNo}
      footerMeta={{ title: module.title }}
      footerActions={[
        { label: "บันทึกแบบร่าง", variant: "outline", onClick: () => {
          draft = application;
          setMessage("เก็บแบบร่างไว้ระหว่างที่เปิดแท็บนี้");
        } },
        { label: "ต่อไป", variant: "primary", onClick: goNext },
      ]}>
      {pendingPhoto && (
        <RequestDialog title="รูปภาพบนบัตรประจำตัว" onClose={() => setPendingPhoto(null)}>
          <h2>รูปภาพบนบัตรประจำตัว</h2>
          <PhotoCropEditor
            initialFile={pendingPhoto}
            onSave={(cropped) => {
              setApplication((current) => ({ ...current, files: { ...current.files, photo: cropped } }));
              setPendingPhoto(null);
            }}
          />
        </RequestDialog>
      )}
      <div className={styles.form}>
        <section className={styles.panel}>
          <h2>ข้อมูลส่วนตัว</h2>
          <MemberProfileFields className={styles.profile} />
        </section>

        <section className={styles.panel}>
          <h2 id="sap21-name">ชื่อบนใบแทนใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม</h2>
          <fieldset className={`${styles.license} ${local.license}`} aria-labelledby="sap21-name">
            <label className={styles.choice}><input type="radio" name="sap21-name" checked readOnly />ใช้ชื่อตามทะเบียนเดิม</label>
            {/* เปลี่ยนชื่อต้องยื่น สภ.22 ก่อน จึงแสดงป๊อปอัปแทนการเลือก (Figma 589:56631) */}
            <button type="button" className={`${styles.choice} ${local.nameChange}`} aria-haspopup="dialog"
              onClick={() => nameDialog.current?.showModal()}>
              <span className={local.radioMark} aria-hidden="true" />
              เปลี่ยนชื่อตัว ชื่อสกุล เพิ่มยศ หรือเพิ่มอภิไธย
            </button>
          </fieldset>
        </section>

        <section className={`${styles.panel} ${local.reasonPanel}`}>
          <h2 id="sap21-reason">สาเหตุ<span className={`${styles.required} ${local.mobileOnly}`}>*</span></h2>
          <fieldset className={`${styles.reasons} ${local.reasons}`} aria-labelledby="sap21-reason">
            {reasons.map(([id, label]) => <div key={id}>
              <label className={styles.choice}>
                <input type="radio" name="sap21-reason" checked={reason === id}
                  onChange={() => {
                    setApplication((current) => ({ ...current, reason: id }));
                    setMessage("");
                  }} />
                {label}
              </label>
              {reason === id && <div className={`${styles.licenseDetail} ${local.reasonDetail}`}>
                {id === "lost" ? (
                  <>
                    <UploadSingle>{uploadField("policeReport", "หนังสือแจ้งความต่อพนักงานสอบสวน", true)}</UploadSingle>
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

        <section className={`${styles.panel} ${styles.photoPanel} ${local.photoPanel}`}>
          <h2>แนบรูปถ่าย</h2>
          <div className={`${styles.photoGuide} ${local.photoGuide}`}>
            <div>
              <p>ข้อควรปฏิบัติในการแนบรูปถ่าย เพื่อติดใบอนุญาตประกอบวิชาชีพเภสัชกรรม</p>
              <ul>{photoRules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
            </div>
            <div><p>ตัวอย่าง</p>
              <Image src="/images/public/service/sap12-photo-example.png" alt="ตัวอย่างรูปถ่ายติดใบอนุญาต" width={144} height={180} />
            </div>
          </div>
          <UploadSingle>{uploadField("photo", "อัปโหลดไฟล์รูปถ่าย")}</UploadSingle>
        </section>

        {lost && <section className={`${styles.panel} ${styles.evidence} ${local.evidence}`}>
          <h2>แนบหลักฐาน</h2>
          <UploadGrid>{uploadField("identity", "สำเนาบัตรประชาชน")}</UploadGrid>
        </section>}
        {message && <p role="status" className={styles.notice}>{message}</p>}
      </div>

      <dialog ref={nameDialog} className={local.dialog} aria-labelledby="sap21-name-dialog"
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <div className={local.sheet}>
          <button type="button" className={local.close} aria-label="ปิด" onClick={() => nameDialog.current?.close()}>
            <Image unoptimized src="/images/public/service/id-card-close.svg" width={32} height={32} alt="" />
          </button>
          <Image unoptimized src="/images/public/service/sap21-name-change-error.svg" width={48} height={48} alt="" />
          <h2 id="sap21-name-dialog">ไม่สามารถแก้ไขข้อมูลส่วนตัวได้</h2>
          <p>หากต้องแก้ไข กรุณายื่น สภ.22 คำขอเปลี่ยนชื่อตัว ชื่อสกุล เพิ่มยศ หรือเพิ่มอภิไธย ให้เรียบร้อยก่อน</p>
          <div className={local.sheetActions}>
            <button type="button" className={`${shell.btnOutline} ${local.cancel}`} onClick={() => nameDialog.current?.close()}>ยกเลิก</button>
            <Link className={shell.btnPrimary} href="/service/e-service/sap-22/apply">ยื่นคำขอสภ.22</Link>
          </div>
        </div>
      </dialog>
    </EServiceShell>
  );
}
