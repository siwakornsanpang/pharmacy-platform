"use client";

import Image from "next/image";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import styles from "./DatePicker.module.css";

type Props = {
  value: string;
  onChange: (value: string) => void;
  label: string;
  min?: string;
  max?: string;
  placeholder?: string;
  id?: string;
};

const months = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
];
const weekdays = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
const weekdayInitials = ["S", "M", "T", "W", "T", "F", "S"];
const wheelRowHeight = 30;

function dateValue(year: number, month: number, day: number) {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parts(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return { year, month, day };
}

function formatThaiDate(value: string) {
  const { year, month, day } = parts(value);
  return `${day} ${months[month - 1]} ${year + 543}`;
}

function startDate(value: string, min: string, max: string) {
  const today = new Date();
  const initial = value || dateValue(today.getFullYear(), today.getMonth() + 1, today.getDate());
  return initial < min ? min : initial > max ? max : initial;
}

function Wheel({ label, selected, options, onSelect }: {
  label: string;
  selected: number;
  options: { value: number; label: string }[];
  onSelect: (value: number) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const index = options.findIndex((option) => option.value === selected);
  const first = options[0]?.value;
  const last = options.at(-1)?.value;

  useEffect(() => {
    const element = list.current;
    if (element) element.scrollTop = index * wheelRowHeight;
  }, [first, last, index]);

  return (
    <div
      ref={list}
      className={styles.wheel}
      role="listbox"
      aria-label={label}
      tabIndex={0}
      onScrollEnd={(event) => {
        const option = options[Math.round(event.currentTarget.scrollTop / wheelRowHeight)];
        if (option && option.value !== selected) onSelect(option.value);
      }}
      onKeyDown={(event) => {
        const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: options.length - 1 }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        const option = options[Math.max(0, Math.min(next, options.length - 1))];
        if (option) onSelect(option.value);
      }}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          tabIndex={-1}
          role="option"
          aria-selected={option.value === selected}
          onClick={() => onSelect(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default function DatePicker({
  value,
  onChange,
  label,
  min = "1900-01-01",
  max = "2100-12-31",
  placeholder = "เลือกวันที่",
  id,
}: Props) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const popupId = `${inputId}-popup`;
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const calendar = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"calendar" | "wheel" | null>(null);
  const [cursor, setCursor] = useState(value || min);
  const { year, month, day } = parts(cursor);
  const minParts = parts(min);
  const maxParts = parts(max);

  function close() {
    if (sheet.current?.open) sheet.current.close();
    setMode(null);
    trigger.current?.focus();
  }

  useLayoutEffect(() => {
    if (mode === "wheel") sheet.current?.showModal();
  }, [mode]);

  useLayoutEffect(() => {
    const panel = calendar.current;
    const button = trigger.current;
    if (mode !== "calendar" || !panel || !button) return;

    function placeCalendar(panel: HTMLDivElement, button: HTMLButtonElement) {
      const field = button.getBoundingClientRect();
      const spaceAbove = field.top - 12;
      const spaceBelow = window.innerHeight - field.bottom - 12;
      const above = spaceBelow < panel.scrollHeight && spaceAbove > spaceBelow;
      panel.dataset.position = above ? "above" : "below";
      panel.style.maxHeight = `${Math.max(0, Math.floor(above ? spaceAbove : spaceBelow))}px`;
    }

    const reposition = () => placeCalendar(panel, button);
    reposition();
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [mode]);

  useEffect(() => {
    if (mode !== "calendar") return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setMode(null);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [mode]);

  function select(next: string) {
    onChange(next);
    close();
  }

  function moveMonth(offset: number) {
    const next = new Date(Date.UTC(year, month - 1 + offset, 1));
    setCursor(dateValue(next.getUTCFullYear(), next.getUTCMonth() + 1, 1));
  }

  function updateWheel(nextYear: number, nextMonth: number, nextDay: number) {
    const days = new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate();
    setCursor(startDate(dateValue(nextYear, nextMonth, Math.min(nextDay, days)), min, max));
  }

  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const calendarDays = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1, index - firstOfMonth + 1));
    return {
      value: dateValue(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()),
      day: date.getUTCDate(),
      outside: date.getUTCMonth() + 1 !== month,
    };
  });
  const minMonth = year === minParts.year ? minParts.month : 1;
  const maxMonth = year === maxParts.year ? maxParts.month : 12;
  const minDay = year === minParts.year && month === minParts.month ? minParts.day : 1;
  const maxDay = year === maxParts.year && month === maxParts.month
    ? maxParts.day : new Date(Date.UTC(year, month, 0)).getUTCDate();

  return (
    <div
      ref={root}
      className={styles.root}
      onBlur={(event) => {
        if (mode === "calendar" && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMode(null);
      }}
      onKeyDown={(event) => {
        if (mode === "calendar" && event.key === "Escape") {
          event.stopPropagation();
          close();
        }
      }}
    >
      <button
        id={inputId}
        ref={trigger}
        type="button"
        className={styles.trigger}
        aria-label={`${label}: ${value ? formatThaiDate(value) : placeholder}`}
        aria-expanded={mode !== null}
        aria-controls={mode ? popupId : undefined}
        aria-haspopup="dialog"
        onClick={() => {
          if (mode) return close();
          setCursor(startDate(value, min, max));
          setMode(window.matchMedia("(max-width: 640px)").matches ? "wheel" : "calendar");
        }}
      >
        <span data-placeholder={!value}>{value ? `${value.slice(8, 10)}/${value.slice(5, 7)}/${parts(value).year + 543}` : placeholder}</span>
        <span className={styles.calendarIcon} aria-hidden="true">
          <Image unoptimized src="/images/date-picker-calendar.svg" width={19.5} height={21.5} alt="" />
        </span>
      </button>

      {mode === "calendar" && (
        <div ref={calendar} id={popupId} role="dialog" aria-label={label} className={styles.calendar}>
          <div className={styles.month}>
            <button type="button" aria-label="เดือนก่อนหน้า" disabled={cursor.slice(0, 7) <= min.slice(0, 7)} onClick={() => moveMonth(-1)}>
              <Image unoptimized src="/images/date-picker-previous.svg" width={24} height={24} alt="" />
            </button>
            <strong aria-live="polite">{months[month - 1]} {year + 543}</strong>
            <button type="button" aria-label="เดือนถัดไป" disabled={cursor.slice(0, 7) >= max.slice(0, 7)} onClick={() => moveMonth(1)}>
              <Image unoptimized src="/images/date-picker-next.svg" width={24} height={24} alt="" />
            </button>
          </div>
          <div className={styles.calendarDays}>
            {weekdays.map((weekday, index) => <abbr key={weekday} title={weekday}>{weekdayInitials[index]}</abbr>)}
            {calendarDays.map((date) => (
              <button
                key={date.value}
                type="button"
                data-outside={date.outside}
                aria-label={formatThaiDate(date.value)}
                aria-pressed={value === date.value}
                disabled={date.value < min || date.value > max}
                onClick={() => select(date.value)}
              >
                {date.day}
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === "wheel" && (
        <dialog
          id={popupId}
          ref={sheet}
          className={styles.sheet}
          aria-labelledby={`${popupId}-label`}
          onCancel={(event) => { event.preventDefault(); close(); }}
          onClick={(event) => { if (event.target === event.currentTarget) close(); }}
        >
          <div className={styles.sheetBody}>
            <h2 id={`${popupId}-label`}>{label} (พ.ศ.)</h2>
            <div className={styles.wheels}>
              <Wheel label="วัน" selected={day} options={Array.from({ length: maxDay - minDay + 1 }, (_, index) => ({ value: index + minDay, label: String(index + minDay).padStart(2, "0") }))} onSelect={(next) => updateWheel(year, month, next)} />
              <Wheel label="เดือน" selected={month} options={Array.from({ length: maxMonth - minMonth + 1 }, (_, index) => ({ value: index + minMonth, label: months[index + minMonth - 1] }))} onSelect={(next) => updateWheel(year, next, day)} />
              <Wheel label="ปี พ.ศ." selected={year} options={Array.from({ length: maxParts.year - minParts.year + 1 }, (_, index) => ({ value: index + minParts.year, label: String(index + minParts.year + 543) }))} onSelect={(next) => updateWheel(next, month, day)} />
            </div>
            <div className={styles.sheetActions}>
              <button type="button" onClick={close}>ยกเลิก</button>
              <button type="button" onClick={() => select(cursor)}>ยืนยัน</button>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
