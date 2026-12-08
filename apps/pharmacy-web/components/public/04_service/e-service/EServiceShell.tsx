"use client";

import Link from "next/link";
import type { EServiceModule, EServiceStepId } from "./eServiceConfig";
import EServiceStepper from "./EServiceStepper";
import styles from "./EServiceShell.module.css";

type FooterAction = {
  label: string;
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "outline";
  disabled?: boolean;
};

type Props = {
  module: EServiceModule;
  activeStep?: EServiceStepId;
  requestNo?: string;
  breadcrumbs?: { label: string; href?: string }[];
  showStepper?: boolean;
  footerMeta?: { title: string; subtitle?: string };
  footerActions?: FooterAction[];
  children: React.ReactNode;
};

export default function EServiceShell({
  module,
  activeStep,
  requestNo,
  breadcrumbs,
  showStepper = true,
  footerMeta,
  footerActions,
  children,
}: Props) {
  const crumbs = breadcrumbs ?? [
    { label: "หน้าแรก", href: "/home" },
    { label: "งานบริการ", href: "/service" },
    { label: module.shortTitle },
  ];

  return (
    <div className={styles.page}>
      <nav className={`${styles.breadcrumb} ThaiFont`} aria-label="breadcrumb">
        {crumbs.map((crumb, i) => (
          <span key={`${crumb.label}-${i}`} style={{ display: "contents" }}>
            {i > 0 && <span className={styles.crumbSep}>›</span>}
            {crumb.href ? (
              <Link href={crumb.href}>{crumb.label}</Link>
            ) : (
              <span className={styles.crumbActive}>{crumb.label}</span>
            )}
          </span>
        ))}
      </nav>

      <header className={styles.titleBand}>
        <div className={styles.titleInner}>
          <h1 className={`${styles.title} ThaiFont`}>{module.title}</h1>
          {requestNo && (
            <div className={`${styles.requestNo} ThaiFont`}>
              หมายเลขคำขอ {requestNo}
            </div>
          )}
        </div>
      </header>

      <div className={styles.body}>
        {showStepper && <EServiceStepper steps={module.steps} activeStep={activeStep} />}
        {children}
      </div>

      {(footerMeta || footerActions) && (
        <div className={styles.footerBar}>
          <div className={styles.footerInner}>
            <div className={`${styles.footerMeta} ThaiFont`}>
              {footerMeta && (
                <>
                  <strong>{footerMeta.title}</strong>
                  {footerMeta.subtitle && <span>{footerMeta.subtitle}</span>}
                </>
              )}
            </div>
            <div className={styles.footerActions}>
              {footerActions?.map((action) => {
                const cls =
                  action.variant === "primary"
                    ? styles.btnPrimary
                    : action.variant === "outline"
                      ? styles.btnOutline
                      : styles.btnGhost;
                if (action.href && !action.disabled) {
                  return (
                    <Link
                      key={action.label}
                      href={action.href}
                      className={`${cls} ThaiFont`}
                    >
                      {action.label}
                    </Link>
                  );
                }
                return (
                  <button
                    key={action.label}
                    type="button"
                    className={`${cls} ThaiFont`}
                    onClick={action.onClick}
                    disabled={action.disabled}
                    aria-disabled={action.disabled || undefined}
                  >
                    {action.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
