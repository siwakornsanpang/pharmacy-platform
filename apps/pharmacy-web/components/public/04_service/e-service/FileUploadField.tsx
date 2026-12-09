"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { Trash2, X } from "lucide-react";
import styles from "./FileUploadField.module.css";

/** กริด 2 คอลัมน์ (มือถือ 1 คอลัมน์) ของช่องแนบไฟล์ */
export function UploadGrid({ children }: { children: ReactNode }) {
  return <div className={styles.grid}>{children}</div>;
}

/** ช่องแนบไฟล์ที่วางเดี่ยว ๆ ให้กว้างเท่า 1 คอลัมน์ของ UploadGrid */
export function UploadSingle({ children }: { children: ReactNode }) {
  return <div className={styles.single}>{children}</div>;
}

type Props = {
  /** ชื่อช่องสำหรับ screen reader และ input */
  label: string;
  /** หัวข้อที่แสดง ถ้าต่างจาก label */
  title?: ReactNode;
  hint?: string;
  hintId?: string;
  /** เนื้อหาเพิ่มใต้หัวข้อ เช่น ลิงก์ดาวน์โหลดแบบฟอร์ม */
  extra?: ReactNode;
  required?: boolean;
  /** ชื่อไฟล์ที่แนบแล้ว */
  fileName?: string;
  /** ไฟล์รูป (.jpg/.png) ที่จะแสดงตัวอย่างแทนชื่อไฟล์ ใช้กับช่องรูปถ่าย */
  previewFile?: File;
  showDesktopPreview?: boolean;
  accept?: string;
  acceptLabel?: string;
  onFile?: (file?: File) => void;
  onRemove?: () => void;
};

export default function FileUploadField({
  label,
  title,
  hint,
  hintId,
  extra,
  required = false,
  fileName,
  previewFile,
  showDesktopPreview = false,
  accept = ".pdf",
  acceptLabel = ".pdf",
  onFile,
  onRemove,
}: Props) {
  const [over, setOver] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!previewFile || !/\.(jpe?g|png)$/i.test(previewFile.name)) return;
    const url = URL.createObjectURL(previewFile);
    const frame = requestAnimationFrame(() => setPreviewUrl(url));
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(url);
      setPreviewUrl("");
    };
  }, [previewFile]);

  let slot: ReactNode;
  if (fileName) {
    slot = (
      <>
        <div className={`${styles.slot} ${styles.file} ${previewUrl ? styles.desktopOnly : ""}`} hidden={Boolean(previewUrl && showDesktopPreview)}>
          <span className={styles.fileName} title={fileName}>{fileName}</span>
          {onRemove && (
            <button type="button" className={styles.remove} aria-label={`ลบไฟล์ ${label}`} onClick={onRemove}>
              <X size={20} aria-hidden />
            </button>
          )}
        </div>
        {previewUrl && (
          <div className={styles.preview} data-desktop={showDesktopPreview || undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="รูปถ่ายที่เลือก" />
            {onRemove && (
              <button type="button" className={styles.remove} aria-label={`ลบรูป ${label}`} onClick={onRemove}>
                {showDesktopPreview ? (
                  <Image unoptimized src="/images/public/service/sap22-mobile-photo-delete.svg" width={18.458} height={19.9997} alt="" />
                ) : <Trash2 size={18} aria-hidden />}
              </button>
            )}
          </div>
        )}
      </>
    );
  } else {
    slot = (
      <label
        className={`${styles.slot} ${styles.drop}`}
        data-over={over || undefined}
        onDragOver={(event) => { event.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          onFile?.(event.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          aria-label={label}
          aria-describedby={hint ? hintId : undefined}
          aria-required={required || undefined}
          accept={accept}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            onFile?.(file);
          }}
        />
        <Image unoptimized src="/images/public/service/id-card-upload.svg" width={16} height={16} alt="" />
        <span>ลากไฟล์มาวางที่นี่ หรือคลิกเพื่อเพิ่มไฟล์</span>
        <small>Maximum : 10 MB ({acceptLabel})</small>
      </label>
    );
  }

  return (
    <div className={styles.field}>
      <div className={styles.head}>
        <span className={styles.title}>
          {title ?? label}
          {required && <span className={styles.required}>*</span>}
        </span>
        {hint && <span id={hintId} className={styles.hint}>{hint}</span>}
        {extra}
      </div>
      {slot}
    </div>
  );
}
