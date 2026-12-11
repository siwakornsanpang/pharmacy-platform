"use client";

import { startTransition, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import DatePicker from "@/components/ui/DatePicker";
import type { EServiceModule } from "../eServiceConfig";
import EServiceShell from "../EServiceShell";
import EsCheckbox from "../EsCheckbox";
import MemberProfileFields from "../MemberProfileFields";
import { MOCK_COURSES } from "../mockData";
import { loadSap33Selection, saveSap33Selection } from "../selectionStorage";
import useMobileEService from "../useMobileEService";
import { COURSE_FLOWS } from "../courseFlows";
import styles from "./Sap33ApplyPage.module.css";

const icons = "/images/public/service/sap33";

type FilterOptions = {
  start: string;
  end: string;
  course: string[];
  branch: string[];
};
type Courses = typeof MOCK_COURSES;
const filterOptions = (courses: Courses) => ({
  course: [...new Set(courses.map(({ course }) => course))],
  branch: [...new Set(courses.map(({ branch }) => branch))],
});

function RequestStatus({ requestNumber, firstLabel }: { requestNumber?: number; firstLabel: string }) {
  return (
    <span className={requestNumber ? styles.repeated : styles.firstRequest}>
      {requestNumber ? `คำขอครั้งที่ ${requestNumber}` : firstLabel}
    </span>
  );
}

function CourseFilter({
  initial,
  options,
  branchLabel,
  dateLabel,
  onApply,
  onClose,
}: {
  initial: FilterOptions;
  options: ReturnType<typeof filterOptions>;
  branchLabel: string | null;
  dateLabel: string;
  onApply: (filters: FilterOptions) => void;
  onClose: () => void;
}) {
  const [filters, setFilters] = useState(initial);
  const [openField, setOpenField] = useState<"course" | "branch" | null>(null);
  const [mobile] = useState(() => window.matchMedia?.("(max-width: 640px)").matches ?? false);
  const panelRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (mobile && !panel?.open) panel?.showModal();
    headingRef.current?.focus({ preventScroll: true });
    if (!mobile) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [mobile]);

  const dismiss = () => {
    if (mobile) panelRef.current?.close();
    onClose();
  };

  const handleEscape = () => {
    if (openField) setOpenField(null);
    else dismiss();
  };

  return (
    <>
      {!mobile && <div aria-hidden="true" className={styles.filterBackdrop} onClick={dismiss} />}
      <dialog
        ref={panelRef}
        open={mobile ? undefined : true}
        aria-labelledby="sap33-filter-title"
        id="sap33-filter"
        className={styles.filterPanel}
        onCancel={(event) => {
          if (event.defaultPrevented || event.target !== event.currentTarget) return;
          event.preventDefault();
          handleEscape();
        }}
        onClick={(event) => {
          if (!mobile || event.target !== event.currentTarget) return;
          const { left, top, right, bottom } = event.currentTarget.getBoundingClientRect();
          if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dismiss();
        }}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.defaultPrevented) return;
          if (event.target instanceof Element && event.target.closest("dialog") !== event.currentTarget) return;
          event.preventDefault();
          handleEscape();
        }}
      >
        <div>
          <h3 ref={headingRef} id="sap33-filter-title" tabIndex={-1}>{dateLabel}</h3>
          <div className={styles.dateFields} onFocusCapture={() => setOpenField(null)}>
            {(["start", "end"] as const).map((key) => {
              const isStart = key === "start";
              const label = isStart ? "ตั้งแต่วันที่" : "ถึงวันที่";
              const id = `sap33-date-${key}`;
              const onChange = (value: string) => setFilters((current) => ({ ...current, [key]: value }));
              return (
                <div key={key} className={styles.dateField}>
                  <div className={styles.dateLabel}>
                    <label htmlFor={id}>{label}</label>
                    {filters[key] && (
                      <button type="button" aria-label={`ล้าง${label}`} onClick={() => {
                        onChange("");
                        document.getElementById(id)?.focus();
                      }}>ล้าง</button>
                    )}
                  </div>
                  <DatePicker
                    id={id}
                    label={label}
                    placeholder={isStart ? "01/01/2554" : "01/01/2569"}
                    value={filters[key]}
                    min={isStart ? undefined : filters.start || undefined}
                    max={isStart ? filters.end || undefined : undefined}
                    onChange={onChange}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {(branchLabel ? ["course", "branch"] as const : ["course"] as const).map((key) => {
          const label = key === "course" ? "หลักสูตร" : branchLabel;
          const fieldOptions = options[key];
          const selected = filters[key];
          const all = selected.length === fieldOptions.length;
          return (
            <div key={key} className={styles.filterField}>
              <span>{label}</span>
              <button
                type="button"
                className={styles.selectButton}
                aria-label={`${label} ${all ? "ทั้งหมด" : `เลือก ${selected.length}`}`}
                aria-controls={openField === key ? `sap33-${key}-options` : undefined}
                aria-expanded={openField === key}
                onClick={() => setOpenField(openField === key ? null : key)}
              >
                <span>{all ? "ทั้งหมด" : <>เลือก <b>{selected.length}</b></>}</span>
                <Image unoptimized src={`${icons}-chevron.svg`} alt="" width={10.3333} height={5.66667} />
              </button>
              {openField === key && (
                <div id={`sap33-${key}-options`} className={styles.options}>
                  <label>
                    <input
                      type="checkbox"
                      checked={all}
                      onChange={() => setFilters((current) => ({ ...current, [key]: all ? [] : fieldOptions }))}
                    />
                    ทั้งหมด
                  </label>
                  {fieldOptions.map((option) => (
                    <label key={option}>
                      <input
                        type="checkbox"
                        checked={selected.includes(option)}
                        onChange={() => setFilters((current) => {
                          const previous = current[key];
                          const next = previous.includes(option)
                            ? previous.filter((item) => item !== option)
                            : [...previous, option];
                          return { ...current, [key]: next };
                        })}
                      />
                      {option === "-" ? "ไม่มีประกาศนียบัตรสาขา" : option}
                    </label>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        <div className={styles.filterActions}>
          <button type="button" className={styles.cancel} onClick={dismiss}>ยกเลิก</button>
          <button type="button" className={styles.confirm} onClick={() => {
            if (mobile) panelRef.current?.close();
            onApply(filters);
          }}>ยืนยัน</button>
        </div>
      </dialog>
    </>
  );
}

export default function Sap33ApplyPage({ module }: { module: EServiceModule }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [showFilter, setShowFilter] = useState(false);
  const flow = COURSE_FLOWS[module.slug] ?? COURSE_FLOWS["sap-33"];
  const courses = flow.courses;
  const options = filterOptions(courses);
  const mobile = useMobileEService();
  const searchLabel = mobile && module.slug === "sap-28" ? COURSE_FLOWS["sap-33"].searchLabel : flow.searchLabel;
  const [filters, setFilters] = useState<FilterOptions>(() => ({ start: "", end: "", ...options }));
  const filterButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const saved = loadSap33Selection(module.slug);
    if (saved) startTransition(() => setSelected(saved.ids));
  }, [module.slug]);

  const normalizedQuery = query.trim().toLocaleLowerCase("th");
  const rows = courses.filter((row) => {
    return (!normalizedQuery || [row.course, row.branch].some(
      (text) => text.toLocaleLowerCase("th").includes(normalizedQuery),
    )) && (!filters.start || row.lastDate >= filters.start)
      && (!filters.end || row.firstDate <= filters.end)
      && filters.course.includes(row.course)
      && filters.branch.includes(row.branch);
  });
  const suggestions = normalizedQuery ? [...new Set(rows.map((row) =>
    row.course.toLocaleLowerCase("th").includes(normalizedQuery) ? row.course : row.branch,
  ))] : [];
  const allVisibleSelected = rows.length > 0 && rows.every((row) => selected.includes(row.id));

  const toggle = (id: string) => {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const toggleAllVisible = () => {
    const visibleIds: string[] = rows.map((row) => row.id);
    setSelected((current) => allVisibleSelected
      ? current.filter((id) => !visibleIds.includes(id))
      : [...new Set([...current, ...visibleIds])]);
  };

  const saveAndContinue = (step: "payment" | "history") => {
    const chosen = courses.filter((course) => selected.includes(course.id));
    if (step === "payment" && !chosen.length) return;
    saveSap33Selection({ ids: selected, courses: chosen, feePerItem: flow.feePerItem, total: chosen.length * flow.feePerItem }, module.slug);
    router.push(`/service/e-service/${module.slug}/${step}`);
  };

  const closeFilter = () => {
    setShowFilter(false);
    filterButton.current?.focus();
  };

  return (
    <EServiceShell
      module={module}
      activeStep="apply"
      requestNo={module.requestNo}
      breadcrumbs={[
        { label: "หน้าแรก", href: "/home" },
        { label: "งานบริการ", href: "/service" },
        { label: flow.crumb },
      ]}
      footerMeta={{ title: module.title }}
      footerActions={[
        { label: "บันทึกแบบร่าง", variant: "outline", onClick: () => saveAndContinue("history") },
        { label: "ต่อไป", variant: "primary", disabled: !selected.length, onClick: () => saveAndContinue("payment") },
      ]}
    >
      <section className={`${styles.profile} ThaiFont`} aria-labelledby="sap33-personal-details">
        <h2 id="sap33-personal-details">ข้อมูลส่วนตัว</h2>
        <MemberProfileFields className={styles.profileFields} />
      </section>
      <section className={`${styles.card} ThaiFont`} data-announcement={module.slug === "sap-28" || undefined} aria-labelledby="sap33-course-title">
        <div className={styles.cardHead}>
          <h2 id="sap33-course-title" className={styles.title}>
            {flow.heading}{" "}
            <span aria-live="polite">{selected.length > 0 ? `(เลือกแล้ว ${selected.length})` : ""}</span>
          </h2>
          <div className={styles.tools}>
            <div
              className={styles.search}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setShowSuggestions(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape" || (event.key === "Enter" && event.target instanceof HTMLInputElement)) {
                  setShowSuggestions(false);
                }
              }}
            >
              <input
                id="sap33-course-query"
                className="ThaiFont"
                value={query}
                aria-label={searchLabel}
                placeholder={searchLabel}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
              />
              <label className={styles.searchIcon} htmlFor="sap33-course-query" aria-hidden="true">
                <Image unoptimized src={`${icons}-search-circle.svg`} alt="" width={19.4768} height={19.477} />
                <Image unoptimized src={`${icons}-search-handle.svg`} alt="" width={5.02405} height={5.01475} />
              </label>
              {showSuggestions && suggestions.length > 0 && (
                <ul className={styles.suggestions} aria-label="ผลการค้นหา">
                  {suggestions.map((suggestion) => (
                    <li key={suggestion}>
                      <button type="button" onClick={() => { setQuery(suggestion); setShowSuggestions(false); }}>
                        {suggestion}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button
              ref={filterButton}
              type="button"
              className={styles.filterButton}
              aria-label="กรอง"
              aria-haspopup="dialog"
              aria-expanded={showFilter}
              aria-controls={showFilter ? "sap33-filter" : undefined}
              onClick={() => setShowFilter(!showFilter)}
            >
              <Image unoptimized src={`${icons}-filter.svg`} alt="" width={24} height={24} />
            </button>
            {showFilter && <CourseFilter initial={filters} options={options} branchLabel={flow.columns.branch} dateLabel={flow.columns.date} onClose={closeFilter} onApply={(value) => {
              setFilters(value);
              closeFilter();
            }} />}
          </div>
        </div>

        <table className={styles.table} aria-label="หลักสูตร">
          <colgroup>
            <col className={styles.checkboxCol} /><col className={styles.courseCol} />
            {flow.columns.branch && <col className={styles.branchCol} />}<col className={styles.batchCol} />
            <col className={styles.dateCol} /><col className={styles.statusCol} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">
                <EsCheckbox
                  checked={allVisibleSelected}
                  indeterminate={!allVisibleSelected && rows.some((row) => selected.includes(row.id))}
                  onChange={toggleAllVisible}
                  aria-label="เลือกทั้งหมด"
                />
              </th>
              <th scope="col">หลักสูตร</th>
              {flow.columns.branch && <th scope="col">{flow.columns.branch}</th>}
              <th scope="col">{flow.columns.batch}</th>
              <th scope="col">{flow.columns.date}</th>
              <th scope="col">คำขอครั้งที่</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td><EsCheckbox checked={selected.includes(row.id)} onChange={() => toggle(row.id)} aria-label={`เลือก ${row.course} ${row.branch}`} /></td>
                <td>{row.course}</td>{flow.columns.branch && <td>{row.branch}</td>}<td>{row.batch}</td>
                <td>{row.date.replace(" - ", " -\n")}</td><td><RequestStatus requestNumber={row.requestNumber} firstLabel={module.slug === "sap-28" ? "ยังไม่มีคำขอ" : "ยังไม่เคยขอ"} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className={styles.courseCards} aria-label="หลักสูตร">
          {rows.map((row) => (
            <li className={styles.courseCard} key={row.id}>
              <div className={styles.cardSummary}>
                <EsCheckbox checked={selected.includes(row.id)} onChange={() => toggle(row.id)} aria-label={`เลือก ${row.course} ${row.branch}`} />
                <div>
                  <h3>{row.course}</h3>
                  {row.branch && <p>{row.branch}</p>}
                  <RequestStatus requestNumber={row.requestNumber} firstLabel="ยังไม่มีคำขอ" />
                </div>
              </div>
              <dl><div><dt>{flow.columns.batch === "รุ่น" ? "รุ่นที่" : flow.columns.batch}</dt><dd>{row.batch}</dd></div><div><dt>{flow.columns.date}</dt><dd>{row.date}</dd></div></dl>
            </li>
          ))}
        </ul>
        {rows.length === 0 && <p className={styles.empty} role="status">ไม่พบหลักสูตร</p>}
      </section>
    </EServiceShell>
  );
}
