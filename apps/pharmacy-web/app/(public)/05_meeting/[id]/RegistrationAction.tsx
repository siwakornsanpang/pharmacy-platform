"use client";

import Link from "next/link";
import { CircleCheck, Clock, QrCode } from "lucide-react";
import { useEffect, useState } from "react";
import { getRegistration } from "@/lib/conference/api";
import { readBuyer } from "@/lib/conference/session";
import type { EventRegistration } from "@/lib/conference/types";
import styles from "./meetingDetail.module.css";

type Status = Pick<EventRegistration, "status" | "pendingOrderId" | "underReview">;
type Props = { requiresPharmacistLogin?: boolean; eventId: string; ended: boolean; ready: boolean; member: boolean };

export function RegistrationAction({ requiresPharmacistLogin, eventId, ended, ready, member }: Props) {
  const [state, setState] = useState<Status | "loading" | "error">("loading");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    let busy = false;
    async function check() {
      if (busy) return;
      busy = true;
      setState("loading");
      try {
        const buyer = await readBuyer(member);
        if (!active) return;
        if (member && !buyer) throw Error("Member session unavailable");
        if (!buyer) {
          setState({ status: "none", pendingOrderId: null });
          return;
        }
        const { status, pendingOrderId, underReview } = await getRegistration(eventId);
        if (active) setState({ status, pendingOrderId, underReview });
      } catch {
        if (active) setState("error");
      } finally {
        busy = false;
      }
    }
    // Recheck after payment in another tab or back navigation from checkout.
    function restore(e: PageTransitionEvent) {
      if (e.persisted) void check();
    }
    void check();
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", restore);
    return () => {
      active = false;
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", restore);
    };
  }, [eventId, member, ready, retry]);

  const button = styles.registerBtn + " " + styles.btnActive;
  if (!ready || state === "loading") return <span role="status" className={styles.ticketStatus}>กำลังตรวจสอบการลงทะเบียน…</span>;
  if (state === "error") return (
    <>
      <span role="alert">ตรวจสอบสถานะการลงทะเบียนไม่ได้</span>
      <button type="button" className={button} onClick={() => setRetry(n => n + 1)}>ลองอีกครั้ง</button>
    </>
  );

  const confirmed = state.status === "confirmed";
  const pending = state.pendingOrderId;
  const base = "/meeting/" + eventId;
  const payment = !confirmed && !ended ? pending : null;
  const login = requiresPharmacistLogin && !member && !confirmed && !payment && !ended;
  const href = login ? "/login?returnTo=" + encodeURIComponent(base + "/checkout?channel=member")
    : payment ? base + "/payment?orderId=" + encodeURIComponent(payment)
    : confirmed || ended ? base + "/success" : base + "/checkout";
  const label = payment ? (state.underReview ? "ดูสถานะการชำระเงิน" : "ชำระเงินต่อ")
    : confirmed || ended ? "ดูบัตรของฉัน" : "ลงทะเบียน";

  return (
    <>
      {(confirmed || pending) && (
        <div role="status" className={styles.ticketStatus}>
          {confirmed && <strong><CircleCheck size={20} aria-hidden />ลงทะเบียนแล้ว</strong>}
          {pending && <span><Clock size={18} aria-hidden />
            {confirmed ? "กิจกรรมเสริม" : ""}{state.underReview ? "รอตรวจสอบการชำระเงิน" : "รอชำระเงิน"}
          </span>}
        </div>
      )}
      {login && <span className={styles.ticketStatus}>เฉพาะเภสัชกร กรุณาเข้าสู่ระบบเพื่อลงทะเบียน</span>}
      <Link href={href} className={button}>
        {confirmed && <QrCode size={20} aria-hidden />}{label}
      </Link>
    </>
  );
}
