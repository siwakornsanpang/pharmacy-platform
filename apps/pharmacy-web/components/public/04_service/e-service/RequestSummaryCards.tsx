"use client";

import Link from "next/link";
import { Hourglass, MapPin, Pencil, Receipt, ScrollText } from "lucide-react";
import type { EServiceModule } from "./eServiceConfig";
import shell from "./EServiceShell.module.css";
import summary from "./pages/RequestSummary.module.css";

const formatMoney = (value: number) =>
  value.toLocaleString("th-TH", { minimumFractionDigits: 2 });

export type RequestItemRow = {
  item: string;
  qty?: number | null;
  price?: number;
  muted?: boolean;
  bold?: boolean;
  cellClassName?: string;
};

export function RequestItemLabel({ item, formCode }: { item: string; formCode?: string }) {
  if (!formCode || !item.startsWith(`${formCode} `)) return item;

  return <><span className={shell.requestItemCode}>{formCode}</span>{" "}{item.slice(formCode.length + 1)}</>;
}

export function RequestNumberHeading({ requestNo, iconVariant }: {
  requestNo: string;
  iconVariant?: EServiceModule["requestIcon"];
}) {
  return (
    <h2 className={`${shell.cardTitle} ThaiFont`}>
      {iconVariant === "scroll" ? (
        <ScrollText size={24} color="var(--es-olive)" strokeWidth={1.5} aria-hidden />
      ) : (
        <Receipt size={18} color="var(--es-olive)" aria-hidden />
      )}{" "}
      หมายเลขคำขอ {requestNo}
    </h2>
  );
}

export function RequestItemsCard({
  requestNo,
  rows,
  withPrice = false,
  fees,
  total,
  cardClassName,
  tableClassName,
  qtyAlign = "center",
  iconVariant = "receipt",
  formCode,
}: {
  requestNo: string;
  rows: RequestItemRow[];
  withPrice?: boolean;
  fees?: { label: string; qty: number; price: number }[];
  total?: number;
  cardClassName?: string;
  tableClassName?: string;
  qtyAlign?: "center" | "right";
  iconVariant?: EServiceModule["requestIcon"];
  formCode?: string;
}) {
  const colSpan = withPrice ? 3 : 2;
  return (
    <section className={`${shell.card}${cardClassName ? ` ${cardClassName}` : ""}`}>
      <RequestNumberHeading requestNo={requestNo} iconVariant={iconVariant} />
      <div className={shell.tableWrap} style={{ marginTop: "0.75rem" }}>
        <table className={`${shell.table}${tableClassName ? ` ${tableClassName}` : ""}`}>
          <thead>
            <tr className="ThaiFont">
              <th>รายการ</th>
              <th style={{ width: 120, textAlign: qtyAlign }}>จำนวน</th>
              {withPrice && <th style={{ width: 130, textAlign: "right" }}>ราคา</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const spanFull = row.bold && row.qty === undefined && row.price === undefined;
              return (
                <tr key={`${row.item}-${index}`} className="ThaiFont">
                  {spanFull ? (
                    <td colSpan={colSpan} style={{ fontWeight: 600 }}>
                      {row.item}
                    </td>
                  ) : (
                    <>
                      <td
                        className={row.cellClassName ?? (row.muted ? summary.orderItem : undefined)}
                        style={row.bold ? { fontWeight: 600 } : undefined}
                      >
                        <RequestItemLabel item={row.item} formCode={formCode} />
                      </td>
                      <td style={{ textAlign: qtyAlign }}>{row.qty ?? null}</td>
                      {withPrice && (
                        <td style={{ textAlign: "right" }}>
                          {row.price !== undefined ? formatMoney(row.price) : null}
                        </td>
                      )}
                    </>
                  )}
                </tr>
              );
            })}
            {fees && fees.length > 0 && (
              <>
                <tr aria-hidden>
                  <td colSpan={colSpan} className={shell.paySepCell} />
                </tr>
                {fees.map((fee) => (
                  <tr key={fee.label} className="ThaiFont">
                    <td>{fee.label}</td>
                    <td style={{ textAlign: qtyAlign }}>{fee.qty}</td>
                    {withPrice && (
                      <td style={{ textAlign: "right" }}>{formatMoney(fee.price)}</td>
                    )}
                  </tr>
                ))}
              </>
            )}
          </tbody>
        </table>
      </div>
      {total !== undefined && withPrice && (
        <div className={`${shell.payTotalBar} ThaiFont`}>
          <strong>ยอดชำระรวม</strong>
          <strong>{formatMoney(total)}</strong>
        </div>
      )}
    </section>
  );
}

export function ShippingAddressCard({
  name,
  phone,
  lines,
  onEdit,
}: {
  name: string;
  phone: string;
  lines: string[];
  onEdit?: () => void;
}) {
  return (
    <section className={shell.card}>
      <div className={shell.cardHead}>
        <h2 className={`${shell.cardTitle} ThaiFont`}>
          <MapPin size={18} color="var(--es-olive)" aria-hidden /> ที่อยู่จัดส่ง
        </h2>
        {onEdit && (
          <button
            type="button"
            className={`${shell.linkBtn} ThaiFont`}
            onClick={onEdit}
          >
            <Pencil size={14} /> เปลี่ยนที่อยู่
          </button>
        )}
      </div>
      <div className={`${shell.infoBox} ThaiFont`} style={{ marginTop: "0.75rem" }}>
        <div className={shell.shipInfoName}>
          <strong>{name}</strong>
          <span className={shell.savedCardSep} />
          <span>{phone}</span>
        </div>
        {lines.map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>
    </section>
  );
}

export function ProcessingStatusBanner({
  label = "กำลังดำเนินการ",
  detail = "ใช้เวลาดำเนินการ 2-3 วัน",
  plain = false,
  className,
}: {
  label?: string;
  detail?: string;
  plain?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`${shell.statusBanner}${plain ? ` ${summary.status}` : ""}${className ? ` ${className}` : ""} ThaiFont`}
      role="status"
    >
      <Hourglass size={18} color="var(--es-warning)" aria-hidden />
      {label} {detail}
    </div>
  );
}

export function HistoryBackLink({
  href,
  className,
}: {
  href: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`${shell.btnOutline}${className ? ` ${className}` : ` ${summary.historyLink}`} ThaiFont`}
    >
      กลับไปหน้าประวัติ
    </Link>
  );
}

export function mobileHistoryFooter(module: EServiceModule, href: string) {
  return {
    mobileFooterOnly: true,
    footerMeta: { title: module.title },
    footerActions: [
      { label: "กลับไปหน้าประวัติ", href, variant: "outline" as const },
    ],
  };
}
