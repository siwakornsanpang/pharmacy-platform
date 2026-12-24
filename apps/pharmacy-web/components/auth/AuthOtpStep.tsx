"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import styles from "./AuthCardShell.module.css";

export interface AuthOtpStepProps {
  title: string;
  subtitle: React.ReactNode;
  otp: string[];
  onChangeOtp: (next: string[]) => void;
  hasError?: boolean;
  submitLabel: string;
  submitting?: boolean;
  onSubmit: () => void;
  onResend: () => void;
  mockHint?: string;
}

const OTP_LENGTH = 6;
const RESEND_SECONDS = 59;

export function AuthOtpInputs({
  otp,
  onChangeOtp,
  hasError,
  autoFocus,
  readOnly,
  describedBy,
}: Pick<AuthOtpStepProps, "otp" | "onChangeOtp" | "hasError"> & {
  autoFocus?: boolean;
  readOnly?: boolean;
  describedBy?: string;
}) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const handleChange = (index: number, rawValue: string) => {
    const digits = rawValue.replace(/\D/g, "");
    if (!digits) {
      if (rawValue === "") {
        const next = [...otp];
        next[index] = "";
        onChangeOtp(next);
      }
      return;
    }

    if (digits.length > 1) {
      const next = [...otp];
      const start = digits.length >= OTP_LENGTH ? 0 : index;
      for (let i = 0; i < digits.length && start + i < OTP_LENGTH; i += 1) {
        next[start + i] = digits[i];
      }
      onChangeOtp(next);
      const focusIndex = Math.min(start + digits.length, OTP_LENGTH - 1);
      inputRefs.current[focusIndex]?.focus();
      return;
    }

    const next = [...otp];
    next[index] = digits;
    onChangeOtp(next);
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    // Replacing a filled digit with the same number does not fire onChange.
    if (!readOnly && otp[index] && /^[0-9]$/.test(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      handleChange(index, event.key);
      return;
    }
    if (event.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (index: number, event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    if (readOnly) return;
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) {
      return;
    }
    const next = [...otp];
    const start = pasted.length >= OTP_LENGTH ? 0 : index;
    for (let i = 0; i < pasted.length && start + i < OTP_LENGTH; i += 1) {
      next[start + i] = pasted[i];
    }
    onChangeOtp(next);
    const focusIndex = Math.min(start + pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  return (
    <div className={styles.otpInputs}>
      {Array.from({ length: OTP_LENGTH }, (_, index) => (
        <input
          key={index}
          autoFocus={autoFocus && index === 0}
          readOnly={readOnly}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          onFocus={(event) => event.currentTarget.select()}
          id={`otp-${index}`}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={1}
          aria-label={`รหัส OTP หลักที่ ${index + 1}`}
          value={otp[index] ?? ""}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={(event) => handlePaste(index, event)}
          className={`${styles.otpInput} ${hasError ? styles.otpInputError : ""}`}
        />
      ))}
    </div>
  );
}

export default function AuthOtpStep({
  title,
  subtitle,
  otp,
  onChangeOtp,
  hasError = false,
  submitLabel,
  submitting = false,
  onSubmit,
  onResend,
  mockHint,
}: AuthOtpStepProps) {
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  useEffect(() => {
    if (secondsLeft <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const handleResend = () => {
    setSecondsLeft(RESEND_SECONDS);
    onResend();
  };

  const formattedCountdown = `0:${String(secondsLeft).padStart(2, "0")}`;

  return (
    <div className={styles.contentBody}>
      <div className={styles.headingBlock}>
        <h1 className={styles.title}>{title}</h1>
        <div className={styles.subtitle}>{subtitle}</div>
      </div>

      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <div className={styles.fields}>
          <div className={styles.otpBlock}>
            <AuthOtpInputs otp={otp} onChangeOtp={onChangeOtp} hasError={hasError} />

            <div className={styles.otpMetaRow}>
              <span className={styles.otpCountdown}>ส่งอีกครั้งได้ใน {formattedCountdown}</span>
              <button type="button" onClick={handleResend} className={styles.inlineActionLink}>
                <RotateCw size={16} aria-hidden="true" />
                <span>ส่ง OTP อีกครั้ง</span>
              </button>
            </div>
          </div>

          {mockHint ? <div className={styles.mockHint}>{mockHint}</div> : null}
        </div>

        <div className={styles.footerArea}>
          <button type="submit" disabled={submitting} className={styles.primaryBtn}>
            {submitting ? "กำลังตรวจสอบ..." : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
