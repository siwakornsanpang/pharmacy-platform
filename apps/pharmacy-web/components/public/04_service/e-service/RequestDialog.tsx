"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import styles from "./pages/pharmacist-id-card/IdCard.module.css";

export default function RequestDialog({ title, onClose, className, children, hideClose }: {
  title: string;
  onClose: () => void;
  className?: string;
  hideClose?: boolean;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return <dialog ref={dialog} aria-label={title} className={`${styles.dialog} ${className ?? ""}`}
    onCancel={(event) => { event.preventDefault(); onClose(); }}>
    {!hideClose && <button type="button" className={styles.close} aria-label="ปิด" onClick={onClose}><X size={24} /></button>}
    {children}
  </dialog>;
}
