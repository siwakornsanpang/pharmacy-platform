import { useState, type ReactNode } from "react";
import { CalendarDays, MapPin, UserRound } from "lucide-react";
import EServiceShell from "@/components/public/04_service/e-service/EServiceShell";
import type { EServiceActionBarProps } from "@/components/public/04_service/e-service/EServiceActionBar";
import type { EServiceStep } from "@/components/public/04_service/e-service/eServiceConfig";
import shell from "@/components/public/04_service/e-service/EServiceShell.module.css";
import { maskedEmail } from "@/lib/conference/checkout";
import type { BuyerProps } from "./ConferenceGate";
import "@/public/fonts/id-card/faces.css";
import guest from "./GuestIdentity.module.css";
import ui from "./conference-payment.module.css";
import styles from "./event-pass.module.css";

type Props = Pick<BuyerProps, "event" | "guestFlow"> &
  ({ profile: BuyerProps["profile"] } | { profile?: never; hideParticipant: true }) &
  EServiceActionBarProps & {
    step: "detail" | "apply" | "payment" | "result";
    free?: boolean;
    group?: string;
    hideParticipant?: boolean;
    rawCards?: boolean;
    changeBuyer?: () => void;
    children: ReactNode;
  };

export function ConferencePayment({
  event,
  guestFlow,
  profile,
  step,
  free,
  group,
  hideParticipant,
  rawCards = false,
  changeBuyer,
  meta,
  actions,
  children,
}: Props) {
  const [openedAt] = useState(() => Date.now());
  const days = event.days ?? [];
  const dates = formatDays(days, openedAt);
  const back = "/meeting/" + event.id;
  const steps: EServiceStep[] = [];
  if (guestFlow) {
    steps.push({ id: "detail", label: "ยืนยันอีเมลและกรอกข้อมูล", code: "01", hrefSuffix: "", kind: "main" });
  }
  steps.push(
    { id: "apply", label: "เลือกบัตร", code: guestFlow ? "02" : "01", hrefSuffix: "", kind: "main" },
    {
      id: "payment",
      label: free ? "ตรวจสอบรายการ" : "ตรวจสอบและชำระเงิน",
      code: guestFlow ? "03" : "02",
      hrefSuffix: "",
      kind: "main",
    },
    { id: "result", label: "บัตรเข้างาน", code: guestFlow ? "04" : "03", hrefSuffix: "", kind: "main" },
  );
  const title = event.nameTh || "ลงทะเบียนงานประชุม";
  return (
    <section className={ui.flow} aria-label="ลงทะเบียนงานประชุม">
      <EServiceShell
        module={{
          slug: "conference",
          title,
          shortTitle: title,
          compactMobile: true,
          steps,
          description: "",
          requestNo: "",
          formCode: "",
          feeLabel: "",
          serviceApiNames: [],
        }}
        titleMeta={
          step === "detail" && (dates || event.locationName) ? (
            <div className={guest.meta}>
              {dates && (
                <span>
                  <CalendarDays size={18} aria-hidden />
                  {dates}
                </span>
              )}
              {event.locationName && (
                <span>
                  <MapPin size={18} aria-hidden />
                  {event.locationName}
                </span>
              )}
            </div>
          ) : null
        }
        activeStep={step}
        mobileBackHref={back}
        breadcrumbs={[
          { label: "หน้าแรก", href: "/home" },
          { label: "งานประชุม", href: "/meeting" },
          { label: "รายละเอียดงาน", href: back },
          { label: "ลงทะเบียนงานประชุม" },
        ]}
        footerMeta={meta && { ...meta, live: true }}
        footerActions={actions}
      >
        {!hideParticipant && profile && (
          <section className={`${shell.card} ${ui.attendee}`}>
            <div>
              <h2>
                <UserRound size={20} aria-hidden />
                ผู้เข้าร่วม
              </h2>
              <strong>
                {profile.displayName} {group && <span className={ui.group}>{group}</span>}
              </strong>
              {profile.email && <small>{maskedEmail(profile.email)}</small>}
              {changeBuyer && (
                <button type="button" onClick={changeBuyer}>
                  เปลี่ยนผู้เข้าร่วม
                </button>
              )}
            </div>
            {dates && (
              <div>
                <h2>
                  <CalendarDays size={20} aria-hidden />
                  วันที่จัดงาน
                </h2>
                <strong>{dates}</strong>
                {days.length > 1 && <small>บัตรหลักเข้าร่วมได้ทั้ง {days.length} วัน</small>}
              </div>
            )}
            {event.locationName && (
              <div>
                <h2>
                  <MapPin size={20} aria-hidden />
                  สถานที่จัดงาน
                </h2>
                <strong>{event.locationName}</strong>
              </div>
            )}
          </section>
        )}
        {rawCards ? (
          children
        ) : (
          <section className={shell.card}>
            <div className={styles.wrap + " " + ui.content}>{children}</div>
          </section>
        )}
      </EServiceShell>
    </section>
  );
}
export function formatDays(days: NonNullable<Props["event"]["days"]>, now = 0) {
  const fmt = new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  if (
    days.length > 1 &&
    days.every(
      (d, i) =>
        Date.parse(d.closesAt) > now &&
        (!i || Date.parse(d.localDate) - Date.parse(days[i - 1].localDate) === 86400000),
    )
  )
    return fmt.formatRange(new Date(days[0].opensAt), new Date(days[days.length - 1].opensAt));
  return days
    .map((d) => fmt.format(Date.parse(d.opensAt)) + (Date.parse(d.closesAt) <= now ? " (ผ่านแล้ว)" : ""))
    .join(" · ");
}
