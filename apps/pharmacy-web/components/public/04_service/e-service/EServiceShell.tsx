"use client";

import Link from "next/link";
import Image from "next/image";
import { eServiceHref, type EServiceModule, type EServiceStepId } from "./eServiceConfig";
import EServiceActionBar, { type EServiceActionBarProps } from "./EServiceActionBar";
import EServiceStepper from "./EServiceStepper";
import styles from "./EServiceShell.module.css";

type Props = {
  module: EServiceModule;
  activeStep?: EServiceStepId;
  requestNo?: string;
  breadcrumbs?: { label: string; href?: string }[];
  showStepper?: boolean;
  showTitle?: boolean;
  titleMeta?: React.ReactNode;
  footerMeta?: EServiceActionBarProps["meta"];
  footerActions?: EServiceActionBarProps["actions"];
  replacement?: boolean;
  pickup?: boolean;
  mobileFooterOnly?: boolean;
  mobileBackHref?: string;
  children: React.ReactNode;
};

export default function EServiceShell({
  module,
  activeStep,
  requestNo,
  breadcrumbs,
  showStepper = true,
  showTitle = true,
  titleMeta,
  footerMeta,
  footerActions,
  replacement = false,
  pickup = false,
  mobileFooterOnly = false,
  mobileBackHref,
  children,
}: Props) {
  const crumbs = breadcrumbs ?? [
    { label: "หน้าแรก", href: "/home" },
    { label: "งานบริการ", href: "/service" },
    { label: module.slug === "sap-12" || module.slug === "sap-17-1" ? module.title : module.shortTitle },
  ];
  const compact = module.compactMobile;
  const showFormCode = module.title.startsWith(module.formCode + " ");
  const current = module.steps.find((step) => step.id === activeStep);
  const mainSteps = module.steps.filter((step) => step.kind === "main");
  const index = mainSteps.findIndex((step) => step.id === (current?.kind === "subpage" ? current.parentStep : current?.id));
  const alternateRequestNo = module.slug === "sap-23" && requestNo !== module.requestNo ? requestNo : undefined;
  const stepHref = (step: EServiceStepId) => eServiceHref(module.slug, step, {
    replacement,
    pickup,
    requestNo: step === "detail" || step === "delivery" ? alternateRequestNo : undefined,
  });
  const backHref = activeStep === "payment-status" ? stepHref("payment")
    : index > 0 ? stepHref(mainSteps[index - 1].id) : "/service";

  return (
    <div
      className={`${styles.page} ${styles.referenceFlow}`}
      data-action-bar={footerMeta || footerActions ? (mobileFooterOnly ? "mobile" : "all") : undefined}
      data-service={module.slug}
      data-mobile-request={compact || undefined}
      data-step={activeStep}
      data-compact-flow={compact || undefined}
    >
      {compact && <Link href={mobileBackHref ?? backHref} className={styles.mobileBack}>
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
          {titleMeta}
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
          paddedFirstStep={module.slug === "sap-29"}
          stepHref={replacement || pickup || alternateRequestNo ? (step) => stepHref(step.id) : undefined}
        />}
        {children}
      </div>

      {(footerMeta || footerActions) && <EServiceActionBar meta={footerMeta} actions={footerActions} mobileOnly={mobileFooterOnly} />}
    </div>
  );
}
