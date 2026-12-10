"use client";

import Link from "next/link";
import Image from "next/image";
import { eServiceHref, type EServiceModule, type EServiceStepId } from "./eServiceConfig";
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
  showTitle?: boolean;
  footerMeta?: { title: string; subtitle?: string };
  footerActions?: FooterAction[];
  replacement?: boolean;
  pickup?: boolean;
  mobileFooterOnly?: boolean;
  children: React.ReactNode;
};

export default function EServiceShell({
  module,
  activeStep,
  requestNo,
  breadcrumbs,
  showStepper = true,
  showTitle = true,
  footerMeta,
  footerActions,
  replacement = false,
  pickup = false,
  mobileFooterOnly = false,
  children,
}: Props) {
  const crumbs = breadcrumbs ?? [
    { label: "หน้าแรก", href: "/home" },
    { label: "งานบริการ", href: "/service" },
    { label: module.shortTitle },
  ];
  const isSap12 = module.slug === "sap-12";
  const compact = module.compactMobile;
  const showFormCode = module.title.startsWith(module.formCode + " ");
  const current = module.steps.find((step) => step.id === activeStep);
  const mainSteps = module.steps.filter((step) => step.kind === "main");
  const index = mainSteps.findIndex((step) => step.id === (current?.kind === "subpage" ? current.parentStep : current?.id));
  const stepHref = (step: EServiceStepId) => eServiceHref(module.slug, step, { replacement, pickup });
  const backHref = activeStep === "payment-status" ? stepHref("payment")
    : index > 0 ? stepHref(mainSteps[index - 1].id) : "/service";

  return (
    <div className={styles.page} data-service={module.slug} data-mobile-request={["sap-78", "sap-19", "sap-70-1", "sap-21", "sap-22", "sap-33", "sap-79", "sap-28", "sap-46"].includes(module.slug) || undefined} data-step={activeStep} data-compact-flow={compact || undefined}>
      {compact && <link rel="stylesheet" href="/fonts/id-card/faces.css" precedence="default" />}
      {compact && <Link href={backHref} className={styles.mobileBack}>
        <Image unoptimized src="/images/public/service/sap12-mobile-back.svg" width={24} height={24} alt="" />
        กลับ
      </Link>}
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

      {showTitle && <header className={styles.titleBand}>
        <div className={styles.titleInner}>
          <h1 className={`${styles.title} ThaiFont`}>
            {showFormCode && <span className={styles.formCode}>{module.formCode} </span>}
            {showFormCode ? module.title.slice(module.formCode.length + 1) : module.title}
          </h1>
          {requestNo && (
            <div className={`${styles.requestNo} ThaiFont`}>
              หมายเลขคำขอ {requestNo}
            </div>
          )}
        </div>
      </header>}

      <div className={styles.body}>
        {showStepper && <EServiceStepper
          steps={module.steps}
          activeStep={activeStep}
          mobileProgress={compact ? (isSap12 ? "sap-12" : "standard") : undefined}
          stepHref={replacement || pickup ? (step) => stepHref(step.id) : undefined}
        />}
        {children}
      </div>

      {(footerMeta || footerActions) && (
        <div className={`${styles.footerBar} ${mobileFooterOnly ? styles.mobileOnlyFooter : ""}`}>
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
