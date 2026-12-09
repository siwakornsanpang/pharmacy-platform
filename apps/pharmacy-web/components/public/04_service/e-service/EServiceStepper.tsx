import Link from "next/link";
import { Check } from "lucide-react";
import type { CSSProperties } from "react";
import type { EServiceStep, EServiceStepId } from "./eServiceConfig";
import styles from "./EServiceShell.module.css";

type Props = {
  steps: EServiceStep[];
  activeStep?: EServiceStepId;
  mobileProgress?: "sap-12" | "standard";
  stepHref?: (step: EServiceStep) => string;
};

// Visible lengths in the SAP.12 360px Figma frames, relative to the 328px track.
const sap12MobileFill = [54, 108, 162, 226, 328];

export default function EServiceStepper({ steps, activeStep, mobileProgress, stepHref }: Props) {
  const page = steps.find((step) => step.id === activeStep);
  if (!page || page.kind === "standalone") return null;

  const mainSteps = steps.filter((step) => step.kind === "main");
  const currentId = page.kind === "subpage" ? page.parentStep : page.id;
  const currentIndex = mainSteps.findIndex((step) => step.id === currentId);
  if (currentIndex < 0) return null;

  const progress = mobileProgress === "sap-12"
    ? (sap12MobileFill[currentIndex] ?? 328) / 328
    : (currentIndex + 1) / mainSteps.length;

  return (
    <>
    <nav className={styles.stepper} aria-label="ขั้นตอนคำขอ">
      {mainSteps.map((step, index) => {
        const number = index + 1;
        const done = index < currentIndex;
        const active = index === currentIndex;
        const circleStyle = done ? styles.stepCircleDone : active ? styles.stepCircleActive : "";

        return (
          <div key={step.id} className={styles.stepItem}>
            <Link
              href={stepHref?.(step) ?? step.hrefSuffix}
              className={styles.stepNode}
              aria-current={active ? "step" : undefined}
              aria-label={`ขั้นที่ ${number} จาก ${mainSteps.length} ${step.label}`}
            >
              <span className={`${styles.stepCircle} ${circleStyle}`} aria-hidden="true">
                {done ? <Check size={16} strokeWidth={3} /> : <><span className={styles.regularNumber}>{active ? number : String(number).padStart(2, "0")}</span><span className={styles.paddedNumber}>{String(number).padStart(2, "0")}</span></>}
              </span>
              <span className={`${styles.stepLabel} ThaiFont ${active ? styles.stepLabelActive : ""}`}>
                {step.label}
              </span>
            </Link>
            {number < mainSteps.length && (
              <div className={`${styles.stepLine} ${done ? styles.stepLineDone : ""}`} aria-hidden="true" />
            )}
          </div>
        );
      })}
    </nav>
    {mobileProgress && <div className={styles.mobileProgress} role="progressbar" aria-label={mainSteps[currentIndex].label}
      aria-valuenow={currentIndex + 1} aria-valuemin={0} aria-valuemax={mainSteps.length}>
      <div><span>{currentIndex + 1} / {mainSteps.length}</span> <strong>{mainSteps[currentIndex].label}</strong></div>
      <span className={styles.mobileTrack} aria-hidden="true"
        style={{ "--step-fill": `${progress * 100}%` } as CSSProperties} />
    </div>}
    </>
  );
}
