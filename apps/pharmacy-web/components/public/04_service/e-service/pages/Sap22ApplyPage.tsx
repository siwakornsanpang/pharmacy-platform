"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import EServiceShell from "../EServiceShell";
import { eServiceHref, type EServiceModule } from "../eServiceConfig";
import styles from "./Sap22ApplyPage.module.css";

const profile = [
  ["ชื่อภาษาไทย", "ภก. สมชาย รักชาติ"],
  ["ชื่อภาษาอังกฤษ", "Mr.Somchai Rakchat"],
  ["เลขประจำตัวสภ.", "ภ.1234"],
  ["เลขบัตรประจำตัวประชาชน", "1 5021 31549 878"],
] as const;

const edits = [
  ["prefix", "เปลี่ยนคำนำหน้าเป็น", "คำนำหน้าภาษาไทย", "คำนำหน้าภาษาอังกฤษ"],
  ["firstName", "เปลี่ยนชื่อเป็น", "ชื่อภาษาไทย", "ชื่อภาษาอังกฤษ"],
  ["lastName", "เปลี่ยนนามสกุลเป็น", "นามสกุลภาษาไทย", "นามสกุลภาษาอังกฤษ"],
  ["rank", "เปลี่ยนยศเป็น", "ระบุยศ", "ระบุยศภาษาอังกฤษ"],
  ["title", "เปลี่ยนอภิไธยเป็น", "ระบุอภิไธย", "ระบุอภิไธยภาษาอังกฤษ"],
] as const;

const languages = ["ภาษาไทย", "ภาษาอังกฤษ"] as const;
const prefixes = [
  ["ภก", "ภญ", "นาย", "นาง", "นางสาว"],
  ["Mr.", "Mrs.", "Miss", "Ms."],
];

const reasons = [
  ["lost", "สูญหาย"],
  ["damaged", "ชำรุด เสียหายในสาระสำคัญ"],
  ["laminated", "เคลือบใบอนุญาต กรณีไม่สามารถแก้ไขใบเดิมได้"],
  ["other", "อื่นๆ"],
] as const;

const documents = [
  ["identity", "สำเนาบัตรประจำตัวประชาชน", "", true],
  ["house", "สำเนาทะเบียนบ้าน", "", true],
  ["marriage", "หนังสือรับรองการเปลี่ยนแปลงชื่อ-นามสกุล", "กรณีเปลี่ยนชื่อสกุล เพราะสมรส", false],
  ["nameHistory", "หนังสือรับรองการเปลี่ยนแปลงชื่อ-นามสกุล", "หากมีการเปลี่ยนแปลงชื่อ-นามสกุลภายหลังปี 2551 ให้ยื่นหนังสือรับรองเพิ่มเติม", false],
  ["rank", "สำเนาหนังสือสำคัญการเปลี่ยนชื่อตัว ชื่อสกุล เพิ่มยศ หรือเพิ่มอภิไธย", "กรณีเปลี่ยนยศ เพิ่มอภิไธย", false],
  ["other", "เอกสารอื่น ๆ (ถ้ามี)", "", false],
] as const;

const photoRules = [
  "ภาพต้องพอดีกรอบ (สัดส่วนภาพให้อยู่ประมาณช่วงหน้าอก ตามรูปตัวอย่าง)",
  "ต้องไม่เห็นขอบ หรือ กรอบของภาพ",
  "พื้นหลังสีพื้นเรียบ แสง และ ภาพคมชัด",
  "หน้าตรง ตัวตรง ยิ้มได้เล็กน้อย",
  "แต่งกายชุดสุภาพ ไม่สวมหมวกและแว่นตาดำ",
  "ไม่ใช้รูปสติ๊กเกอร์หรือโพลารอยด์",
];

type EditId = typeof edits[number][0];
type LicenseReason = typeof reasons[number][0];
type Edit = { selected: boolean; thai: string; english: string };
type Application = {
  changes: Partial<Record<EditId, Edit>>;
  license: "" | "existing" | "replacement";
  reason: "" | LicenseReason;
  otherReason: string;
  files: Record<string, File>;
};

const emptyEdit: Edit = { selected: false, thai: "", english: "" };
let draft: Application = { changes: {}, license: "", reason: "", otherReason: "", files: {} };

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
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  return url && <Image className={styles.photoPreview} unoptimized src={url} alt="รูปถ่ายที่เลือก" width={222} height={260} />;
}

export default function Sap22ApplyPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [application, setApplication] = useState(draft);
  const [message, setMessage] = useState("");
  const { changes, license, reason, otherReason, files } = application;
  const replacement = license === "replacement";

  function updateEdit(id: EditId, values: Partial<Edit>) {
    setApplication((current) => ({
      ...current,
      changes: { ...current.changes, [id]: { ...emptyEdit, ...current.changes[id], ...values } },
    }));
  }

  function uploadFile(id: string, file?: File) {
    if (!file) return;
    const photo = id === "photo";
    const validType = photo ? /\.(jpe?g|png|pdf)$/i.test(file.name) : /\.pdf$/i.test(file.name);
    if (!validType || file.size > 10 * 1024 * 1024 || file.size === 0) {
      setMessage(photo ? "กรุณาเลือกไฟล์ JPG, PNG หรือ PDF ขนาดไม่เกิน 10 MB" : "กรุณาเลือกไฟล์ PDF ขนาดไม่เกิน 10 MB");
      return;
    }
    setApplication((current) => ({ ...current, files: { ...current.files, [id]: file } }));
    setMessage("");
  }

  function removeFile(id: string) {
    setApplication((current) => {
      const nextFiles = { ...current.files };
      delete nextFiles[id];
      return { ...current, files: nextFiles };
    });
  }

  function uploadField(id: string, label: string, hint = "", required = false) {
    const photo = id === "photo";
    const file = files[id];
    const preview = photo && file && /\.(jpe?g|png)$/i.test(file.name);
    const hintId = hint ? `sap22-${id}-hint` : undefined;
    return <div className={styles.attachment}>
      <div>
        <span className={styles.attachmentTitle}>
          {id === "policeReport" ? (
            <>
              <span className={styles.desktopLabel}>อัปโหลดหลักฐาน </span>
              หนังสือแจ้งความต่อพนักงานสอบสวน
            </>
          ) : label}
          {required && <span className={styles.required}>*</span>}
        </span>
        {hint && <span id={hintId} className={styles.attachmentHint}>{hint}</span>}
      </div>
      {file ? (
        <div className={styles.file} data-preview={preview || undefined}>
          {preview && <PhotoPreview file={file} />}
          <span>{file.name}</span>
          <button type="button" aria-label={`ลบไฟล์ ${label}`} onClick={() => removeFile(id)}>
            <Image className={styles.fileClose} unoptimized src="/images/public/service/sap22-file-close.svg" alt="" width={24} height={24} />
            {preview && <Image className={styles.mobilePhotoDelete} unoptimized src="/images/public/service/sap22-mobile-photo-delete.svg" alt="" width={18} height={20} />}
          </button>
        </div>
      ) : (
        <label className={styles.upload} onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
          event.preventDefault();
          uploadFile(id, event.dataTransfer.files[0]);
        }}>
          <input type="file" aria-label={label} aria-describedby={hintId} aria-required={required || undefined} accept={photo ? ".jpg,.jpeg,.png,.pdf" : ".pdf"}
            onChange={(event) => uploadFile(id, event.target.files?.[0])} />
          <Image unoptimized src="/images/public/service/sap22-upload.svg" alt="" width={16} height={16} />
          <span>ลากไฟล์มาวางที่นี่ หรือคลิกเพื่อเพิ่มไฟล์</span>
          <small>Maximum : 10 MB ({photo ? ".jpg, .png, .pdf" : ".pdf"})</small>
        </label>
      )}
    </div>;
  }

  function goNext() {
    const selected = Object.entries(changes).filter(([, change]) => change.selected);
    if (!selected.length || selected.some(([id, change]) => id !== "prefix" && (!change.thai.trim() || !change.english.trim()))) {
      setMessage("กรุณาเลือกรายการที่ต้องการแก้ไขและกรอกข้อมูลทั้งสองภาษา");
      return;
    }
    if (!license || (replacement && (!reason || (reason === "other" && !otherReason.trim())))) {
      setMessage("กรุณาเลือกวิธีแก้ไขใบอนุญาตและระบุสาเหตุให้ครบถ้วน");
      return;
    }
    if (!files.identity || !files.house || (replacement && (!files.photo || (reason === "lost" && !files.policeReport)))) {
      setMessage("กรุณาแนบหลักฐานและรูปถ่ายที่กำหนดให้ครบถ้วน");
      return;
    }
    draft = application;
    router.push(eServiceHref(module.slug, "payment", { replacement }));
  }

  return (
    <EServiceShell module={module} activeStep="apply" requestNo={module.requestNo}
      breadcrumbs={[
        { label: "หน้าแรก", href: "/home" },
        { label: "งานบริการ", href: "/service" },
        { label: module.title },
      ]}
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

        <section className={`${styles.panel} ${styles.editPanel}`}>
          <div className={styles.formIntro}>
            <h2>แก้ไขชื่อ / ยศ</h2>
            <p>เลือกรายการที่ต้องการแก้ไข แล้วกรอกข้อมูลใหม่ทั้งสองภาษา</p>
          </div>
          <div>
            <div className={styles.editHead} aria-hidden="true">
              <span>ข้อมูล</span><span>ภาษาไทย</span><span>ภาษาอังกฤษ</span>
            </div>
            {edits.map(([id, label, thaiPlaceholder, englishPlaceholder]) => {
              const edit = changes[id] ?? emptyEdit;
              return <div key={id} className={styles.editRow} data-enabled={edit.selected}>
                <label className={styles.choice}>
                  <input type="checkbox" checked={edit.selected} onChange={(event) => updateEdit(id, { selected: event.target.checked })} />
                  {label}
                </label>
                {languages.map((language, index) => {
                  const key = index === 0 ? "thai" : "english";
                  const options = prefixes[index];
                  const field = {
                    className: styles.field,
                    "aria-label": `${label} ${language}`,
                    value: edit[key] || (id === "prefix" ? options[0] : ""),
                    disabled: !edit.selected,
                  };
                  return <label key={language}>
                    <span className={styles.fieldLabel}>{language}</span>
                    {id === "prefix" ? (
                      <select {...field} onChange={(event) => updateEdit(id, { [key]: event.target.value })}>
                        {options.map((prefix) => <option key={prefix}>{prefix}</option>)}
                      </select>
                    ) : (
                      <input {...field} placeholder={index === 0 ? thaiPlaceholder : englishPlaceholder}
                        onChange={(event) => updateEdit(id, { [key]: event.target.value })} />
                    )}
                  </label>;
                })}
              </div>;
            })}
          </div>
        </section>

        <section className={styles.panel}>
          <h2 id="sap22-license">แก้ไขใบอนุญาต</h2>
          <fieldset className={styles.license} aria-labelledby="sap22-license">
            <div>
              <label className={styles.choice}><input type="radio" name="sap22-license" checked={license === "existing"}
                onChange={() => setApplication((current) => ({ ...current, license: "existing" }))} />
                สามารถแก้ไขใบอนุญาตใบเดิมได้
              </label>
              {license === "existing" && <div className={styles.licenseDetail}><MailingInstructions /></div>}
            </div>
            <div>
              <label className={styles.choice}><input type="radio" name="sap22-license" checked={replacement}
                onChange={() => setApplication((current) => ({ ...current, license: "replacement" }))} />
                ไม่สามารถแก้ไขใบอนุญาตได้
              </label>
              {replacement && <div className={styles.licenseDetail}>
                <fieldset className={styles.reasons}>
                  <legend>สาเหตุ</legend>
                  {reasons.map(([id, label]) => <div key={id}>
                    <label className={styles.choice}>
                      <input type="radio" name="sap22-reason" checked={reason === id}
                        onChange={() => setApplication((current) => ({ ...current, reason: id }))} />
                      {label}
                    </label>
                    {reason === id && <div className={styles.licenseDetail}>
                      {id === "lost" ? (
                        <>
                          <div className={styles.narrowUpload}>{uploadField("policeReport", "อัปโหลดหลักฐาน หนังสือแจ้งความต่อพนักงานสอบสวน", "", true)}</div>
                          {!files.policeReport && <p className={styles.warning}>กรุณาอัปโหลดหลักฐาน หนังสือแจ้งความต่อพนักงานสอบสวน มิฉะนั้นจะไม่สามารถดำเนินการคำขอได้</p>}
                        </>
                      ) : (
                        <>
                          {id === "other" && <label className={styles.narrowUpload}>
                            <span className={styles.attachmentTitle}>สาเหตุ<span className={styles.required}>*</span></span>
                            <input className={styles.field} placeholder="ระบุสาเหตุ" required
                              value={otherReason} onChange={(event) => setApplication((current) => ({ ...current, otherReason: event.target.value }))} />
                          </label>}
                          <MailingInstructions />
                        </>
                      )}
                    </div>}
                  </div>)}
                </fieldset>
              </div>}
            </div>
          </fieldset>
        </section>

        {license && <section className={`${styles.panel} ${styles.photoPanel} ${license === "existing" ? styles.mobilePhoto : ""}`}>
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
          <div className={styles.photoUpload}>{uploadField("photo", "อัปโหลดไฟล์รูปถ่าย", "", replacement)}</div>
        </section>}

        <section className={`${styles.panel} ${styles.evidence}`}>
          <h2>แนบหลักฐาน</h2>
          <div className={styles.attachments}>
            {documents.map(([id, label, hint, required]) => <div key={id}>{uploadField(id, label, hint, required)}</div>)}
          </div>
        </section>
        {message && <p role="status" className={styles.notice}>{message}</p>}
      </div>
    </EServiceShell>
  );
}
