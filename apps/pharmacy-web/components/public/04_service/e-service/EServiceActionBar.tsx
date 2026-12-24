"use client";

import Link from "next/link";
import styles from "./EServiceActionBar.module.css";

type Action = {
  label: string;
  href?: string;
  onClick?: () => void;
  submitForm?: string;
  variant?: "primary" | "ghost" | "outline";
  disabled?: boolean;
  desktopOnly?: boolean;
};

export type EServiceActionBarProps = {
  meta?: { live?: boolean; title: string; subtitle?: string };
  actions?: Action[];
  mobileOnly?: boolean;
};

export default function EServiceActionBar({ meta, actions, mobileOnly }: EServiceActionBarProps) {
  return (
    <div role="group" aria-label="การดำเนินการคำขอ" className={styles.bar} data-mobile-only={mobileOnly || undefined}>
      <div className={styles.inner}>
        {meta && <div className={styles.meta} aria-live={meta.live ? "polite" : undefined}>
          <strong title={meta.title}>{meta.title}</strong>
          {meta.subtitle && <span>{meta.subtitle}</span>}
        </div>}
        {Boolean(actions?.length) && <div className={styles.actions}>
          {actions?.map(({ label, href, onClick, submitForm, variant, disabled, desktopOnly }) => {
            const props = { className: styles.action, "data-primary": variant === "primary" || undefined, "data-desktop-only": desktopOnly || undefined };
            return href && !disabled
              ? <Link key={label} href={href} {...props}>{label}</Link>
              : <button key={label} type={submitForm ? "submit" : "button"} form={submitForm} disabled={disabled} onClick={onClick} {...props}>{label}</button>;
          })}
        </div>}
      </div>
    </div>
  );
}
