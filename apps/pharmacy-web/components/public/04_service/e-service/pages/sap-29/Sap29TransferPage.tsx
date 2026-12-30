"use client";

import { startTransition, useEffect, useRef, useState, type DragEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ChevronDownCircle, GripVertical, Plus, X } from "lucide-react";
import RequestDialog from "../../RequestDialog";
import { eServiceHref, type EServiceModule } from "../../eServiceConfig";
import shell from "../../EServiceShell.module.css";
import {
  ACTIVITIES, ALLERGY, CHRONIC, CREDIT_MINIMUM, CROSS_ROUND_ACTIVITIES, EXAMPLE_SUBMITTED_PLAN, ROUNDS, SEMINAR, SOURCE_YEAR,
  assignedCredits, calculateRound, hasIncompleteYears, loadTransferPlan, roundRange, roundTitle, storeTransferPlan,
  type Round, type TransferPlan,
} from "./sap29Data";
import styles from "./Sap29.module.css";
import Sap29TransferWarning from "./Sap29TransferWarning";

const PICKER_TITLE = "เลือกกิจกรรมที่ต้องการโอนย้ายหน่วยกิต";

type Activity = { title: string; credits: number };
const currentRecords: Activity[][] = [
  [{ title: SEMINAR, credits: 6 }],
  [{ title: ALLERGY, credits: 12 }, { title: ACTIVITIES[4].title, credits: 10 }, { title: CHRONIC, credits: 10 }],
  [{ title: SEMINAR, credits: 8 }, ...ACTIVITIES.slice(0, 4).map(({ title }) => ({ title, credits: 5 }))],
  [],
  [],
];
const previousRecords: Activity[][] = [
  [10, 10, 2].map((credits) => ({ title: SEMINAR, credits })),
  [{ title: SEMINAR, credits: 5 }, ...ACTIVITIES.slice(0, 2).map(({ title }) => ({ title, credits: 5 }))],
  [{ title: ALLERGY, credits: 8 }],
  [{ title: ALLERGY, credits: 10 }, { title: ACTIVITIES[4].title, credits: 10 }, { title: CHRONIC, credits: 10 }],
  [{ title: ALLERGY, credits: 10 }, { title: ACTIVITIES[4].title, credits: 10 }, { title: CHRONIC, credits: 5 }],
];

function ActivityRow({ activity, year, initiallyExpanded = false, onRemove }: {
  activity: Activity;
  year: number;
  initiallyExpanded?: boolean;
  onRemove?: () => void;
}) {
  const [expanded, setExpanded] = useState(initiallyExpanded);
  return <div className={styles.activityRow}>
    <div className={styles.creditLine}><strong>{activity.credits} หน่วยกิต</strong>
      <span>{year}{onRemove && <button type="button" onClick={onRemove} aria-label={`นำ ${activity.title} ออกจากรายการโอนย้าย`}><X size={14} /></button>}</span>
    </div>
    <p className={expanded ? undefined : styles.clamp}>{activity.title}</p>
    <button className={styles.expand} type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      <ChevronDownCircle size={14} aria-hidden /> {expanded ? "ดูน้อยลง" : "ดูเพิ่ม"}
    </button>
  </div>;
}

function YearHeader({ year, credits, current = false, future = false, deficit = 0 }: {
  year: number;
  credits: number;
  current?: boolean;
  future?: boolean;
  deficit?: number;
}) {
  const failed = !future && (deficit > 0 || credits < CREDIT_MINIMUM);
  return <header className={styles.yearHeader} data-current={current || undefined} data-future={future || undefined} data-failed={failed || undefined}>
    <div><span>ปี {year}{current && " (ปีปัจจุบัน)"}</span><span className={styles.yearBadge}>{future ? "ยังไม่ถึงกำหนด" : failed ? "ไม่ผ่านเกณฑ์" : "ผ่านเกณฑ์"}</span></div>
    <div><span><strong>{credits}</strong> /{CREDIT_MINIMUM}</span>{failed && deficit > 0 && <span>ขาด {deficit}</span>}</div>
  </header>;
}

export default function Sap29TransferPage({ module, round, review = false }: { module: EServiceModule; round: Round; review?: boolean }) {
  const router = useRouter();
  const boardScroll = useRef<HTMLDivElement>(null);
  const [plan, setPlan] = useState<TransferPlan>(review ? EXAMPLE_SUBMITTED_PLAN : {});
  const [selection, setSelection] = useState<string[] | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const crossRound = round === 2;
  const { firstYear, deficitYear, credits: base } = ROUNDS[round];
  const credits = calculateRound(round, plan);
  const sourceCredits = calculateRound(3, plan)[3];
  const sourceYear = crossRound ? 2573 : SOURCE_YEAR;
  const originalDeficit = CREDIT_MINIMUM - base[deficitYear - firstYear];
  const required = originalDeficit * 2;
  const transferred = assignedCredits(plan, deficitYear);
  const backHref = eServiceHref(module.slug, review ? "result" : "apply");
  const offered = crossRound ? CROSS_ROUND_ACTIVITIES : ACTIVITIES;
  const available = offered.filter(({ id }) => !plan[id]);
  const moved = ACTIVITIES.filter(({ id }) => plan[id] === deficitYear);
  const preview = dragActive ? available.find(({ id }) => id === draggingId) : undefined;

  useEffect(() => {
    const saved = loadTransferPlan(review);
    if (saved) startTransition(() => setPlan(saved));
  }, [review]);

  function save(confirmed = false) {
    if (!confirmed && window.matchMedia?.("(max-width: 640px)").matches && Object.keys(plan).length > 0 && hasIncompleteYears(plan)) {
      setShowWarning(true);
      return;
    }
    setShowWarning(false);
    if (!storeTransferPlan(plan)) {
      setSaveError(true);
      return;
    }
    router.push(confirmed ? eServiceHref(module.slug, "apply", { state: "transfer-confirmed" }) : backHref);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    const id = event.dataTransfer.getData("text/plain");
    if (available.some((activity) => activity.id === id)) {
      setPlan((previous) => ({ ...previous, [id]: deficitYear }));
    }
    setDragActive(false);
    setDraggingId(null);
  }

  function applySelection() {
    if (!selection) return;
    setPlan((previous) => {
      const next = { ...previous };
      for (const activity of moved) delete next[activity.id];
      for (const id of selection) next[id] = deficitYear;
      return next;
    });
    setSelection(null);
  }

  const renderSource = (year: number) => <>
    <YearHeader year={year} credits={crossRound ? available.reduce((sum, item) => sum + item.credits, 0) : sourceCredits} current />
    <div className={styles.sourceActivities}>
      {available.map((activity) => (
        <div key={activity.id} className={styles.sourceActivity} data-mobile-only={!crossRound && activity.id === "screening" || undefined} draggable={!review}
          onDragStart={review ? undefined : (event) => {
            event.dataTransfer.setData("text/plain", activity.id);
            event.dataTransfer.effectAllowed = "move";
            setDraggingId(activity.id);
          }}
          onDragEnd={() => { setDragActive(false); setDraggingId(null); }}>
          <div className={styles.creditLine}>
            <strong><GripVertical size={14} aria-hidden />{activity.credits} หน่วยกิต</strong><span>2573</span>
          </div>
          <p>{activity.title}</p>
          {!review && <button type="button" className={styles.sourcePicker} aria-label={`เลือก ${activity.title}`}
            onClick={() => setSelection([...moved.map(({ id }) => id), activity.id])} />}
        </div>
      ))}
    </div>
  </>;
  const options = [...available, ...moved].sort((a, b) => ACTIVITIES.indexOf(a) - ACTIVITIES.indexOf(b));

  return <section data-sap29-transfer="" data-compact-flow="true" className={`${shell.page} ${styles.transferPage}`}>
    <header className={styles.transferBar}>
      <div><span>โอนย้ายหน่วยกิต รอบที่ {round} {roundRange(round)}</span>
        {review ? <Link href={backHref} className={shell.btnOutline}>กลับไปยังผลการดำเนินการ</Link> :
          <button type="button" className={shell.btnPrimary} onClick={() => save()}>บันทึก</button>}</div>
    </header>
    <div className={styles.transferBody} data-cross={crossRound || undefined}>
      <Link href={backHref} className={styles.back}><ArrowLeft size={20} aria-hidden /> กลับ</Link>
      <h1>{review ? "ผลการโอนย้ายหน่วยกิต" : `โอนย้ายหน่วยกิต (${crossRound ? "ข้ามรอบ" : "รอบปัจจุบัน"})`}</h1>
      {!review && <p className={styles.intro}>
        <span className={styles.mobileIntro}>ลากกิจกรรมจากปีปัจจุบันจากฝั่งซ้ายไปยังปีที่ต้องการโอนย้าย </span>
        <span className={styles.desktopIntro}>{crossRound ? <>ลากกิจกรรมจากปีปัจจุบันจากฝั่งซ้ายไปยังปีที่ต้องการโอนย้าย<br /></> : "ลากกิจกรรมจากปีปัจจุบันไปยังปีที่ต้องการโอนย้าย "}</span>
        หากปีนั้นขาดหน่วยกิต ต้องโอนทดแทน 2 เท่าของหน่วยกิตที่ขาด เช่น ขาด 3 หน่วยกิต → ต้องโอนขั้นต่ำ 6 หน่วยกิต
      </p>}
      {saveError && <p role="alert" className={styles.negative}>ไม่สามารถบันทึกแบบร่างได้ กรุณาลองอีกครั้ง</p>}
      <div className={styles.boardScroll} ref={boardScroll} role="region" aria-label="หน่วยกิตรายปี" tabIndex={0}>
        <div className={styles.boardGrid}>
          <aside className={`${styles.yearColumn} ${styles.sourceColumn}`} data-mobile-only={!crossRound || undefined}>{renderSource(sourceYear)}</aside>
          <section className={styles.board} aria-label={roundTitle(round)}>
            <header className={styles.boardTitle}>
              <button type="button" className={styles.boardPrevious} aria-label="กลับไปยังปีปัจจุบัน" onClick={() => boardScroll.current?.scrollTo({ left: 0, behavior: "instant" })}>
                <ArrowLeft size={20} aria-hidden />
              </button>
              <span>{roundTitle(round)}　{roundRange(round)}</span><span>หน่วยกิตรวม&nbsp; {credits.reduce((sum, value) => sum + value, 0)}/100</span>
            </header>
            <div className={styles.yearGrid}>
              {credits.map((count, i) => {
                const year = firstYear + i;
                const target = year === deficitYear;
                const future = !crossRound && i === 4;
                if (!crossRound && year === SOURCE_YEAR) {
                  return <div key={year} className={`${styles.yearColumn} ${styles.sourceColumn} ${styles.desktopSource}`}>{renderSource(year)}</div>;
                }
                return <div key={year} className={styles.yearColumn}
                  onDrop={target && !review ? onDrop : undefined}
                  onDragOver={target && !review ? (event) => { event.preventDefault(); setDragActive(true); } : undefined}
                  onDragLeave={target && !review ? (event) => {
                    if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) {
                      setDragActive(false);
                    }
                  } : undefined}>
                  <YearHeader year={year} credits={count} future={future} deficit={target && transferred < required ? originalDeficit : 0} />
                  <div className={styles.yearActivities}>
                    {future && <p className={styles.future}>ไม่สามารถย้ายหน่วยกิต<br />ไปยังปีถัดไปได้</p>}
                    {(crossRound ? previousRecords : currentRecords)[i].map((activity, index) => (
                      <ActivityRow key={index} activity={activity} year={year} initiallyExpanded={!crossRound && target && index === 0} />
                    ))}
                    {target && <>
                      <p className={styles.compensation}>ชดเชย {required} หน่วยกิต <span>{transferred}/{required}</span></p>
                      {(dragActive || crossRound) && <div className={styles.dropLine} />}
                      {moved.map((activity) => <ActivityRow key={activity.id} activity={activity} year={year} initiallyExpanded={!crossRound}
                        onRemove={review ? undefined : () => setPlan((previous) => {
                          const next = { ...previous };
                          delete next[activity.id];
                          return next;
                        })} />)}
                      {preview && <div aria-hidden className={styles.dragPreview}>
                        <ActivityRow activity={preview} year={year} initiallyExpanded />
                      </div>}
                      {!review && <button type="button" className={styles.dropZone} data-active={dragActive || undefined} onClick={() => setSelection(moved.map(({ id }) => id))}>
                        <Plus size={16} aria-hidden /><span>ลากกิจกรรมมาวาง<br />หรือกดเลือกกิจกรรม</span>
                      </button>}
                    </>}
                  </div>
                </div>;
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
    {selection && <RequestDialog title={PICKER_TITLE} className={styles.picker} onClose={() => setSelection(null)} hideClose>
      <h2>{PICKER_TITLE}</h2>
      <div className={styles.pickerList}>
        {options.map((activity) => {
          const checked = selection.includes(activity.id);
          return <label key={activity.id}>
            <span className={`${shell.checkWrap} ${styles.pickerCheck}`}>
              <input className={shell.checkInput} type="checkbox" checked={checked} onChange={(event) => {
                setSelection(event.target.checked ? [...selection, activity.id] : selection.filter((id) => id !== activity.id));
              }} />
              <span className={`${shell.checkFace} ${checked ? shell.checkFaceOn : ""}`} aria-hidden="true">
                {checked && <Check size={16} strokeWidth={2.5} />}
              </span>
            </span>
            <span>{activity.title}</span><span>{activity.credits} หน่วยกิต</span>
          </label>;
        })}
        {options.length === 0 && <p>ไม่มีกิจกรรมที่โอนย้ายได้</p>}
      </div>
      <p className={styles.compensation}>ชดเชย {required} หน่วยกิต <span>{options.reduce((sum, item) => sum + (selection.includes(item.id) ? item.credits : 0), 0)}/{required}</span></p>
      <div className={styles.dialogActions}>
        <button type="button" className={shell.btnOutline} onClick={() => setSelection(null)}>ยกเลิก</button>
        <button type="button" className={shell.btnPrimary} onClick={applySelection}>บันทึก</button>
      </div>
    </RequestDialog>}
    {showWarning && <Sap29TransferWarning title={PICKER_TITLE} onCancel={() => setShowWarning(false)} onConfirm={() => save(true)} />}
  </section>;
}
