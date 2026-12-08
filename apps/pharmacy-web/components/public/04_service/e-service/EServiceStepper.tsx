import Link from "next/link";
import { Check } from "lucide-react";
import type { EServiceStep, EServiceStepId } from "./eServiceConfig";
import styles from "./EServiceShell.module.css";

type Props = {
  steps: EServiceStep[];
  activeStep?: EServiceStepId;
};

export default function EServiceStepper({ steps, activeStep }: Props) {
  const page = steps.find((step) => step.id === activeStep);
  if (!page || page.kind === "standalone") return null;

  const mainSteps = steps.filter((step) => step.kind === "main");
  const currentId = page.kind === "subpage" ? page.parentStep : page.id;
  const currentIndex = mainSteps.findIndex((step) => step.id === currentId);
  if (currentIndex < 0) return null;

  return (
    <nav className={styles.stepper} aria-label="ขั้นตอนคำขอ">
      {mainSteps.map((step, index) => {
        const number = index + 1;
        const done = index < currentIndex;
        const active = index === currentIndex;
        const circleStyle = done ? styles.stepCircleDone : active ? styles.stepCircleActive : "";

        return (
          <div key={step.id} className={styles.stepItem}>
            <Link
              href={step.hrefSuffix}
              className={styles.stepNode}
              aria-current={active ? "step" : undefined}
              aria-label={`ขั้นที่ ${number} จาก ${mainSteps.length} ${step.label}`}
            >
              <span className={`${styles.stepCircle} ${circleStyle}`} aria-hidden="true">
                {done ? <Check size={16} strokeWidth={3} /> : active ? number : String(number).padStart(2, "0")}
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
  );
}
