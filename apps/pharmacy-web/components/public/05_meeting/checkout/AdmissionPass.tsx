import { useEffect, useRef, useState, useId } from "react";
import { CalendarDays, CircleCheck, Copy, Download, MapPin, X, ZoomIn } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { ConferenceApiError, getEventOrder } from "@/lib/conference/api";
import { formatMoney } from "@/lib/conference/checkout";
import type { EventOrder, EventRegistration } from "@/lib/conference/types";
import type { BuyerProps } from "./ConferenceGate";
import { formatDays } from "./ConferencePayment";
import { savePassImage } from "./savePassImage";
import css from "./AdmissionPass.module.css";

const zone = "Asia/Bangkok";
const day = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeZone: zone });
const time = new Intl.DateTimeFormat("th-TH", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone });

function Activities({ card }: { card: EventRegistration }) {
  const groups = new Map<string, EventRegistration["sessions"]>();
  for (const session of [...card.sessions].sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt))) {
    const key = day.format(new Date(session.startAt));
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(session);
  }
  // Older cards can have add-ons without a linked schedule.
  const unscheduled = card.sessions.length ? [] : card.tickets.filter((t) => t.kind === "supplementary");
  const count = card.sessions.length + unscheduled.length;
  if (!count) return null;
  return (
    <section className={css.agenda}>
      <h2>
        กิจกรรมเสริมที่ลงทะเบียน <small>{count} กิจกรรม</small>
      </h2>
      {[...groups].map(([date, sessions]) => (
        <div className={css.day} key={date}>
          <strong>{date}</strong>
          <div>
            {sessions.map((s) => (
              <div className={css.slot} key={s.id}>
                <time dateTime={s.startAt}>{time.format(new Date(s.startAt))} น.</time>
                <span>
                  {s.name}
                  {s.checkedInAt && <small className={css.green}> · เช็กอินแล้ว</small>}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
      {unscheduled.map((t) => (
        <div className={css.day} key={t.id}>
          <small>ไม่ระบุเวลา</small>
          {t.ticketName}
        </div>
      ))}
    </section>
  );
}

export function AdmissionPass({
  card,
  event,
  profile,
  paymentStep,
}: { card: EventRegistration; paymentStep: boolean } & Pick<BuyerProps, "event" | "profile">) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const qr = useRef<SVGSVGElement>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const date = card.days.length ? formatDays(card.days) : "";

  const instruction =
    "ใช้ QR นี้เช็กอินทุกวัน" +
    (card.sessions.length || card.tickets.some((t) => t.kind === "supplementary") ? "และเข้ากิจกรรมเสริม" : "");
  async function download() {
    if (!qr.current || !card.code || saving) return;
    setSaving(true);
    setFailed(false);
    try {
      await savePassImage(qr.current, {
        title: event.nameTh,
        date,
        location: event.locationName,
        participant: profile.displayName,
        tickets: card.tickets.filter((t) => t.kind === "primary").map((t) => t.ticketName),
        code: card.code,
        instruction,
      });
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }
  if (!card.qrPayload || !card.code) return null;
  return (
    <div className={css.wrap}>
      <article data-pass className={css.ticket}>
        <div className={css.head}>
          <div className={css.green}>
            <CircleCheck size={18} aria-hidden />
            ลงทะเบียนสำเร็จ
          </div>
          <h2>{event.nameTh}</h2>
          <div className={css.when}>
            {!!card.days.length && (
              <span>
                <CalendarDays size={17} aria-hidden />
                {date}
              </span>
            )}
            {event.locationName && (
              <span>
                <MapPin size={17} aria-hidden />
                {event.locationName}
              </span>
            )}
          </div>
        </div>
        <div className={css.facts}>
          <dl>
            <dt>ผู้เข้าร่วม</dt>
            <dd>{profile.displayName}</dd>
            {card.tickets
              .filter((t) => t.kind !== "supplementary")
              .map((t) => (
                <div key={t.id}>
                  <dt>{t.kind === "primary" ? "บัตรหลัก" : "บัตร"}</dt>
                  <dd>
                    {t.ticketName}
                    {t.kind === "primary" && <small>เข้าร่วมได้ทุกวัน</small>}
                  </dd>
                </div>
              ))}
            {card.days
              .filter((d) => d.checkedInAt)
              .map((d) => (
                <div key={d.id}>
                  <dt>เช็กอินแล้ว</dt>
                  <dd>{formatDays([d])}</dd>
                </div>
              ))}
          </dl>
        </div>
        <aside className={css.stub}>
          <strong className={paymentStep ? undefined : css.title}>
            {paymentStep ? "บัตรที่ยืนยันแล้ว" : "บัตรเข้างาน"}
          </strong>
          <button
            type="button"
            className={css.zoom}
            aria-label="ขยาย QR Code"
            aria-haspopup="dialog"
            onClick={() => dialog.current?.showModal()}
          >
            <QRCodeSVG
              role="img"
              aria-label="QR สำหรับเข้างาน"
              value={card.qrPayload}
              level="H"
              size={180}
              marginSize={4}
            />
            <ZoomIn aria-hidden />
          </button>
          <div className={css.hint}>{instruction}</div>
          <div className={css.reg}>
            <small>รหัสลงทะเบียน (Reg Code)</small>
            <code data-testid="registration-code">{card.code}</code>
          </div>
        </aside>
      </article>
      <dialog
        ref={dialog}
        onClose={() => setFailed(false)}
        className={css.popup}
        aria-labelledby={heading}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className={css.popupHead}>
          <h3 id={heading}>QR สำหรับเข้างาน</h3>
          <button type="button" aria-label="ปิดหน้าขยาย" onClick={() => dialog.current?.close()}>
            <X size={22} aria-hidden />
          </button>
        </div>
        <div className={css.layout}>
          <div className={css.read}>
            <QRCodeSVG
              ref={qr}
              role="img"
              aria-label="QR สำหรับเข้างานขนาดใหญ่"
              value={card.qrPayload}
              size={270}
              level="H"
              marginSize={4}
            />
            <small>รหัสลงทะเบียน (Reg Code)</small>
            <code>{card.code}</code>
          </div>
          <div className={css.person}>
            <div className={css.more}>
              <strong>{event.nameTh}</strong>
              {date && (
                <span>
                  <CalendarDays size={17} aria-hidden />
                  {date}
                </span>
              )}
              {event.locationName && (
                <span>
                  <MapPin size={17} aria-hidden />
                  {event.locationName}
                </span>
              )}
            </div>
            <strong>{profile.displayName}</strong>
            <small>{instruction}</small>
            <button type="button" className={css.save} disabled={saving} onClick={download}>
              <Download size={20} aria-hidden />
              {saving ? "กำลังสร้างรูปภาพ…" : "บันทึกบัตรเป็นรูปภาพ"}
            </button>
            {failed && <p role="alert">สร้างรูปภาพไม่สำเร็จ กรุณาลองบันทึกอีกครั้ง</p>}
          </div>
        </div>
      </dialog>
      <Activities card={card} />
    </div>
  );
}

function Receipt({ order }: { order: EventOrder }) {
  const [label, setLabel] = useState("คัดลอก");
  async function copy() {
    try {
      await navigator.clipboard.writeText(order.number);
      setLabel("คัดลอกแล้ว");
    } catch {
      setLabel("กรุณาเลือกและคัดลอกเลขเอง");
    }
  }
  return (
    <section className={css.receipt}>
      <div className={css.row}>
        <h2>รายละเอียดคำสั่งซื้อ</h2>
        <div className={css.paid}>
          {Number(order.totalAmount) === 0 ? (
            "ไม่มีค่าใช้จ่าย"
          ) : (
            <>
              ชำระแล้ว <strong>{formatMoney(order.totalAmount, order.currency)}</strong>
            </>
          )}
        </div>
      </div>
      <div className={css.order}>
        <small>เลขที่คำสั่งซื้อ</small>
        <code>{order.number}</code>
        <button type="button" aria-label={"คัดลอกเลขที่คำสั่งซื้อ " + order.number} onClick={copy}>
          <Copy size={16} aria-hidden />
          <span aria-live="polite">{label}</span>
        </button>
      </div>
      {[...order.items]
        .sort((a, b) => Number(b.kind === "primary") - Number(a.kind === "primary"))
        .map((item, index) => (
          <div className={css.cost} key={index}>
            <span>{item.ticketName}</span>
            <strong>{formatMoney(item.amount, order.currency)}</strong>
          </div>
        ))}
    </section>
  );
}

function EarlierOrder({ id, eventId }: { id: string; eventId: string }) {
  const [order, setOrder] = useState<EventOrder>();
  const [failure, setFailure] = useState<"legacy" | "error">();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    getEventOrder(id)
      .then((data) => {
        if (data.eventId !== eventId || data.orderId !== id || data.status !== "paid") throw Error("Order mismatch");
        if (active) setOrder(data);
      })
      .catch((err) => {
        if (active) setFailure(err instanceof ConferenceApiError && err.problem.status === 404 ? "legacy" : "error");
      });
    return () => {
      active = false;
    };
  }, [id, eventId, attempt]);
  if (order) return <Receipt order={order} />;
  return (
    <div className={css.receipt} role="status">
      {failure === "legacy" ? (
        "ไม่มีรายละเอียดคำสั่งซื้อเดิม"
      ) : failure ? (
        <>
          โหลดคำสั่งซื้อไม่สำเร็จ{" "}
          <button
            type="button"
            onClick={() => {
              setFailure(undefined);
              setAttempt((n) => n + 1);
            }}
          >
            ลองอีกครั้ง
          </button>
        </>
      ) : (
        "กำลังโหลดคำสั่งซื้อ…"
      )}
    </div>
  );
}

export function OrderHistory({
  card,
  order,
  orderId,
}: {
  card: EventRegistration;
  order?: EventOrder;
  orderId?: string;
}) {
  const ids = new Set(card.status === "confirmed" ? card.tickets.map((t) => t.orderId).filter(Boolean) : []);
  return (
    <>
      {order?.status === "paid" && <Receipt key={order.orderId} order={order} />}
      {[...ids]
        .reverse()
        .filter((id) => id !== orderId && id !== order?.orderId)
        .map((id) => (
          <EarlierOrder key={id} id={id} eventId={card.eventId} />
        ))}
    </>
  );
}
