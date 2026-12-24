"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  completeProfile,
  ConferenceApiError,
  requestCode,
  verifyCode,
  type VerificationPurpose,
} from "@/lib/conference/api";
import { AuthOtpInputs } from "@/components/auth/AuthOtpStep";
import { maskedEmail } from "@/lib/conference/checkout";
import { useCountdown } from "./useCountdown";
import { ArrowRight, CircleCheck, Mail, MailCheck, UserRound, Clock } from "lucide-react";
import styles from "./GuestIdentity.module.css";

type VerifyProps = { login?: ReactNode; eventId: string; onReady: () => void } & (
  | { purpose?: Exclude<VerificationPurpose, "invitation">; memberEmail?: never }
  | { purpose: "invitation"; memberEmail: string }
);
export function GuestIdentity({ eventId, onReady, login, purpose = "checkout", memberEmail }: VerifyProps) {
  const member = purpose === "invitation";
  const [email, setEmail] = useState(memberEmail ?? "");
  const [step, setStep] = useState<"email" | "code" | "profile" | "review">("email");
  const [challenge, setChallenge] = useState<Awaited<ReturnType<typeof requestCode>>>();
  const [resendAt, setResendAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [otp, setOtp] = useState<string[]>([]);
  const cooldown = useCountdown(resendAt);
  const expires = useCountdown(challenge?.expiresAt);

  const [invalid, setInvalid] = useState<Record<string, string>>({});
  function validate(input: HTMLInputElement) {
    const message = !input.value.trim()
      ? "กรุณากรอก" + input.labels?.[0]?.textContent?.trim()
      : input.validity.valid
        ? ""
        : input.type === "email"
          ? "กรุณากรอกอีเมลให้ถูกต้อง เช่น name@example.com"
          : "กรุณากรอกรหัสเป็นตัวเลข 6 หลัก";
    setInvalid((prev) => ({ ...prev, [input.name]: message }));
    return !message;
  }
  function required(name: string) {
    return {
      name,
      required: true,
      "aria-invalid": Boolean(invalid[name]),
      "aria-describedby": invalid[name] ? name + "-error" : error ? "guest-error" : undefined,
      onBlur: (e: React.FocusEvent<HTMLInputElement>) => validate(e.currentTarget),
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        if (invalid[name]) validate(e.currentTarget);
      },
    };
  }
  function warning(name: string) {
    return (
      invalid[name] && (
        <small id={name + "-error"} role="alert" className={styles.warning}>
          {invalid[name]}
        </small>
      )
    );
  }
  function changeEmail() {
    setInvalid({});
    setStep("email");
    setChallenge(undefined);
    setResendAt("");
    setError("");
  }

  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (busy || step === "review") return;
    if (event && step === "code" && (!expires || otp.join("").length !== 6)) return;
    if (event) {
      const failed = Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>("input[required]")).filter(
        (input) => !validate(input),
      );
      if (failed.length) {
        failed[0].focus();
        return;
      }
    }
    setInvalid({});
    setBusy(true);
    setError("");
    const data = event && new FormData(event.currentTarget);
    const field = (key: string) => String(data?.get(key) ?? "").trim();
    try {
      if (step === "email" || !event) {
        const result = await requestCode(email.trim(), eventId, purpose);
        setOtp(Array(6).fill(""));
        setChallenge(result);
        setResendAt(result.resendAt);
        setStep("code");
      } else if (step === "code" && challenge) {
        const { nextStep } = await verifyCode(email.trim(), eventId, challenge.challengeId, otp.join(""), purpose);
        if (nextStep === "tickets") return onReady();
        if (nextStep === "profile" && (member || purpose === "registration")) {
          setStep("review");
          return;
        }
        setStep(nextStep);
      } else if (step === "profile") {
        await completeProfile({
          firstName: field("firstName"),
          lastName: field("lastName"),
          phone: field("phone") || undefined,
        });
        onReady();
      }
    } catch (caught) {
      const problem = caught instanceof ConferenceApiError ? caught.problem : null;
      if (typeof problem?.meta?.resendAt === "string") setResendAt(problem.meta.resendAt);
      if (
        problem?.status === 401 ||
        problem?.code === "IDENTITY_CHANGED" ||
        problem?.code === "MEMBER_EMAIL_MISMATCH"
      ) {
        changeEmail();
        setError(member ? "กรุณาตรวจสอบบัญชีเภสัชกรและเข้าสู่ระบบใหม่" : "โปรดยืนยันอีเมลอีกครั้งก่อนกรอกข้อมูล");
      } else if (problem?.code === "REGISTRATION_NOT_FOUND") {
        changeEmail();
        setError("ไม่พบประวัติลงทะเบียน กรุณาตรวจอีเมลอีกครั้ง");
      } else if (problem?.code === "IDENTITY_REVIEW_REQUIRED") setStep("review");
      else if (problem?.code === "OTP_INVALID") setError("รหัสไม่ถูกต้องหรือหมดอายุ ลองอีกครั้งหรือขอรหัสใหม่");
      else if (problem?.code === "OTP_RATE_LIMIT") setError("ขอรหัสบ่อยเกินไป โปรดรอก่อนส่งอีกครั้ง");
      else if (problem?.code === "OTP_DELIVERY_FAILED") {
        setChallenge(undefined);
        setStep("email");
        setError("ส่งรหัสไม่สำเร็จ ตรวจสอบอีเมลแล้วลองใหม่");
      } else setError("ดำเนินการไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองใหม่");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate className={styles.form} onSubmit={submit} aria-busy={busy}>
      <h2>
        {step === "profile" ? (
          <UserRound aria-hidden />
        ) : step === "email" ? (
          <Mail aria-hidden />
        ) : (
          <MailCheck aria-hidden />
        )}
        {step === "code"
          ? "กรอกรหัส OTP 6 หลัก"
          : step === "profile"
            ? "ข้อมูลผู้เข้าร่วม"
            : step === "review"
              ? "รอตรวจสอบตัวตน"
              : purpose === "checkout"
                ? "ลงทะเบียนด้วยอีเมล"
                : "ยืนยันอีเมล"}
      </h2>
      {step === "email" ? (
        <>
          {member ? (
            <p>
              เพื่อรับคำเชิญ โปรดยืนยันอีเมลของบัญชีเภสัชกร <strong>{maskedEmail(email)}</strong>
            </p>
          ) : (
            <>
              <p>
                {purpose === "registration"
                  ? "ยืนยันด้วยอีเมลที่ใช้ลงทะเบียนเพื่อเปิดบัตรเดิม"
                  : "ลงทะเบียนได้โดยไม่ต้องสร้างบัญชี หากมีบัตรแล้ว ใช้อีเมลเดิมเพื่อเปิดบัตรหรือซื้อกิจกรรมเพิ่ม"}
              </p>
              <label>
                อีเมล
                <input
                  {...required("email")}
                  type="email"
                  placeholder="name@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (invalid.email) validate(e.target);
                    setError("");
                  }}
                  maxLength={255}
                  disabled={busy}
                />
              </label>
              {warning("email")}
            </>
          )}
          <button className={styles.primary} disabled={busy || cooldown > 0}>
            {busy ? "กำลังส่งรหัส…" : "ส่งรหัส OTP"}
            {cooldown > 0 && " ใน " + cooldown + " วินาที"}
            <ArrowRight aria-hidden size={18} />
          </button>
        </>
      ) : (
        <>
          <p className={styles.address}>
            <span className={step === "profile" ? styles.verified : undefined}>
              {step === "profile" && (
                <>
                  <CircleCheck size={18} aria-hidden /> ยืนยันแล้ว ·{" "}
                </>
              )}
              {step === "code" && "ส่งรหัสไปที่ "}
              <strong>{maskedEmail(email)}</strong>
            </span>
            {!member && (
              <button type="button" className={styles.link} disabled={busy} onClick={changeEmail}>
                แก้ไขอีเมล
              </button>
            )}
          </p>
          {step === "code" && (
            <div key={challenge?.challengeId} className={styles.form}>
              {challenge?.reference && (
                <div className={styles.reference} role="status">
                  รหัสอ้างอิง <strong>{challenge.reference}</strong>
                </div>
              )}
              <div className={styles.digits} role="group" aria-label="รหัสยืนยัน 6 หลัก">
                <AuthOtpInputs
                  otp={otp}
                  autoFocus
                  readOnly={busy || !expires}
                  hasError={!!error}
                  describedBy={error ? "guest-error" : "guest-time"}
                  onChangeOtp={(next) => {
                    setOtp(next);
                    setError("");
                  }}
                />
              </div>
              {error && (
                <p className={styles.error} id="guest-error" role="alert">
                  {error}
                </p>
              )}
              <div className={styles.timing}>
                <p id="guest-time" className={styles.time}>
                  <Clock size={16} aria-hidden />
                  {expires > 0
                    ? "รหัสใช้ได้อีก " +
                      Math.floor(expires / 60) +
                      ":" +
                      String(expires % 60).padStart(2, "0") +
                      " นาที"
                    : "รหัสหมดอายุแล้ว กรุณาขอรหัสใหม่"}
                </p>
                <button
                  type="button"
                  className={styles.link}
                  disabled={busy || cooldown > 0}
                  onClick={() => void submit()}
                >
                  ส่งรหัสอีกครั้ง{cooldown > 0 && " ใน " + cooldown + " วินาที"}
                </button>
              </div>
              <button className={styles.primary} disabled={busy || !expires || otp.join("").length !== 6}>
                {busy ? "กำลังตรวจสอบ…" : "ยืนยันรหัส"}
                <ArrowRight aria-hidden size={18} />
              </button>
            </div>
          )}
          {step === "profile" && (
            <>
              <div className={styles.names}>
                <div>
                  <label>
                    ชื่อ
                    <input {...required("firstName")} autoFocus autoComplete="given-name" maxLength={100} />
                  </label>
                  {warning("firstName")}
                </div>
                <div>
                  <label>
                    นามสกุล
                    <input {...required("lastName")} autoComplete="family-name" maxLength={100} />
                  </label>
                  {warning("lastName")}
                </div>
                <label>
                  เบอร์โทรศัพท์ (ถ้ามี)
                  <input type="tel" name="phone" autoComplete="tel" maxLength={30} />
                </label>

              </div>
              <button className={styles.primary} disabled={busy}>
                {busy ? "กำลังบันทึก…" : "บันทึกและเลือกบัตร"}
                <ArrowRight aria-hidden size={18} />
              </button>
            </>
          )}
          {step === "review" && (
            <p>โปรดติดต่อผู้จัดพร้อมหลักฐานยืนยันบัญชีเดิม เมื่อเจ้าหน้าที่ตรวจสอบแล้วให้ยืนยันอีเมลอีกครั้ง</p>
          )}
        </>
      )}
      {step !== "code" && error && (
        <p className={styles.error} id="guest-error" role="alert">
          {error}
        </p>
      )}
      {step === "email" && login}
    </form>
  );
}
