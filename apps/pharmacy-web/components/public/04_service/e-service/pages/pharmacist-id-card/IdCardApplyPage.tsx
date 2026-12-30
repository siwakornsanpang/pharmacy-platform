"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { CircleX, Upload } from "lucide-react";
import PhotoCropEditor from "../../PhotoCropEditor";
import RequestDialog from "../../RequestDialog";
import EServiceShell from "../../EServiceShell";
import type { EServiceModule } from "../../eServiceConfig";
import { ToastBanner } from "../../modals";
import shell from "../../EServiceShell.module.css";
import styles from "./IdCard.module.css";

const assetBase = "/images/public/service/id-card-";
const systemPortrait = `${assetBase}portrait.png`;
const basePath = "/service/e-service/pharmacist-id-card";
const draftKey = "eservice:pharmacist-id-card:draft";
const reasons = ["บัตรชำรุด", "บัตรสูญหาย", "บัตรหมดอายุ"];
const address = "เลขที่ 123/12 หมู่บ้าน/อาคาร หมู่บ้านแมวป่า ตรอก/ซอย 7 ถนน มิตรภาพ ตำบล ปากช่อง อำเภอ ปากช่อง จังหวัด นครราชสีมา 30130";

function PhotoDialog({ portrait, onClose, onSave }: { portrait: string; onClose: () => void; onSave: (image: string) => void }) {
  const [source, setSource] = useState<"system" | "upload">(portrait === systemPortrait ? "system" : "upload");
  const [uploaded, setUploaded] = useState<File | string>(portrait === systemPortrait ? "" : portrait);
  const [error, setError] = useState("");

  function loadFile(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
      setError("กรุณาเลือกรูป JPG, PNG หรือ WebP ขนาดไม่เกิน 10 MB");
      return;
    }
    setError("");
    setUploaded(file);
  }

  async function savePortrait(file: File) {
    const reader = new FileReader();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    onSave(dataUrl);
  }

  function fileInput(label: string) {
    return <input type="file" aria-label={label} accept="image/jpeg,image/png,image/webp"
      onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        loadFile(file);
      }} />;
  }

  return <RequestDialog title="รูปภาพบนบัตรประจำตัว" className={styles.photoDialog} onClose={onClose}>
    <h2>รูปภาพบนบัตรประจำตัว</h2>
    <fieldset className={styles.photoOptions} aria-label="แหล่งที่มาของรูปภาพ">
      <label><input type="radio" name="photoSource" checked={source === "system"} onChange={() => setSource("system")} /> ใช้รูปในระบบ</label>
      <label><input type="radio" name="photoSource" checked={source === "upload"} onChange={() => setSource("upload")} /> อัปโหลดรูปภาพใหม่</label>
    </fieldset>
    {(source === "system" || !uploaded) && <p className={styles.photoHint}>กรุณาปรับรูปให้พอดีกับกรอบ</p>}
    {source === "system" ? <div className={styles.systemPhoto}>
      <Image unoptimized src={systemPortrait} alt="รูปในระบบ" width={230} height={270} />
    </div> : uploaded ? <PhotoCropEditor initialFile={uploaded} allowWebp onSave={savePortrait} /> : <label className={styles.drop} onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
      event.preventDefault();
      loadFile(event.dataTransfer.files[0]);
    }}>
      {fileInput("เลือกไฟล์รูปภาพ")}
      <Upload size={18} aria-hidden />
      <span>ลากไฟล์มาวางที่นี่ หรือคลิกเพื่อเพิ่มไฟล์</span>
      <small>Maximum : 10 MB (.jpg, .png, .webp)</small>
    </label>}
    {source === "upload" && error && <p className={styles.error} role="alert">{error}</p>}
    {(source === "system" || !uploaded) && <button type="button" className={`${shell.btnPrimary} ${styles.dialogAction}`} onClick={() => onSave(systemPortrait)} disabled={source !== "system"}>บันทึก</button>}
  </RequestDialog>;
}

function CardExample({ portrait }: { portrait: string }) {
  return <figure className={styles.cardExample} aria-label="ตัวอย่างบัตรประจำตัว">
    <div className={styles.cardBand}>
      <div>สภาเภสัชกรรม<br />The Pharmacy Council of Thailand</div>
      <div className={styles.license}>License No.<strong>1234</strong></div>
    </div>
    <Image unoptimized className={styles.crest} src={`${assetBase}crest.png`} alt="" width={85} height={122} />
    <div className={styles.cardName}>ชื่อและนามสกุล　 ภก. สมชาย รักชาติ<br /><span>Name and Last name　 Mr. Somchai Rakchat</span></div>
    <div className={styles.chip} aria-hidden />
    <div className={styles.cardId}>เลขบัตรประจำตัวประชาชน　 1 5021 31549 878<br /><span>Thai National ID</span></div>
    <div className={styles.cardBirth}>เกิดวันที่　　　24 ส.ค. 2513<br /><span>Date of Birth　　　24 Aug. 1970</span></div>
    <div className={styles.cardAddress}>ที่อยู่ {address}</div>
    <div className={styles.cardDates}>
      <div>วันที่ออกบัตร<br /><span>Date of Card Issue</span><br />27 มี.ค. 2569</div>
      <div>วันบัตรหมดอายุ<br /><span>Date of Card Expiry</span><br />26 มี.ค. 2574</div>
    </div>
    <div className={styles.president}>ภก.ปรีชา พันธุ์ติเวช<br />นายกสภาเภสัชกรรม<br />President</div>
    <Image unoptimized className={styles.cardPortrait} src={portrait} alt="รูปบนตัวอย่างบัตร" width={160} height={197} />
    <figcaption className={styles.watermark}>ตัวอย่างบัตร</figcaption>
  </figure>;
}

function Fields({ items, className }: { items: Array<[string, string]>; className: string }) {
  return <dl className={className}>
    {items.map(([label, value], index) => <div key={`${label}-${index}`}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>;
}

export default function IdCardApplyPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [reason, setReason] = useState(reasons[0]);
  const [portrait, setPortrait] = useState(systemPortrait);
  const [dialog, setDialog] = useState<"photo" | "info" | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const draft = JSON.parse(sessionStorage.getItem(draftKey) ?? "{}");
        if (reasons.includes(draft.reason)) setReason(draft.reason);
        if (typeof draft.portrait === "string" && draft.portrait.startsWith("data:image/jpeg;base64,")) setPortrait(draft.portrait);
      } catch { /* A missing or invalid draft leaves the form defaults. */ }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function saveDraft(showNotice = true) {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ reason, portrait }));
      if (showNotice) setNotice("บันทึกแบบร่างสำเร็จ");
      return true;
    } catch {
      setNotice("ไม่สามารถบันทึกแบบร่างได้");
      return false;
    }
  }

  return <EServiceShell module={module} activeStep="apply" requestNo={module.requestNo}
    footerMeta={{ title: module.title }} footerActions={[
      { label: "บันทึกแบบร่าง", variant: "outline", onClick: () => saveDraft() },
      { label: "ต่อไป", variant: "primary", onClick: () => {
        if (saveDraft(false)) router.push(`${basePath}/payment`);
      } },
    ]}>
    <div className={styles.content}>
      <section className={shell.card}>
        <h2>ข้อมูลส่วนตัว</h2>
        <Fields className={styles.personal} items={[
          ["ชื่อภาษาไทย", "ภก. สมชาย รักชาติ"], ["ชื่อภาษาอังกฤษ", "Mr. Somchai Rakchat"],
          ["เลขประจำตัวสภ.", "ภ.1234"], ["เลขบัตรประจำตัวประชาชน", "1 5021 31549 878"],
        ]} />
      </section>
      <section className={shell.card}>
        <h2>สาเหตุการทำบัตรใหม่</h2>
        <div className={styles.reasonGrid}>
          <label>ประเภทคำขอ<input value="ขอทำบัตรใหม่" readOnly /></label>
          <label>สาเหตุ<span className={styles.error}>*</span>
            <select value={reason} onChange={(event) => setReason(event.target.value)}>
              {reasons.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
      </section>
      <section className={`${shell.card} ${styles.previewPanel}`}>
        <h2>ตัวอย่างบัตร</h2>
        <div className={styles.previewGrid} style={{ "--crest-mask": `url("${assetBase}crest-mask.svg")` } as CSSProperties}>
          <CardExample portrait={portrait} />
          <section className={styles.cardData}>
            <h3>ข้อมูลบนบัตร</h3>
            <Fields className={styles.cardFields} items={[
              ["คำนำหน้า", "นาย"], ["ชื่อภาษาไทย", "สมชาย รักชาติ"],
              ["คำนำหน้า", "Mr."], ["ชื่อภาษาอังกฤษ", "Somchai Rakchat"],
              ["เลขประจำตัวประชาชน", "1502131549878"], ["วัน/เดือน/ปีเกิด (พ.ศ.)", "24/08/2513"],
              ["ที่อยู่ตามบัตรประชาชน", address],
            ]} />
          </section>
        </div>
        <div className={styles.actions}>
          <button type="button" className={shell.btnOutline} onClick={() => setDialog("info")}>แก้ไขข้อมูลบนบัตร</button>
          <button type="button" className={shell.btnOutline} onClick={() => setDialog("photo")}>แก้ไขรูปภาพติดบัตร</button>
        </div>
      </section>
    </div>
    {dialog === "info" && <RequestDialog title="ไม่สามารถแก้ไขข้อมูลส่วนตัวได้" className={styles.infoDialog} onClose={() => setDialog(null)}>
      <CircleX size={46} className={styles.error} aria-hidden />
      <h2>ไม่สามารถแก้ไขข้อมูลส่วนตัวได้</h2>
      <p>กรุณายื่น สภ.22 คำขอเปลี่ยนชื่อตัว ชื่อสกุล เพิ่มยศ หรือเพิ่มอภิไธย ให้เรียบร้อยก่อน</p>
      <Link className={shell.btnPrimary} href="/service/e-service/sap-22/apply">ยื่นคำขอ สภ.22</Link>
    </RequestDialog>}
    {dialog === "photo" && <PhotoDialog portrait={portrait} onClose={() => setDialog(null)} onSave={(image) => {
      setPortrait(image);
      setDialog(null);
      setNotice("อัปโหลดรูปภาพสำเร็จ");
    }} />}
    {notice && <div role="status"><ToastBanner message={notice} tone={notice.startsWith("ไม่") ? "warning" : "success"} onDone={() => setNotice("")} /></div>}
  </EServiceShell>;
}
