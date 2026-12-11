"use client";

import { TriangleAlert } from "lucide-react";
import RequestDialog from "../../RequestDialog";
import shell from "../../EServiceShell.module.css";
import { TRANSFER_FEE } from "./sap29Data";
import styles from "./Sap29.module.css";

export default function Sap29TransferWarning({ onCancel, onConfirm, disabled, title = "หน่วยกิตที่โอนยังไม่ครบตามเกณฑ์" }: {
  onCancel: () => void;
  onConfirm: () => void;
  disabled?: boolean;
  title?: string;
}) {
  return <RequestDialog title={title} className={styles.warning} onClose={onCancel} hideClose>
    <TriangleAlert size={48} strokeWidth={1.5} className={styles.warningIcon} aria-hidden />
    <h2>{title}</h2>
    <div className={styles.warningCopy}>
      หากยืนยันรายการนี้
      <ul>
        <li>มีค่าบริการ {TRANSFER_FEE} บาทต่อครั้ง</li>
        <li>ค่าบริการที่ชำระแล้ว <span className={styles.negative}>ไม่สามารถเรียกคืนได้</span></li>
        <li>หากหน่วยกิตยังไม่ครบตามเกณฑ์ <br />อาจต้องโอนเพิ่มเติมและชำระค่าบริการอีกครั้ง</li>
      </ul>
      ต้องการยืนยันการโอนหน่วยกิตหรือไม่?
    </div>
    <div className={styles.dialogActions}>
      <button type="button" className={shell.btnOutline} onClick={onCancel}>ยกเลิก</button>
      <button type="button" className={shell.btnPrimary} onClick={onConfirm} disabled={disabled}>ยืนยันการโอน</button>
    </div>
  </RequestDialog>;
}
