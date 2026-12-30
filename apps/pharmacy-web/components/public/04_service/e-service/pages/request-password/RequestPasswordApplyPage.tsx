"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import DatePicker from "@/components/ui/DatePicker";
import { isValidEmail, isValidPhone } from "@/components/auth/mockAuthData";
import EServiceShell from "../../EServiceShell";
import EsCheckbox from "../../EsCheckbox";
import FileUploadField, { UploadSingle } from "../../FileUploadField";
import RequestDialog from "../../RequestDialog";
import { type EServiceModule } from "../../eServiceConfig";
import styles from "../Sap22ApplyPage.module.css";
import local from "./RequestPassword.module.css";

const TITLE_OPTIONS = ["ภก", "ภญ", "นาย", "นาง", "นางสาว"] as const;

export default function RequestPasswordApplyPage({ module }: { module: EServiceModule }) {
  const [titleTh, setTitleTh] = useState<string>("ภก");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [citizenId, setCitizenId] = useState("");
  const [passportNo, setPassportNo] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [licenseNo, setLicenseNo] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [university, setUniversity] = useState("");
  const [evidenceFile, setEvidenceFile] = useState<File | undefined>();
  const [acceptedPdpa, setAcceptedPdpa] = useState(false);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleUpload(file?: File) {
    if (!file) return;
    if (!/\.pdf$/i.test(file.name) || file.size > 10 * 1024 * 1024 || file.size === 0) {
      setMessage("กรุณาเลือกไฟล์ PDF ขนาดไม่เกิน 10 MB");
      return;
    }
    setEvidenceFile(file);
    setMessage("");
  }

  function handleSubmit() {
    if (!licenseNo.trim() || !newEmail.trim() || !phone.trim() || !university.trim()) {
      setMessage("กรุณากรอกข้อมูลที่มีเครื่องหมาย * ให้ครบถ้วน");
      return;
    }
    if (citizenId.trim() && !/^\d{13}$/.test(citizenId.replace(/[\s-]/g, ""))) {
      setMessage("กรุณากรอกเลขประจำตัวประชาชนเป็นตัวเลข 13 หลัก");
      return;
    }
    if (!isValidEmail(newEmail)) {
      setMessage("กรุณากรอกอีเมลใหม่ให้ถูกต้อง");
      return;
    }
    if (!isValidPhone(phone)) {
      setMessage("กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง");
      return;
    }
    if (!evidenceFile) {
      setMessage("กรุณาแนบสำเนาบัตรประจำตัวประชาชน / พาสปอร์ต");
      return;
    }
    if (!acceptedPdpa) {
      setMessage("กรุณายอมรับนโยบายการรักษาข้อมูลส่วนบุคคล");
      return;
    }
    setMessage("");
    setSubmitted(true);
  }

  return (
    <EServiceShell
      module={module}
      activeStep="apply"
      showStepper={false}
      breadcrumbs={[
        { label: "หน้าแรก", href: "/home" },
        { label: "งานบริการ", href: "/service" },
        { label: "ขอรับรหัสผ่านใหม่" },
      ]}
      footerMeta={{ title: "ขอรับรหัสผ่านใหม่" }}
      footerActions={[{ label: "ยืนยัน", variant: "primary", onClick: handleSubmit }]}
    >
      <div className={styles.form}>
        <section className={styles.panel}>
          <h2>ข้อมูลสมาชิก</h2>
          <div className={local.grid}>
            <div className={local.fieldGroup}>
              <label htmlFor="rp-title-th" className={local.label}>
                คำนำหน้าภาษาไทย
              </label>
              <select
                id="rp-title-th"
                className={`${styles.field} ${local.fieldInput}`}
                value={titleTh}
                onChange={(event) => setTitleTh(event.target.value)}
              >
                {TITLE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className={local.fieldGroup}>
              <label htmlFor="rp-first-name" className={local.label}>
                ชื่อภาษาไทย
              </label>
              <input
                id="rp-first-name"
                type="text"
                className={`${styles.field} ${local.fieldInput}`}
                placeholder="สมชาย"
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
              />
            </div>

            <div className={local.fieldGroup}>
              <label htmlFor="rp-last-name" className={local.label}>
                นามสกุลภาษาไทย
              </label>
              <input
                id="rp-last-name"
                type="text"
                className={`${styles.field} ${local.fieldInput}`}
                placeholder="รักชาติ"
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
              />
            </div>

            <div className={local.fieldGroup}>
              <label htmlFor="rp-citizen-id" className={local.label}>
                เลขประจำตัวประชาชน
              </label>
              <input
                id="rp-citizen-id"
                type="text"
                inputMode="numeric"
                className={`${styles.field} ${local.fieldInput}`}
                placeholder="1502131549878"
                value={citizenId}
                onChange={(event) => setCitizenId(event.target.value)}
              />
            </div>

            <div className={local.fieldGroup}>
              <label htmlFor="rp-passport-no" className={local.label}>
                เลขพาสปอร์ต
              </label>
              <input
                id="rp-passport-no"
                type="text"
                className={`${styles.field} ${local.fieldInput}`}
                placeholder="กรอกเลขพาสปอร์ต"
                value={passportNo}
                onChange={(event) => setPassportNo(event.target.value)}
              />
            </div>

            <div className={`${local.fieldGroup} ${local.dateWrap}`}>
              <label htmlFor="rp-birth-date" className={local.label}>
                วัน/เดือน/ปีเกิด (พ.ศ.)
              </label>
              <DatePicker
                id="rp-birth-date"
                label="วัน/เดือน/ปีเกิด (พ.ศ.)"
                value={birthDate}
                onChange={setBirthDate}
                placeholder="--/--/----"
              />
            </div>

            <div className={local.fieldGroup}>
              <label htmlFor="rp-license-no" className={local.label}>
                เลขที่ใบอนุญาตฯ <span className={styles.required}>*</span>
              </label>
              <input
                id="rp-license-no"
                type="text"
                className={`${styles.field} ${local.fieldInput}`}
                placeholder="กรุณาระบุเลขที่ใบอนุญาต"
                value={licenseNo}
                onChange={(event) => setLicenseNo(event.target.value)}
                required
              />
            </div>

            <div className={local.fieldGroup}>
              <label htmlFor="rp-new-email" className={local.label}>
                อีเมลใหม่ <span className={styles.required}>*</span>
              </label>
              <input
                id="rp-new-email"
                type="email"
                className={`${styles.field} ${local.fieldInput}`}
                placeholder="กรุณาระบุอีเมลใหม่"
                value={newEmail}
                onChange={(event) => setNewEmail(event.target.value)}
                required
              />
            </div>

            <div className={local.fieldGroup}>
              <label htmlFor="rp-phone" className={local.label}>
                เบอร์โทรศัพท์ <span className={styles.required}>*</span>
              </label>
              <input
                id="rp-phone"
                type="tel"
                className={`${styles.field} ${local.fieldInput}`}
                placeholder="กรุณาระบุเบอร์โทรศัพท์"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
              />
            </div>

            <div className={`${local.fieldGroup} ${local.spanTwo}`}>
              <label htmlFor="rp-university" className={local.label}>
                สำเร็จการศึกษาจากสถาบันการศึกษา<span className={styles.required}>*</span>
              </label>
              <input
                id="rp-university"
                type="text"
                className={`${styles.field} ${local.fieldInput}`}
                placeholder="คณะเภสัชศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย"
                value={university}
                onChange={(event) => setUniversity(event.target.value)}
                required
              />
            </div>
          </div>
        </section>

        <section className={`${styles.panel} ${local.evidencePanel}`}>
          <h2>แนบหลักฐาน</h2>
          <UploadSingle>
            <FileUploadField
              label="สำเนาบัตรประจำตัวประชาชน / พาสปอร์ต"
              required
              accept=".pdf"
              acceptLabel=".pdf"
              fileName={evidenceFile?.name}
              onFile={handleUpload}
              onRemove={() => setEvidenceFile(undefined)}
            />
          </UploadSingle>
        </section>

        <div className={local.pdpaRow}>
          <EsCheckbox
            id="rp-pdpa"
            checked={acceptedPdpa}
            onChange={() => setAcceptedPdpa((value) => !value)}
            aria-label="รับทราบนโยบายการรักษาข้อมูลส่วนบุคคล"
          />
          <label htmlFor="rp-pdpa" className={local.pdpaText}>
            ข้าพเจ้าได้รับทราบว่าการเก็บ รวบรวม ใช้ และเปิดเผยข้อมูลส่วนบุคคลที่ทางสภาเภสัชกรรมได้ดำเนินการนั้น มีวัตถุประสงค์เพื่อใช้ในการบริการสมาชิกได้ในทุกขั้นตอน โดยสภาเภสัชกรรมมีนโยบายการรักษาข้อมูลส่วนบุคคลตามกฎหมายที่เกี่ยวข้อง ศึกษารายละเอียดเพิ่มเติม{" "}
            <a href="https://bit.ly/3y3HwVL" target="_blank" rel="noopener noreferrer">
              ได้ที่นี่
            </a>
          </label>
        </div>

        {message && (
          <p role="status" className={local.notice}>
            {message}
          </p>
        )}
      </div>

      {submitted && (
        <RequestDialog
          title="ส่งคำขอรับรหัสผ่านใหม่เรียบร้อยแล้ว"
          className={local.confirmDialog}
          onClose={() => setSubmitted(false)}
        >
          <CheckCircle2 size={48} className={local.confirmIcon} aria-hidden />
          <h2>ส่งคำขอรับรหัสผ่านใหม่เรียบร้อยแล้ว</h2>
          <p className={local.confirmText}>
            สภาเภสัชกรรมได้รับคำขอของท่านแล้ว เจ้าหน้าที่จะตรวจสอบหลักฐานที่แนบมาและส่งรหัสผ่านชั่วคราวไปยังอีเมล{" "}
            <strong>{newEmail.trim()}</strong>
          </p>
          <div className={local.confirmActions}>
            <Link href="/login" className={local.confirmLink}>
              กลับหน้าเข้าสู่ระบบ
            </Link>
          </div>
        </RequestDialog>
      )}
    </EServiceShell>
  );
}
