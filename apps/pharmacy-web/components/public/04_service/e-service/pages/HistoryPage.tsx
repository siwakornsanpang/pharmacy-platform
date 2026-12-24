"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Filter, MoreHorizontal, Search } from "lucide-react";
import { eServiceHref, type EServiceModule, type EServiceStepId } from "../eServiceConfig";
import EServiceShell from "../EServiceShell";
import { ALL_HISTORY_ROWS, RENEWAL_HISTORY_ROWS, SAP23_HISTORY_ROWS, SAP29_HISTORY_ROWS, type HistoryRow } from "../mockData";
import { FilterModal } from "../modals";
import styles from "../EServiceShell.module.css";

const toneClass = {
  danger: styles.badgeDanger,
  success: styles.badgeSuccess,
  warning: styles.badgeWarning,
  neutral: styles.badgeNeutral,
  action: styles.badgeAction,
} as const;

/**
 * Figma S5: ประวัติ + search/filter + action menus + pagination
 */
export default function HistoryPage({ module, replacement = false, pickup = false }: {
  module: EServiceModule;
  replacement?: boolean;
  pickup?: boolean;
}) {
  const requestHref = (row: HistoryRow, step: EServiceStepId) =>
    step === "detail" && row.href ? row.href : eServiceHref(row.moduleSlug, step, row.moduleSlug === module.slug && row.requestNo === module.requestNo ? { replacement, pickup } : undefined);
  const HistoryTitle = module.slug === "pharmacist-id-card" ? "h1" : "h2";
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [showFilter, setShowFilter] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const isSap12 = module.slug === "sap-12";

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const history = module.slug === "sap-17-1" ? RENEWAL_HISTORY_ROWS
      : module.slug === "sap-23" ? SAP23_HISTORY_ROWS
      : module.slug === "sap-29" ? SAP29_HISTORY_ROWS
      : ALL_HISTORY_ROWS;
    return history.filter((row) => {
      if (q && !`${row.requestNo} ${row.form}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [module.slug, query]);
  const [compactHistory, setCompactHistory] = useState(false);
  useEffect(() => {
    if (!isSap12 || !window.matchMedia) return;
    const media = window.matchMedia("(max-width: 640px)");
    const update = () => setCompactHistory(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [isSap12]);
  const pageSize = compactHistory ? 6 : 10;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <>
      <EServiceShell
        module={module}
        replacement={replacement}
        pickup={pickup}
        activeStep="history"
        showTitle={false}
        breadcrumbs={[
          { label: "หน้าแรก", href: "/home" },
          { label: "งานบริการ", href: "/service" },
          { label: "ประวัติการยื่นคำขอ" },
        ]}
      >
        <div className={styles.historyTop}>
          <HistoryTitle className={`${styles.historyTitle} ThaiFont`}>ประวัติการยื่นคำขอ</HistoryTitle>
          <Link
            href={`/service/e-service/${module.slug}/apply`}
            className={`${styles.btnPrimary} ThaiFont`}
          >
            ยื่นคำขอ
          </Link>
        </div>

        <section className={styles.card}>
          <div className={styles.cardHead}>
            <p className={`${styles.muted} ThaiFont`}>พบจำนวน {rows.length} รายการ</p>
            <div className={styles.cardTools}>
              <label className={styles.searchBox}>
                <Search size={16} />
                <input
                  className="ThaiFont"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="ค้นหาหมายเลขคำขอหรือแบบฟอร์มคำขอ"
                />
              </label>
              <button
                type="button"
                className={styles.iconBtn}
                aria-label="กรอง"
                onClick={() => setShowFilter(true)}
              >
                <Filter size={16} />
              </button>
            </div>
          </div>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr className="ThaiFont">
                  <th>หมายเลขคำขอ</th>
                  <th>วันที่</th>
                  <th>แบบฟอร์มคำขอ</th>
                  <th>สถานะชำระเงิน</th>
                  <th>สถานะดำเนินการ</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr key={row.id} className="ThaiFont">
                    <td>
                      <Link
                        href={requestHref(row, "detail")}
                        className={styles.linkBtn}
                      >
                        {isSap12 && <span className={styles.mobileRequestNo}>หมายเลขคำขอ </span>}
                        {row.requestNo}
                      </Link>
                    </td>
                    <td>{row.date}</td>
                    <td>{row.form}</td>
                    <td>
                      {row.paymentTone === "action" ? (
                        <Link
                          href={requestHref(row, "payment")}
                          className={`${styles.badge} ${styles.badgeAction}`}
                        >
                          {row.paymentStatus}
                        </Link>
                      ) : (
                        <span className={`${styles.badge} ${toneClass[row.paymentTone]}`}>
                          {row.paymentStatus}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`${styles.badge} ${toneClass[row.processTone]}`}>
                        {row.processStatus}
                      </span>
                    </td>
                    <td>
                      <div className={styles.relative}>
                        <button
                          type="button"
                          className={styles.iconBtn}
                          aria-label="เมนู"
                          onClick={() =>
                            setOpenMenu((v) => (v === row.id ? null : row.id))
                          }
                        >
                          <MoreHorizontal size={16} />
                        </button>
                        {openMenu === row.id && (
                          <div className={`${styles.actionMenu} ThaiFont`}>
                            <button
                              type="button"
                              onClick={() => {
                                window.location.href = requestHref(row, "detail");
                              }}
                            >
                              ดูรายละเอียด
                            </button>
                            {row.paymentTone === "danger" || row.paymentTone === "warning" ? (
                              <button
                                type="button"
                                onClick={() => {
                                  window.location.href = requestHref(row, "payment");
                                }}
                              >
                                ชำระเงิน
                              </button>
                            ) : (
                              <button type="button">พิมพ์ใบเสร็จ</button>
                            )}
                            <button type="button">ยกเลิกคำขอ</button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pageCount > 1 && <nav className={`${styles.pagination} ThaiFont`} aria-label="เลือกหน้า">
            <button type="button" className={`${styles.pageBtn} ${styles.pageNav}`} disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}>
              <ChevronLeft size={16} aria-hidden /> Back
            </button>
            {Array.from({ length: pageCount }, (_, index) => index + 1).map((n) => (
              <button key={n} type="button"
                className={`${styles.pageBtn} ${currentPage === n ? styles.pageBtnActive : ""}`}
                aria-current={currentPage === n ? "page" : undefined}
                aria-label={`หน้า ${n}`}
                onClick={() => setPage(n)}>
                {n}
              </button>
            ))}
            <button type="button" className={`${styles.pageBtn} ${styles.pageNav}`} disabled={currentPage >= pageCount}
              onClick={() => setPage(currentPage + 1)}>
              Next <ChevronRight size={16} aria-hidden />
            </button>
          </nav>}
        </section>
      </EServiceShell>

      {showFilter && (
        <FilterModal
          onClose={() => setShowFilter(false)}
          onApply={() => setShowFilter(false)}
        />
      )}
    </>
  );
}
