"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, Star } from "lucide-react";
import type { PublicEventCard } from "@/lib/conference/types";
import { conferenceAssetUrl } from "@/lib/conference/api";
import { MeetingCard } from "./MeetingList";
import styles from "./RecommendedMeeting.module.css";

export default function RecommendedMeeting({ meetings }: { meetings: PublicEventCard[] }) {
  const count = Math.min(5, meetings.length);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [reading, setReading] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const current = index < count ? index : 0;

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);

  useEffect(() => {
    if (count < 2 || paused || hover || reading) return;
    const timer = window.setTimeout(() => setIndex((current + 1) % count), 15000);
    return () => window.clearTimeout(timer);
  }, [count, current, paused, hover, reading]);

  if (!count) return null;
  const move = (delta: number) => setIndex((current + delta + count) % count);

  return (
    <section className={styles.recommend} aria-label="งานประชุมแนะนำ"
      onKeyDown={e => {
        if (count < 2 || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
        e.preventDefault();
        move(e.key === "ArrowRight" ? 1 : -1);
      }}>
      <div className={styles.header}>
        <h2><Star aria-hidden />งานประชุมแนะนำ</h2>
        {count > 1 && <div className={styles.controls}>
          <span aria-live={paused ? "polite" : "off"}><b>{current + 1}</b> / {count}</span>
          <button type="button" aria-label={paused ? "เลื่อนอัตโนมัติต่อ" : "หยุดเลื่อนอัตโนมัติ"} onClick={() => setPaused(!paused)}>
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <button type="button" aria-label="งานก่อนหน้า" onClick={() => move(-1)}><ChevronLeft /></button>
          <button type="button" aria-label="งานถัดไป" onClick={() => move(1)}><ChevronRight /></button>
        </div>}
      </div>
      <div className={styles.slide}
        onPointerEnter={e => { if (e.pointerType === "mouse") setHover(true); }} onPointerLeave={() => setHover(false)}
        onFocus={e => setReading(e.target.matches(":focus-visible"))} onBlur={() => setReading(false)}
        onTouchStart={e => {
          const point = e.touches[0];
          touch.current = e.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
        }}
        onTouchCancel={() => { touch.current = null; }}
        onTouchEnd={e => {
          const start = touch.current;
          touch.current = null;
          if (!start || count < 2) return;
          const dx = e.changedTouches[0].clientX - start.x;
          const dy = e.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
            e.preventDefault();
            move(dx < 0 ? 1 : -1);
          }
        }}>
        {meetings.slice(0, count).map((event, i) => {
          const distance = (i - current + count) % count;
          const offset = distance > count / 2 ? distance - count : distance;
          return (
            <div key={event.id} className={styles.item} data-position={Math.abs(offset)}
              style={{ "--direction": Math.sign(offset) } as React.CSSProperties}>
              {offset === 0 ? <MeetingCard event={event} featured /> : (
                <button className={styles.side} type="button" tabIndex={-1}
                  aria-label={"แสดง " + event.nameTh} onClick={() => setIndex(i)}>
                  <img src={conferenceAssetUrl(event.thumbnailImageUrl)} alt="" />
                </button>
              )}
            </div>
          );
        })}
      </div>
      {count > 1 && <div className={styles.dots}>
        {meetings.slice(0, count).map((event, i) => (
          <button key={event.id} type="button" aria-label={"ไปยังงานที่ " + (i + 1) + " " + event.nameTh}
            aria-current={current === i || undefined} onClick={() => setIndex(i)} />
        ))}
      </div>}
    </section>
  );
}
