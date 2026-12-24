import Link from "next/link";
import { Check } from "lucide-react";
import type { CSSProperties } from "react";
import type { EServiceStep, EServiceStepId } from "./eServiceConfig";
import styles from "./EServiceStepper.module.css";

type Props = {
  steps: EServiceStep[];
  activeStep?: EServiceStepId;
  stepHref?: (step: EServiceStep) => string;
  paddedFirstStep?: boolean;
};

// Fill positions from the four-step mobile design.
const fourStepFill = [24.7, 50, 68.9, 100];

export default function EServiceStepper({ steps, activeStep, stepHref, paddedFirstStep = false }: Props) {
  const page = steps.find((step) => step.id === activeStep);
  if (!page || page.kind === "standalone") return null;

  const mainSteps = steps.filter((step) => step.kind === "main");
  const currentId = page.kind === "subpage" ? page.parentStep : page.id;
  const currentIndex = mainSteps.findIndex((step) => step.id === currentId);
  if (currentIndex < 0) return null;

  const mobileSteps = mainSteps.filter((step) => !step.mobileGroup);
  const mobileId = mainSteps[currentIndex].mobileGroup ?? currentId;
  const mobileIndex = mobileSteps.findIndex((step) => step.id === mobileId);
  const mobileLabel = mobileSteps[mobileIndex].label;
  const fillPositions = mobileSteps.length === 3 && mobileSteps.length !== mainSteps.length
    ? [24.7, 49.4, 100]
    : mobileSteps.length === 4 ? fourStepFill : undefined;
  const progress = mobileSteps[mobileIndex].mobileFillPercent ?? fillPositions?.[mobileIndex] ?? ((mobileIndex + 1) / mobileSteps.length) * 100;

  return (
    <>
    <nav style={{ "--step-count": mainSteps.length } as CSSProperties} className={styles.stepper} aria-label="ขั้นตอนคำขอ">
      {mainSteps.map((step, index) => {
        const number = index + 1;
        const done = index < currentIndex;
        const active = index === currentIndex;
        const circleStyle = done ? styles.stepCircleDone : active ? styles.stepCircleActive : "";
        const href = stepHref?.(step) ?? step.hrefSuffix;
        const attrs = {
          className: styles.stepNode,
          "aria-current": active ? "step" as const : undefined,
          "aria-label": `ขั้นที่ ${number} จาก ${mainSteps.length} ${step.label}`,
        };
        const content = (
          <>
              <span className={`${styles.stepCircle} ${circleStyle}`} aria-hidden="true">
                {done ? <Check size={20} strokeWidth={2.5} /> : active && number === 1 && !paddedFirstStep ? number : String(number).padStart(2, "0")}
              </span>
              <span className={`${styles.stepLabel} ${active ? styles.stepLabelActive : ""}`}>
                {step.label}
              </span>
            </>
        );
        return (
          <div key={step.id} className={styles.stepItem}>
            {href ? <Link href={href} {...attrs}>{content}</Link> : <span {...attrs}>{content}</span>}
            {number < mainSteps.length && (
              <div className={`${styles.stepLine} ${done ? styles.stepLineDone : ""}`} aria-hidden="true" />
            )}
          </div>
        );
      })}
    </nav>
    <div className={styles.mobileProgress} role="progressbar" aria-label={mobileLabel}
      aria-valuenow={mobileIndex + 1} aria-valuemin={0} aria-valuemax={mobileSteps.length}>
      <div><span>{mobileIndex + 1} / {mobileSteps.length}</span> <strong>{mobileLabel}</strong></div>
      <span className={styles.mobileTrack} aria-hidden="true"
        style={{ "--step-fill": `${progress}%` } as CSSProperties} />
    </div>
    </>
  );
}
