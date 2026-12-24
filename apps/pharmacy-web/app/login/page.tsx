"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import AuthCardShell from "@/components/auth/AuthCardShell";
import AuthOtpStep from "@/components/auth/AuthOtpStep";
import styles from "@/components/auth/AuthCardShell.module.css";
import { useAuth } from "@/context/AuthContext";
import { safeReturnTo } from "@/lib/navigation/safe-return-to";

const DEFAULT_MASKED_PHONE = "XXX-XXX-0440";
const DEFAULT_REFERENCE = "A0990";
const INITIAL_OTP = ["", "", "", "", "", ""];

export default function LoginPage() {
  const auth = useAuth();
  const [step, setStep] = useState<"login" | "otp">("login");
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState<string[]>(INITIAL_OTP);
  const [loginError, setLoginError] = useState("");
  const [otpError, setOtpError] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [maskedPhone, setMaskedPhone] = useState(DEFAULT_MASKED_PHONE);
  const [reference, setReference] = useState(DEFAULT_REFERENCE);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: "error" | "success"; message: string } | null>(null);

  useEffect(() => {
    if (step !== "otp") {
      return;
    }
    const timer = window.setTimeout(() => {
      document.getElementById("otp-0")?.focus();
    }, 50);
    return () => window.clearTimeout(timer);
  }, [step]);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoginError("");
    setToast(null);
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/pharmacy/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ license: id, password }),
      });
      const payload = (await response.json()) as {
        challengeId?: string;
        maskedPhone?: string;
        reference?: string;
        title?: string;
      };
      if (!response.ok || !payload.challengeId) {
        throw new Error(payload.title || "ไม่สามารถเข้าสู่ระบบได้");
      }
      setChallengeId(payload.challengeId);
      setMaskedPhone(payload.maskedPhone || DEFAULT_MASKED_PHONE);
      setReference(payload.reference || DEFAULT_REFERENCE);
      setPassword("");
      setShowPassword(false);
      setStep("otp");
    } catch (error) {
      const message = error instanceof Error ? error.message : "ไม่สามารถเข้าสู่ระบบได้";
      setLoginError(message);
      setToast({ type: "error", message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    const enteredOtp = otp.join("");
    setOtpError("");
    setToast(null);
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/pharmacy/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ challengeId, otp: enteredOtp }),
      });
      const payload = (await response.json()) as { title?: string };
      if (!response.ok) {
        throw new Error(payload.title || "รหัส OTP ไม่ถูกต้อง");
      }
      if (!(await auth.refresh())) {
        throw new Error("ไม่สามารถยืนยัน session ได้");
      }
      window.location.href = safeReturnTo(
        new URLSearchParams(window.location.search).get("returnTo")
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "รหัส OTP ไม่ถูกต้อง กรุณาตรวจสอบและระบุอีกครั้ง";
      setOtpError(message);
      setToast({ type: "error", message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleBackToLogin = () => {
    setStep("login");
    setChallengeId("");
    setOtp(INITIAL_OTP);
    setOtpError("");
    setLoginError("");
    setToast(null);
  };

  return (
    <AuthCardShell
      onBack={step === "otp" ? handleBackToLogin : undefined}
      toast={toast}
      onCloseToast={() => setToast(null)}
    >
      {step === "login" ? (
        <div className={styles.contentBody}>
          <div className={styles.headingBlock}>
            <h1 className={styles.title}>เข้าสู่ระบบบริการผู้ประกอบวิชาชีพเภสัชกรรม</h1>
          </div>

          <form className={styles.form} onSubmit={handleLogin}>
            <div className={styles.fields}>
              <div className={styles.fieldGroup}>
                <label htmlFor="login-id" className={styles.label}>
                  เลขที่ใบอนุญาต / อีเมล
                  <span className={styles.required}>*</span>
                </label>
                <input
                  id="login-id"
                  type="text"
                  className={`${styles.input} ${loginError ? styles.inputError : ""}`}
                  placeholder="เลขที่ใบอนุญาตหรืออีเมลที่ลงทะเบียนไว้"
                  value={id}
                  onChange={(event) => {
                    setId(event.target.value);
                    if (loginError) setLoginError("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      document.getElementById("login-password")?.focus();
                    }
                  }}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="login-password" className={styles.label}>
                  รหัสผ่าน
                  <span className={styles.required}>*</span>
                </label>
                <div className={styles.passwordWrap}>
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    className={`${styles.input} ${loginError ? styles.inputError : ""}`}
                    placeholder="รหัสผ่าน"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (loginError) setLoginError("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowUp") {
                        event.preventDefault();
                        document.getElementById("login-id")?.focus();
                      }
                    }}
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

              {loginError ? <p className={styles.errorText}>{loginError}</p> : null}

              <div className={styles.mockHint}>
                สมาชิก: ph123 / 12345 | จบใหม่: newgrad1@example.test / 12345 (OTP: 111222)
              </div>
            </div>

            <div className={styles.footerArea}>
              <button type="submit" className={styles.primaryBtn} disabled={submitting}>
                {submitting ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
              </button>

              <div className={styles.footerLinks}>
                <Link href="/register" className={styles.footerLink}>
                  ยังไม่เป็นสมาชิก?
                </Link>
                <Link
                  href="/forgot-password"
                  className={`${styles.footerLink} ${styles.footerLinkRight}`}
                >
                  ลืมรหัสผ่าน
                </Link>
              </div>
            </div>
          </form>
        </div>
      ) : (
        <AuthOtpStep
          title="ยืนยันรหัส OTP"
          subtitle={
            <>
              กรอกรหัสยืนยัน OTP ที่ส่งไปยังเบอร์โทรศัพท์มือถือ
              <br />
              {maskedPhone} รหัสอ้างอิง : {reference}
            </>
          }
          otp={otp}
          onChangeOtp={(next) => {
            setOtp(next);
            if (otpError) setOtpError("");
          }}
          hasError={Boolean(otpError)}
          submitLabel="ยืนยัน OTP"
          submitting={submitting}
          onSubmit={handleVerifyOtp}
          onResend={() =>
            setToast({ type: "success", message: "ส่งรหัส OTP อีกครั้งแล้ว" })
          }
          mockHint="Mock OTP: 111222"
        />
      )}
    </AuthCardShell>
  );
}
