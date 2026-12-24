import Link from "next/link";
import { ArrowRight, CalendarDays, GraduationCap, LockKeyhole, MapPin, Search, Users } from "lucide-react";
import { conferenceAssetUrl } from "@/lib/conference/api";
import type { EventAvailability, PublicEventCard } from "@/lib/conference/types";
import styles from "./MeetingList.module.css";

const dateFormat = new Intl.DateTimeFormat("th-TH", {
  day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok",
});

function dateParts(value: string) {
  return Object.fromEntries(dateFormat.formatToParts(new Date(value)).map(part => [part.type, part.value]));
}

function dateRange(start: ReturnType<typeof dateParts>, end: ReturnType<typeof dateParts>) {
  const last = `${end.day} ${end.month} ${end.year}`;
  if (start.year !== end.year) return `${start.day} ${start.month} ${start.year} – ${last}`;
  if (start.month !== end.month) return `${start.day} ${start.month} – ${last}`;
  return start.day === end.day ? last : `${start.day}–${last}`;
}

function seatStatus({ status, remaining, capacity }: EventAvailability) {
  switch (status) {
    case "full": return "เต็มแล้ว";
    case "ended": return "จบงานแล้ว";
    case "closed": return "ปิดรับสมัคร";
    case "upcoming": return "ยังไม่เปิดรับสมัคร";
    case "configuration_error": return "ยังไม่เปิดรับสมัคร";
    case "available": return capacity === null ? "ไม่จำกัดจำนวน" : remaining == null ? "เปิดรับสมัคร" : `ว่าง ${remaining} ที่`;
  }
}

export function MeetingCard({ event, featured = false }: { event: PublicEventCard; featured?: boolean }) {
  const start = dateParts(event.startAt);
  const { registered, capacity, status } = event.availability;
  const credits = Number(event.cpeCredits) > 0 && event.eligibleCategories.some(c => c.code === "pharmacist");
  return (
    <Link href={`/meeting/${event.id}`} className={featured ? styles.card + " " + styles.feature : styles.card} prefetch={false}>
      <div className={styles.date} aria-hidden="true"><b>{start.day}</b>{start.month}</div>
      <div className={styles.info}>
        <h3>{event.nameTh}</h3>
        <div className={styles.meta}>
          <span><CalendarDays />{dateRange(start, dateParts(event.endAt))}</span>
          <span><MapPin />{event.locationName || "จะแจ้งสถานที่ภายหลัง"}</span>
        </div>
        {(credits || event.requiresPharmacistLogin) && (
          <div className={styles.credits}>
            {credits && <span className={styles.badge}><GraduationCap />CPE {event.cpeCredits} หน่วยกิต</span>}
            {event.requiresPharmacistLogin && <span><LockKeyhole />เฉพาะเภสัชกร</span>}
          </div>
        )}
        <div className={styles.bottom}>
          <span><Users /><strong>{registered}{capacity != null && ` / ${capacity}`} คน</strong></span>
          <span className={status === "full" ? styles.full : status === "available" ? styles.available : undefined}>{seatStatus(event.availability)}</span>
          <span className={styles.link}>ดูรายละเอียด <ArrowRight /></span>
        </div>
      </div>
      <img alt="" src={conferenceAssetUrl(event.thumbnailImageUrl)} />
    </Link>
  );
}

export default function MeetingList({ meetings }: { meetings: PublicEventCard[] }) {
  return (
    <section className={styles.list} aria-label="รายการงานประชุม">
      <h2 className={styles.heading}>งานประชุมทั้งหมด</h2>
      {meetings.length ? meetings.map(event => <MeetingCard key={event.id} event={event} />) : (
        <div className={styles.noResults}><Search size={40} /><p>ไม่พบงานประชุมที่ค้นหา</p></div>
      )}
    </section>
  );
}
