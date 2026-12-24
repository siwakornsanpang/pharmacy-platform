"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Ticket, PlusCircle } from "lucide-react";
import { getPublicPrices, type PublicPrice } from "@/lib/conference/api";
import { formatMoney } from "@/lib/conference/checkout";
import type { EventDetail } from "@/lib/conference/types";
import styles from "./PublicPrices.module.css";

type Rate = { amount: string; currency: string; buyers: Map<string, string> };
type TicketPrices = Pick<PublicPrice, "ticketName" | "ticketId" | "kind"> & { rates: Map<string, Rate> };

function groupPrices(rows: PublicPrice[]) {
  const tickets = new Map<string, TicketPrices>();
  const primaryBuyers = new Set<string>();
  for (const { ticketId, ticketName, kind, currency, amount, categoryCode, categoryName } of rows) {
    if (kind === "primary") primaryBuyers.add(categoryCode);
    const ticket = tickets.get(ticketId) ?? { ticketId, ticketName, kind, rates: new Map<string, Rate>() };
    const key = currency + ":" + Number(amount);
    const rate = ticket.rates.get(key) ?? { currency, amount, buyers: new Map<string, string>() };
    rate.buyers.set(categoryCode, categoryName);
    ticket.rates.set(key, rate);
    tickets.set(ticketId, ticket);
  }
  const all = [...tickets.values()];
  const extras = all.filter(t => t.kind === "supplementary");
  const sharedAudience = extras.every(ticket => {
    const [rate] = ticket.rates.values();
    return ticket.rates.size === 1 && rate.buyers.size === primaryBuyers.size &&
      [...rate.buyers.keys()].every(code => primaryBuyers.has(code));
  });
  return { primary: all.filter(t => t.kind === "primary"), extras, sharedAudience };
}

function TicketRates({ ticket, compact = false }: { ticket: TicketPrices; compact?: boolean }) {
  const rates = [...ticket.rates.values()].sort((a, b) => Number(a.amount) - Number(b.amount));
  return (
    <div className={styles.ticket}>
      {!compact && <h4>{ticket.ticketName}</h4>}
      <dl>
        {rates.map(({ currency, amount, buyers }) => (
          <div className={compact ? styles.compact : styles.rate} key={currency + amount}>
            <dt>{compact ? ticket.ticketName : [...buyers.values()].join(", ")}</dt>
            <dd>{Number(amount) === 0 ? <span className={styles.free}>ฟรี</span> : formatMoney(amount, currency)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function PublicPrices({ event }: { event: EventDetail }) {
  const [result, setResult] = useState<Awaited<ReturnType<typeof getPublicPrices>> | null>();
  const { primary, extras, sharedAudience } = useMemo(() => groupPrices(result?.data ?? []), [result]);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    getPublicPrices(event.id)
      .then((result) => {
        if (active) setResult(result);
      })
      .catch(() => {
        if (active) setResult(null);
      });
    return () => {
      active = false;
    };
  }, [event.id, reload]);
  return (
    <div className={styles.prices + " ThaiFont"}>
      <div className={styles.dates}>
        <CalendarDays aria-hidden="true" size={21} />
        <div>
          <strong>ตั๋วหลักเข้าร่วมได้ทุกวัน</strong>
          {event.days?.map(day => (
            <time key={day.id} dateTime={day.localDate}>
              {new Date(day.opensAt).toLocaleDateString("th-TH", {
                day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok",
              })}
            </time>
          ))}
        </div>
      </div>
      {result === null ? (
        <p role="alert">
          ยังตรวจราคาไม่ได้{" "}
          <button
            type="button"
            className={styles.link}
            onClick={() => {
              setResult(undefined);
              setReload((v) => v + 1);
            }}
          >
            ลองใหม่
          </button>
        </p>
      ) : result === undefined ? (
        <p role="status">กำลังตรวจราคา…</p>
      ) : !result.data.length && !result.primaryInvitationOnly ? (
        <p>ยังไม่มีราคาที่เปิดขายในขณะนี้</p>
      ) : (
        <>
          <section className={styles.group}>
            <h3><Ticket aria-hidden="true" size={20} />ตั๋วหลัก</h3>
            {result.primaryInvitationOnly ? <p>บัตรหลักเฉพาะผู้ได้รับเชิญ เมื่อมีบัตรหลักแล้วจึงซื้อกิจกรรมเสริมได้</p>
              : !primary.length && <p>ยังไม่มีราคาตั๋วหลักที่เปิดขายในขณะนี้</p>}
            {primary.map(ticket => <TicketRates key={ticket.ticketId} ticket={ticket} />)}
          </section>
          {extras.length > 0 && (
            <section className={styles.group}>
              <h3><PlusCircle aria-hidden="true" size={20} />ตั๋วรอง (กิจกรรมเสริม)</h3>
              {!result.primaryInvitationOnly && <p>ซื้อพร้อมตั๋วหลักหรือซื้อเพิ่มภายหลังได้{sharedAudience && " แต่ละกิจกรรมคิดราคาเดียวกันทุกกลุ่มข้างต้น"}</p>}
              {extras.map(ticket => <TicketRates key={ticket.ticketId} ticket={ticket} compact={sharedAudience} />)}
            </section>
          )}
        </>
      )}
    </div>
  );
}
