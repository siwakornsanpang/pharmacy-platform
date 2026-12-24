import { useEffect, useRef, useState } from "react";
import { Copy, FlaskConical, Hourglass, CircleCheck, CircleX } from "lucide-react";
import PromptPayCard from "@/components/public/04_service/e-service/PromptPayCard";
import { formatMoney } from "@/lib/conference/checkout";
import type { EventOrder } from "@/lib/conference/types";
import ui from "./conference-payment.module.css";

export type MockPhase = "checking" | "failed" | "success";

function Feedback({ phase, retry }: { phase: MockPhase; retry: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={ui.mockDialog}
      aria-labelledby="mock-title"
      aria-describedby="mock-info"
      onCancel={(e) => e.preventDefault()}
    >
      <div role="status">
        {phase === "checking" ? (
          <Hourglass size={48} color="#94620c" aria-hidden />
        ) : phase === "success" ? (
          <CircleCheck size={52} color="#09734c" aria-hidden />
        ) : (
          <CircleX size={52} color="#ae322d" aria-hidden />
        )}
        <h2 id="mock-title">
          {phase === "checking"
            ? "กำลังตรวจสอบการชำระเงิน"
            : phase === "success"
              ? "ชำระเงินจำลองสำเร็จ"
              : "จำลองการชำระเงินไม่สำเร็จ"}
        </h2>
        <p id="mock-info">
          {phase === "checking"
            ? "กรุณารอสักครู่"
            : phase === "success"
              ? "กำลังเปิดบัตรเข้างานของคุณ"
              : "ลองอีกครั้งได้ในเวลาที่เหลือ โดยใช้คำสั่งซื้อเดิม"}
        </p>
      </div>
      {phase === "failed" && (
        <button type="button" onClick={retry}>
          ลองอีกครั้ง
        </button>
      )}
    </dialog>
  );
}

export function MockPayment({
  order,
  seconds,
  phase,
  retry,
}: {
  order: EventOrder;
  seconds: number;
  phase?: MockPhase;
  retry: () => void;
}) {
  const [copyLabel, setCopyLabel] = useState("คัดลอก");
  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(order.number);
      setCopyLabel("คัดลอกแล้ว");
    } catch {
      setCopyLabel("กรุณาเลือกและคัดลอกเลขเอง");
    }
  }
  return (
    <>
      <PromptPayCard
        seconds={seconds}
        label="จำลองการชำระเงิน"
        className={`${ui.simulator} ThaiFont`}
        amount={
          <div className={ui.mockBody}>
            <div>ยอดชำระรวม</div>
            <div className={ui.mockAmount}>
              {order.currency === "THB" ? (
                <>
                  {Number(order.totalAmount).toLocaleString("th-TH", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  <small>บาท</small>
                </>
              ) : (
                formatMoney(order.totalAmount, order.currency)
              )}
            </div>
          </div>
        }
      >
        <p className={ui.mockNote}>
          <FlaskConical size={17} aria-hidden />
          QR ตัวอย่าง สแกนชำระเงินจริงไม่ได้
        </p>
        <div className={ui.mockDetails}>
          <div>
            <h2>รายละเอียดคำสั่งซื้อ</h2>
            <small>{order.items.length} รายการ</small>
          </div>
          {[...order.items]
            .sort((a, b) => Number(b.kind === "primary") - Number(a.kind === "primary"))
            .map((i) => (
              <div className={ui.mockItem} key={i.ticketTypeId}>
                {i.ticketName}
                <strong>{formatMoney(i.amount, order.currency)}</strong>
              </div>
            ))}
          <div>
            <small>เลขที่คำสั่งซื้อ</small>
            <button type="button" onClick={copyNumber} aria-label="คัดลอกเลขที่คำสั่งซื้อ">
              <Copy size={17} aria-hidden />
              <span aria-live="polite">{copyLabel}</span>
            </button>
          </div>
          <span className={ui.orderNumber}>{order.number}</span>
        </div>
      </PromptPayCard>
      {phase && <Feedback phase={phase} retry={retry} />}
    </>
  );
}
