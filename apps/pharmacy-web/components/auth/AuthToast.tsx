"use client";

import { Check, X } from "lucide-react";
import styles from "./AuthCardShell.module.css";

export interface AuthToastProps {
  type: "error" | "success";
  message: string;
  onClose: () => void;
}

export default function AuthToast({ type, message, onClose }: AuthToastProps) {
  const isError = type === "error";

  return (
    <div className={styles.toastContainer}>
      <div
        role="alert"
        className={`${styles.toast} ${isError ? styles.toastError : styles.toastSuccess}`}
      >
        <span
          aria-hidden="true"
          className={`${styles.toastBadge} ${
            isError ? styles.toastBadgeError : styles.toastBadgeSuccess
          }`}
        >
          {isError ? <X size={16} strokeWidth={2.5} /> : <Check size={16} strokeWidth={2.5} />}
        </span>
        <p className={styles.toastMessage}>{message}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดการแจ้งเตือน"
          className={styles.toastCloseBtn}
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
