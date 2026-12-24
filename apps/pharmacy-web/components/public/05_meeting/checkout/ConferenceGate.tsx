"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ConferenceApiError, getConferenceProfile, getEventDetail, logoutConference } from "@/lib/conference/api";
import { maskedEmail } from "@/lib/conference/checkout";
import { readBuyer } from "@/lib/conference/session";
import type { ConferenceAttendeeProfile, EventDetail } from "@/lib/conference/types";
import { FlowError, FlowLoading } from "./CheckoutPageClient";
import { ConferencePayment } from "./ConferencePayment";
import shell from "@/components/public/04_service/e-service/EServiceShell.module.css";
import guest from "./GuestIdentity.module.css";
import { GuestIdentity } from "./GuestIdentity";
import { EventCart } from "./EventCart";
import { OrderStatus } from "./OrderStatus";
import styles from "./event-pass.module.css";

type Mode = "checkout" | "payment" | "success";
type Flow = { mode: Mode; orderId?: string };
export type BuyerProps = {
  guestFlow: boolean;
  event: EventDetail;
  profile: ConferenceAttendeeProfile;
  link: (mode: Mode, orderId?: string) => string;
  refresh: () => void;
  expire: () => void;
};

export function ConferenceGate({ eventId, children, ...flow }: Flow & { eventId: string; children: ReactNode }) {
  const [loaded, setLoaded] = useState<{ requested: string; event: EventDetail | null }>();
  const event = loaded?.requested === eventId ? loaded.event : undefined;
  const { authReady, isLoggedIn, isLicensed, userId } = useAuth();
  const memberLink = useSearchParams().get("channel") === "member";
  // Existing member links can prompt a signed-out buyer to log in. The API verifies the actual session.
  const member = isLoggedIn ? isLicensed : memberLink;
  useEffect(() => {
    let active = true;
    getEventDetail(eventId)
      .then((data) => {
        if (!active) return;
        if (data.writerMode === "central") restoreInvitation(data.id);
        setLoaded({ requested: eventId, event: data });
      })
      .catch(() => {
        if (active) setLoaded({ requested: eventId, event: null });
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  if (event === null)
    return <FlowError message="ไม่พบงานประชุมหรือยังโหลดรายละเอียดไม่ได้" onRetry={() => location.reload()} />;
  if (!event || !authReady) return <FlowLoading label="กำลังตรวจสอบงานประชุม" />;
  if (event.writerMode !== "central") {
    if (isLoggedIn) return children;
    return (
      <main className={styles.wrap}>
        <Link href={"/login?returnTo=" + encodeURIComponent(route(event.id, flow.mode, flow.orderId, false))}>
          เข้าสู่ระบบ Pharmacy เพื่อลงทะเบียน
        </Link>
      </main>
    );
  }
  if (flow.mode === "checkout" && event.requiresPharmacistLogin && !(isLoggedIn && isLicensed)) {
    return <PharmacistLogin eventId={event.id} />;
  }
  return (
    <Buyer
      key={[eventId, userId, member, flow.mode, flow.orderId].join("-")}
      member={member}
      signedIn={isLoggedIn}
      event={event}
      {...flow}
    />
  );
}

function route(eventId: string, mode: Mode, orderId: string | undefined, member: boolean) {
  const params = new URLSearchParams();
  if (member) params.set("channel", "member");
  if (orderId) params.set("orderId", orderId);
  return "/meeting/" + eventId + "/" + mode + (params.size ? "?" + params.toString() : "");
}

// Keep invitation credentials out of returnTo query strings and access logs.
// A member login may cross pages, so restore the fragment once in the same tab.
const invitationKey = (eventId: string) => "conference-invite:" + eventId;
function restoreInvitation(eventId: string) {
  const url = new URL(location.href);
  if (url.searchParams.get("resumeInvitation") !== "1") return;
  url.searchParams.delete("resumeInvitation");
  try {
    const key = invitationKey(eventId);
    const saved = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    if (saved && !url.hash) {
      const { token, expiresAt } = JSON.parse(saved);
      if (typeof token === "string" && expiresAt > Date.now())
        url.hash = new URLSearchParams({ invitation: token }).toString();
    }
  } catch {
    /* The original email link remains usable when storage is unavailable. */
  }
  history.replaceState(history.state, "", url.pathname + url.search + url.hash);
}

function PharmacistLogin({ eventId }: { eventId: string }) {
  useEffect(() => {
    const token = new URLSearchParams(location.hash.slice(1)).get("invitation");
    if (token) rememberInvitation(eventId, token);
    const path = route(eventId, "checkout", undefined, true) + (token ? "&resumeInvitation=1" : "");
    location.replace("/login?returnTo=" + encodeURIComponent(path));
  }, [eventId]);
  return <FlowLoading label="กำลังไปหน้าเข้าสู่ระบบสำหรับเภสัชกร" />;
}

function rememberInvitation(eventId: string, token: string | null) {
  if (!token) return;
  try {
    sessionStorage.setItem(invitationKey(eventId), JSON.stringify({ token, expiresAt: Date.now() + 10 * 60_000 }));
  } catch {
    /* The invitation link can be reopened from the email after login. */
  }
}

function Buyer({
  event,
  member,
  signedIn,
  mode,
  orderId,
}: Flow & { event: EventDetail; member: boolean; signedIn: boolean }) {
  const [profile, setProfile] = useState<ConferenceAttendeeProfile | null>();
  const [openedAt] = useState(() => Date.now());
  const [problem, setProblem] = useState("");
  const [revision, setRevision] = useState(0);
  const lookup = useRef<{ revision: number; member: boolean; request: ReturnType<typeof readBuyer> } | null>(null);
  const link = (page: Mode, id?: string) => route(event.id, page, id, member);
  const refresh = () => {
    setProfile(undefined);
    setProblem("");
    setRevision((v) => v + 1);
  };
  const expire = useCallback(() => setProfile(null), []);
  useEffect(() => {
    let active = true;
    if (lookup.current?.revision !== revision || lookup.current.member !== member) {
      lookup.current = { revision, member, request: readBuyer(member) };
    }
    lookup.current.request
      .then((p) => {
        if (active) setProfile(p);
      })
      .catch((e) => {
        if (!active) return;
        if (e instanceof ConferenceApiError && e.problem.status === 401) setProfile(null);
        else setProblem("ยังตรวจสอบตัวตนไม่ได้");
      });
    return () => {
      active = false;
    };
  }, [member, revision]);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    async function check() {
      try {
        const current = await getConferenceProfile();
        if (active && current.id !== profile?.id) setProfile(null);
        else if (active && current.categoryCode !== profile?.categoryCode) refresh();
      } catch {
        if (active) setProfile(null);
      }
    }
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      active = false;
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, [profile]);

  const buyer = profile ? { event, profile, link, refresh, expire, guestFlow: !member } : null;
  const token = mode === "checkout" ? new URLSearchParams(location.hash.slice(1)).get("invitation") : null;
  const fragment = token ? "#" + new URLSearchParams({ invitation: token }) : "";
  const memberPath = route(event.id, mode, orderId, true);
  const guestPath = route(event.id, mode, orderId, false) + fragment;
  const linkLogin = "/login?returnTo=" + encodeURIComponent(memberPath + (token ? "&resumeInvitation=1" : ""));
  const ended = event.availability?.status === "ended";
  async function changeBuyer() {
    setProfile(null);
    try {
      await logoutConference();
    } catch (error) {
      if (!(error instanceof ConferenceApiError && error.problem.status === 401))
        setProblem("ออกจากระบบไม่ได้ กรุณาลองอีกครั้ง");
    }
  }

  if (buyer && !problem && !(token && member && buyer.profile.emailVerified === false)) {
    return mode === "checkout" ? (
      <EventCart {...buyer} changeBuyer={member ? undefined : changeBuyer} />
    ) : (
      <OrderStatus {...buyer} changeBuyer={member ? undefined : changeBuyer} orderId={orderId} mode={mode} />
    );
  }
  if (!member && !profile) {
    return (
      <ConferencePayment event={event} guestFlow step="detail" hideParticipant rawCards>
        <div className={guest.center}>
          <section className={shell.card + " " + guest.panel}>
            {problem ? (
              <p role="alert">
                {problem}{" "}
                <button className={guest.link} onClick={refresh}>
                  ลองใหม่
                </button>
              </p>
            ) : profile === undefined ? (
              <p role="status">กำลังตรวจสอบตัวตน…</p>
            ) : (
              <GuestIdentity
                eventId={event.id}
                onReady={refresh}
                purpose={ended ? "registration" : "checkout"}
                login={
                  !signedIn && (
                    <Link className={guest.login} href={linkLogin} onClick={() => rememberInvitation(event.id, token)}>
                      เข้าสู่ระบบสำหรับเภสัชกร
                    </Link>
                  )
                }
              />
            )}
          </section>
        </div>
      </ConferencePayment>
    );
  }
  return (
    <section className={styles.wrap + " ThaiFont"} aria-label="ลงทะเบียนงานประชุม">
      <div className={styles.layout}>
        <header>
          <Link href={"/meeting/" + event.id}>กลับไปดูรายละเอียดงาน</Link>
          <h1>{event.nameTh}</h1>
          {event.days?.map((day) => (
            <p key={day.id}>
              {new Date(day.opensAt).toLocaleDateString("th-TH", {
                weekday: "short",
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "Asia/Bangkok",
              })}
              {Date.parse(day.closesAt) <= openedAt && " · ผ่านแล้ว"}
            </p>
          ))}
          {profile && (
            <div className={styles.section}>
              <strong>{profile.displayName}</strong>
              <p>{profile.email && maskedEmail(profile.email)}</p>
              {!member && (
                <button className={styles.link} onClick={changeBuyer}>
                  เปลี่ยนผู้เข้าร่วม
                </button>
              )}
            </div>
          )}
        </header>
        <div className={styles.panel}>
          {problem ? (
            <p role="alert">
              {problem}{" "}
              <button className={styles.link} onClick={refresh}>
                ลองใหม่
              </button>
            </p>
          ) : profile === undefined ? (
            <p role="status">กำลังตรวจสอบตัวตน…</p>
          ) : !buyer ? (
            <div className={styles.form}>
              <h2>ยืนยันสิทธิ์เภสัชกร</h2>
              <Link className={styles.primary} href={linkLogin} onClick={() => rememberInvitation(event.id, token)}>
                เข้าสู่ระบบ Pharmacy
              </Link>
              {!signedIn && <Link href={guestPath}>ลงทะเบียนด้วยอีเมล</Link>}
            </div>
          ) : token && member && buyer.profile.emailVerified === false ? (
            buyer.profile.email ? (
              <GuestIdentity
                key={buyer.profile.id}
                purpose="invitation"
                memberEmail={buyer.profile.email}
                eventId={event.id}
                onReady={refresh}
              />
            ) : (
              <p role="alert">บัญชีเภสัชกรไม่มีอีเมลสำหรับยืนยันคำเชิญ โปรดติดต่อผู้จัด</p>
            )
          ) : null}
        </div>
      </div>
    </section>
  );
}
