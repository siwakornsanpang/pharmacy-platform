"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, EyeOff, KeyRound } from "lucide-react";
import AuthCardShell from "@/components/auth/AuthCardShell";
import AuthOtpStep from "@/components/auth/AuthOtpStep";
import styles from "@/components/auth/AuthCardShell.module.css";
import { maskEmail, MOCK_OTP } from "@/components/auth/mockAuthData";

type ForgotPasswordStep = 1 | 2 | 3 | "done";

const INITIAL_OTP = ["", "", "", "", "", ""];

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<ForgotPasswordStep>(1);
  const [identifier, setIdentifier] = useState("");
  const [identifierError, setIdentifierError] = useState("");

  const [otp, setOtp] = useState<string[]>(INITIAL_OTP);
  const [otpError, setOtpError] = useState(false);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [toast, setToast] = useState<{ type: "error" | "success"; message: string } | null>(
    null
  );

  useEffect(() => {
    if (step !== 2) {
      return;
    }
    const timer = window.setTimeout(() => {
      document.getElementById("otp-0")?.focus();
    }, 50);
    return () => window.clearTimeout(timer);
  }, [step]);

  const handleBack = () => {
    setToast(null);
    setIdentifierError("");
    setOtpError(false);

    if (step === 2) {
      setStep(1);
    } else if (step === 3) {
      setStep(2);
    }
  };

  const handleStep1Submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!identifier.trim()) {
      setIdentifierError("กรุณากรอกอีเมลหรือเลขที่ใบอนุญาต");
      return;
    }

    setIdentifierError("");
    setToast(null);
    setOtp(INITIAL_OTP);
    setOtpError(false);
    setStep(2);
  };

  const handleStep2Submit = () => {
    if (otp.join("") !== MOCK_OTP) {
      setOtpError(true);
      setToast({ type: "error", message: "OTP ไม่ถูกต้อง" });
      return;
    }

    setOtpError(false);
    setToast(null);
    setStep(3);
  };

  const handleStep3Submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!password.trim() || password !== confirmPassword) {
      setToast({
        type: "error",
        message: "รหัสผ่านไม่ตรงกัน กรุณาตรวจสอบอีกครั้ง",
      });
      return;
    }

    setStep("done");
    setToast({ type: "success", message: "ตั้งรหัสผ่านใหม่สำเร็จ" });
  };

  const displayEmail = identifier.includes("@")
    ? maskEmail(identifier)
    : "som***@gmail.com";

  return (
    <AuthCardShell
      backHref={step === 1 || step === "done" ? "/login" : undefined}
      onBack={step === 2 || step === 3 ? handleBack : undefined}
      toast={toast}
      onCloseToast={() => setToast(null)}
    >
      {step === 1 ? (
        <div className={styles.contentBody}>
          <div className={styles.headingBlock}>
            <h1 className={styles.title}>ลืมรหัสผ่าน</h1>
            <p className={styles.subtitle}>
              กรอกอีเมลหรือเลขที่ใบอนุญาตที่ลงทะเบียนไว้
              <br />
              ระบบจะส่งรหัส OTP ไปที่อีเมลของท่านเพื่อตั้งรหัสผ่านใหม่
            </p>
          </div>

          <form className={styles.form} onSubmit={handleStep1Submit} noValidate>
            <div className={styles.fields}>
              <div className={styles.fieldGroup}>
                <label htmlFor="forgot-identifier" className={styles.label}>
                  อีเมล / หรือเลขที่ใบอนุญาต
                  <span className={styles.required}>*</span>
                </label>
                <input
                  id="forgot-identifier"
                  type="text"
                  className={`${styles.input} ${identifierError ? styles.inputError : ""}`}
                  placeholder="อีเมลหรือเลขที่ใบอนุญาต *"
                  value={identifier}
                  onChange={(event) => {
                    setIdentifier(event.target.value);
                    if (identifierError) setIdentifierError("");
                  }}
                />
                {identifierError ? (
                  <p className={styles.errorText}>{identifierError}</p>
                ) : null}
              </div>

              <Link
                href="/service/e-service/request-password/apply"
                className={styles.inlineActionLink}
              >
                <KeyRound size={20} aria-hidden="true" />
                <span>เข้าอีเมลเดิมไม่ได้ ขอรับรหัสผ่านใหม่</span>
              </Link>
            </div>

            <div className={styles.footerArea}>
              <button type="submit" className={styles.primaryBtn}>
                ขอรหัส OTP
              </button>
            </div>
          </form>
        </div>
      ) : step === 2 ? (
        <AuthOtpStep
          title="ตรวจสอบอีเมลของท่าน"
          subtitle={
            <>
              ระบบได้ส่งรหัส 6 หลักไปที่ {displayEmail} แล้ว
              <br />
              รหัสมีอายุ 10 นาที (Ref: AB12)
            </>
          }
          otp={otp}
          onChangeOtp={(next) => {
            setOtp(next);
            if (otpError) setOtpError(false);
          }}
          hasError={otpError}
          submitLabel="ยืนยัน"
          mockHint="Mock OTP: 111222"
          onSubmit={handleStep2Submit}
          onResend={() => {
            setOtpError(false);
            setToast({ type: "success", message: "ส่งรหัส OTP อีกครั้งแล้ว" });
          }}
        />
      ) : step === 3 ? (
        <div className={styles.contentBody}>
          <div className={styles.headingBlock}>
            <h1 className={styles.title}>ตั้งรหัสผ่านใหม่</h1>
            <p className={styles.subtitle}>
              ใช้รหัสผ่านนี้คู่กับเลขที่ใบอนุญาตหรืออีเมล
              <br />
              เพื่อเข้าสู่ระบบ E-service หลังได้รับใบอนุญาต
            </p>
          </div>

          <form className={styles.form} onSubmit={handleStep3Submit} noValidate>
            <div className={styles.fields}>
              <div className={styles.fieldGroup}>
                <label htmlFor="forgot-password" className={styles.label}>
                  รหัสผ่าน
                </label>
                <div className={styles.passwordWrap}>
                  <input
                    id="forgot-password"
                    type={showPassword ? "text" : "password"}
                    className={styles.input}
                    placeholder="รหัสผ่าน"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <button
                    type="button"
                    className={styles.eyeBtn}
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                  >
                    {showPassword ? (
                      <EyeOff size={20} aria-hidden="true" />
                    ) : (
                      <Eye size={20} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="forgot-confirm-password" className={styles.label}>
                  ยืนยันรหัสผ่าน
                </label>
                <div className={styles.passwordWrap}>
                  <input
                    id="forgot-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    className={styles.input}
                    placeholder="ยืนยันรหัสผ่าน"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                  />
                  <button
                    type="button"
                    className={styles.eyeBtn}
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? "ซ่อนยืนยันรหัสผ่าน" : "แสดงยืนยันรหัสผ่าน"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={20} aria-hidden="true" />
                    ) : (
                      <Eye size={20} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className={styles.footerArea}>
              <button type="submit" className={styles.primaryBtn}>
                ตั้งรหัสผ่าน
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className={styles.contentBody}>
          <div className={styles.welcomeBody}>
            <CheckCircle2 size={64} color="#686805" aria-hidden="true" />
            <h1 className={styles.welcomeTitle}>ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว</h1>
            <p className={styles.welcomeDesc}>
              ท่านสามารถใช้รหัสผ่านใหม่เพื่อเข้าสู่ระบบได้ทันที
            </p>
          </div>

          <div className={styles.footerArea}>
            <Link href="/login" className={styles.primaryBtn}>
              กลับหน้าเข้าสู่ระบบ
            </Link>
          </div>
        </div>
      )}
    </AuthCardShell>
  );
}
