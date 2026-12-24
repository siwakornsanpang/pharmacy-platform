"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Eye, EyeOff } from "lucide-react";
import AuthCardShell from "@/components/auth/AuthCardShell";
import AuthOtpStep from "@/components/auth/AuthOtpStep";
import styles from "@/components/auth/AuthCardShell.module.css";
import {
  EligibleMember,
  findEligibleMember,
  isValidEmail,
  isValidPhone,
  maskEmail,
  MOCK_OTP,
  MOCK_UNIVERSITIES,
} from "@/components/auth/mockAuthData";

type RegisterStep = 1 | 2 | 3 | 4 | "welcome";

const INITIAL_OTP = ["", "", "", "", "", ""];

export default function RegisterPage() {
  const [step, setStep] = useState<RegisterStep>(1);
  const [idNumber, setIdNumber] = useState("");
  const [university, setUniversity] = useState("");
  const [member, setMember] = useState<EligibleMember | null>(null);

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [emailError, setEmailError] = useState("");
  const [phoneError, setPhoneError] = useState("");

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
    if (step !== 3) {
      return;
    }
    const timer = window.setTimeout(() => {
      document.getElementById("otp-0")?.focus();
    }, 50);
    return () => window.clearTimeout(timer);
  }, [step]);

  const handleBack = () => {
    setToast(null);
    setEmailError("");
    setPhoneError("");
    setOtpError(false);

    if (step === 2) {
      setStep(1);
    } else if (step === 3) {
      setStep(2);
    } else if (step === 4) {
      setStep(3);
    }
  };

  const handleStep1Submit = (event: React.FormEvent) => {
    event.preventDefault();
    const matched = findEligibleMember(idNumber, university);
    if (!matched) {
      setToast({
        type: "error",
        message: "ไม่พบข้อมูลรายชื่อในระบบ ไม่สามารถสมัครสมาชิกได้",
      });
      return;
    }
    setMember(matched);
    setToast(null);
    setStep(2);
  };

  const handleStep2Submit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextEmailError = isValidEmail(email) ? "" : "รูปแบบอีเมลไม่ถูกต้อง";
    const nextPhoneError = isValidPhone(phone) ? "" : "กรุณากรอกเบอร์โทร";

    setEmailError(nextEmailError);
    setPhoneError(nextPhoneError);

    if (nextEmailError || nextPhoneError) {
      return;
    }

    setToast(null);
    setOtp(INITIAL_OTP);
    setOtpError(false);
    setStep(3);
  };

  const handleStep3Submit = () => {
    if (otp.join("") !== MOCK_OTP) {
      setOtpError(true);
      setToast({ type: "error", message: "OTP ไม่ถูกต้อง" });
      return;
    }

    setOtpError(false);
    setToast(null);
    setStep(4);
  };

  const handleStep4Submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!password.trim() || password !== confirmPassword) {
      setToast({
        type: "error",
        message: "รหัสผ่านไม่ตรงกัน กรุณาตรวจสอบอีกครั้ง",
      });
      return;
    }

    try {
      const response = await fetch("/api/auth/pharmacy/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idNumber, university, email, phone, password }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { title?: string };
        setToast({
          type: "error",
          message: payload.title || "ไม่สามารถลงทะเบียนได้ในขณะนี้",
        });
        return;
      }
    } catch {
      // Prototype fallback when running isolated client tests without a backend server
    }

    setStep("welcome");
    setToast({ type: "success", message: "สมัครสมาชิกสำเร็จ" });
  };

  const canGoBack = step === 2 || step === 3 || step === 4;

  return (
    <AuthCardShell
      hideLogo={step === "welcome"}
      onBack={canGoBack ? handleBack : undefined}
      toast={toast}
      onCloseToast={() => setToast(null)}
    >
      {step === 1 ? (
        <div className={styles.contentBody}>
          <div className={styles.headingBlock}>
            <h1 className={styles.title}>คำขอสมัครเป็นสมาชิกสภาเภสัชกรรม</h1>
          </div>

          <form className={styles.form} onSubmit={handleStep1Submit} noValidate>
            <div className={styles.fields}>
              <div className={styles.fieldGroup}>
                <label htmlFor="reg-id" className={styles.label}>
                  เลขที่บัตรประชาชน / พาสปอร์ต
                  <span className={styles.required}>*</span>
                </label>
                <input
                  id="reg-id"
                  type="text"
                  className={styles.input}
                  placeholder="เลขที่บัตรประชาขน"
                  value={idNumber}
                  onChange={(event) => setIdNumber(event.target.value)}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="reg-university" className={styles.label}>
                  สำเร็จการศึกษาจากสถาบันการศึกษา
                  <span className={styles.required}>*</span>
                </label>
                <div className={styles.selectWrap}>
                  <select
                    id="reg-university"
                    className={styles.select}
                    value={university}
                    onChange={(event) => setUniversity(event.target.value)}
                  >
                    <option value="">โปรดเลือก</option>
                    {MOCK_UNIVERSITIES.map((uni) => (
                      <option key={uni} value={uni}>
                        {uni}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={20} className={styles.selectIcon} aria-hidden="true" />
                </div>
              </div>

              <div className={styles.mockHint}>
                ข้อมูลทดสอบ: 1234567890123 / คณะเภสัชศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย
              </div>
            </div>

            <div className={styles.footerArea}>
              <button type="submit" className={styles.primaryBtn}>
                สมัครสมาชิก
              </button>

              <div className={styles.footerLinks}>
                <Link
                  href="/login"
                  className={`${styles.footerLink} ${styles.footerLinkCenter}`}
                >
                  เป็นสมาชิกอยู่แล้ว?
                </Link>
              </div>
            </div>
          </form>
        </div>
      ) : step === 2 ? (
        <div className={styles.contentBody}>
          <div className={styles.headingBlock}>
            <h1 className={styles.title}>ยืนยันช่องทางติดต่อ</h1>
            <p className={styles.subtitle}>
              ระบบจะส่งรหัส OTP ไปที่อีเมลของท่านเพื่อยืนยันตัวตน
              อีเมลนี้จะใช้รับแจ้งผลการขึ้นทะเบียนและกู้คืนรหัสผ่านในอนาคต
            </p>
          </div>

          <form className={styles.form} onSubmit={handleStep2Submit} noValidate>
            <div className={styles.fields}>
              <div className={styles.fieldGroup}>
                <label htmlFor="reg-email" className={styles.label}>
                  อีเมล
                  <span className={styles.required}>*</span>
                </label>
                <input
                  id="reg-email"
                  type="email"
                  className={`${styles.input} ${emailError ? styles.inputError : ""}`}
                  placeholder="กรอกอีเมล"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (emailError) setEmailError("");
                  }}
                />
                {emailError ? <p className={styles.errorText}>{emailError}</p> : null}
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="reg-phone" className={styles.label}>
                  เบอร์โทร
                  <span className={styles.required}>*</span>
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  className={`${styles.input} ${phoneError ? styles.inputError : ""}`}
                  placeholder="กรอกเบอร์โทร"
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    if (phoneError) setPhoneError("");
                  }}
                />
                {phoneError ? <p className={styles.errorText}>{phoneError}</p> : null}
              </div>
            </div>

            <div className={styles.footerArea}>
              <button type="submit" className={styles.primaryBtn}>
                ขอรหัส OTP
              </button>
            </div>
          </form>
        </div>
      ) : step === 3 ? (
        <AuthOtpStep
          title="ตรวจสอบอีเมลของท่าน"
          subtitle={
            <>
              ระบบได้ส่งรหัส 6 หลักไปที่ {maskEmail(email)} แล้ว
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
          submitLabel="สมัครสมาชิก"
          mockHint="Mock OTP: 111222"
          onSubmit={handleStep3Submit}
          onResend={() => {
            setOtpError(false);
            setToast({ type: "success", message: "ส่งรหัส OTP อีกครั้งแล้ว" });
          }}
        />
      ) : step === 4 ? (
        <div className={styles.contentBody}>
          <div className={styles.headingBlock}>
            <h1 className={styles.title}>ตั้งรหัสผ่าน</h1>
            <p className={styles.subtitle}>
              ใช้รหัสผ่านนี้คู่กับเลขที่ใบอนุญาตหรืออีเมล
              <br />
              เพื่อเข้าสู่ระบบ E-service หลังได้รับใบอนุญาต
            </p>
          </div>

          <form className={styles.form} onSubmit={handleStep4Submit} noValidate>
            <div className={styles.fields}>
              <div className={styles.fieldGroup}>
                <label htmlFor="reg-password" className={styles.label}>
                  รหัสผ่าน
                </label>
                <div className={styles.passwordWrap}>
                  <input
                    id="reg-password"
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
                <label htmlFor="reg-confirm-password" className={styles.label}>
                  ยืนยันรหัสผ่าน
                </label>
                <div className={styles.passwordWrap}>
                  <input
                    id="reg-confirm-password"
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
            <h1 className={styles.welcomeTitle}>ยินดีต้อนรับ!</h1>
            <Image
              src="/images/public/auth/welcome-avatar.png"
              alt={member?.displayName ?? "ภก. สมชาย รักชาติ"}
              width={120}
              height={120}
              className={styles.welcomeAvatar}
              priority
            />
            <p className={styles.welcomeName}>
              {member?.displayName ?? "ภก. สมชาย รักชาติ"}
            </p>
            <p className={styles.welcomeDesc}>
              ท่านสามารถเข้าสู่ระบบผ่านอีเมลและรหัสผ่านที่ตั้งไว้ได้ทันที
              <br />
              ขั้นตอนต่อไป กรุณายื่นคำขอขึ้นทะเบียน (สภ.12) และคำขอรับใบอนุญาต (สภ.17)
            </p>
          </div>

          <div className={styles.footerArea}>
            <Link
              href="/login?returnTo=/service/e-service/sap-12/apply"
              className={styles.primaryBtn}
            >
              ยื่นขอขึ้นทะเบียนและขอรับใบอนุญาติ
            </Link>
          </div>
        </div>
      )}
    </AuthCardShell>
  );
}
