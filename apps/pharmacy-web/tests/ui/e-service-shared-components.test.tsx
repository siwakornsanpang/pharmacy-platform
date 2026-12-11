import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import PromptPayCard, {
  PromptPayFlowModals,
  usePromptPayFlow,
} from "../../components/public/04_service/e-service/PromptPayCard";
import { PaymentInfoCard } from "../../components/public/04_service/e-service/PaymentCards";
import {
  HistoryBackLink,
  ProcessingStatusBanner,
  RequestItemsCard,
  ShippingAddressCard,
} from "../../components/public/04_service/e-service/RequestSummaryCards";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function PromptPayHarness({ onSuccess }: { onSuccess: () => void }) {
  const { phase, seconds, start } = usePromptPayFlow({ onSuccess });
  return (
    <div>
      <span data-testid="phase">{phase}</span>
      <button type="button" onClick={start} disabled={phase !== "form"}>
        ชำระเงิน
      </button>
      {phase !== "form" && <PromptPayCard seconds={seconds} />}
      <PromptPayFlowModals phase={phase} />
    </div>
  );
}

describe("usePromptPayFlow and PromptPayFlowModals", () => {
  it("transitions form -> qr -> checking -> success and calls onSuccess", () => {
    vi.useFakeTimers();
    const onSuccess = vi.fn();
    render(<PromptPayHarness onSuccess={onSuccess} />);

    expect(screen.getByTestId("phase")).toHaveTextContent("form");
    fireEvent.click(screen.getByRole("button", { name: "ชำระเงิน" }));
    expect(screen.getByTestId("phase")).toHaveTextContent("qr");
    expect(screen.getByText("14:59")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId("phase")).toHaveTextContent("checking");
    expect(screen.getByRole("dialog")).toHaveTextContent("กำลังตรวจสอบการชำระเงิน");

    act(() => {
      vi.advanceTimersByTime(1800);
    });
    expect(screen.getByTestId("phase")).toHaveTextContent("success");
    expect(screen.getByRole("dialog")).toHaveTextContent("ชำระเงินเรียบร้อย");
    expect(onSuccess).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1600);
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });
});

describe("shared summary and payment cards", () => {
  it("renders RequestItemsCard in summary and payment-with-fees modes", () => {
    const { rerender } = render(
      <RequestItemsCard
        requestNo="2569/009"
        rows={[
          { item: "สภ.46 คำขอกำหนดและรับรองหน่วยกิตการศึกษาต่อเนื่องฯ", bold: true },
          { item: "3 หน่วยกิต - การนำเสนอผลงาน", qty: 1, muted: true },
        ]}
      />,
    );
    expect(screen.getByRole("heading", { name: "หมายเลขคำขอ 2569/009" })).toBeInTheDocument();
    expect(screen.getByText("3 หน่วยกิต - การนำเสนอผลงาน")).toBeInTheDocument();
    expect(screen.queryByText("ยอดชำระรวม")).not.toBeInTheDocument();

    rerender(
      <RequestItemsCard
        requestNo="2569/009"
        withPrice
        rows={[
          { item: "สภ.46 คำขอกำหนดและรับรองหน่วยกิตการศึกษาต่อเนื่องฯ", bold: true },
          { item: "3 หน่วยกิต - การนำเสนอผลงาน", qty: 1, price: 200, muted: true },
        ]}
        fees={[
          { label: "ค่าธรรมเนียม", qty: 1, price: 0 },
          { label: "ค่าจัดส่ง", qty: 1, price: 0 },
        ]}
        total={200}
      />,
    );
    expect(screen.getByText("ยอดชำระรวม")).toBeInTheDocument();
    expect(screen.getAllByText("200.00")).toHaveLength(2);
  });

  it("renders PaymentInfoCard, ShippingAddressCard, ProcessingStatusBanner, and HistoryBackLink", () => {
    const onEdit = vi.fn();
    render(
      <>
        <ProcessingStatusBanner />
        <ShippingAddressCard
          name="คุณสมชาย รักชาติ"
          phone="081-2154-161"
          lines={["123 ถนนมิตรภาพ"]}
          onEdit={onEdit}
        />
        <PaymentInfoCard total={400} paidAt="04-01-2026 16:00" refundStatus="กำลังคืนเงิน" />
        <HistoryBackLink href="/service/e-service/sap-46/history" />
      </>,
    );

    expect(screen.getByText(/กำลังดำเนินการ ใช้เวลาดำเนินการ 2-3 วัน/)).toBeInTheDocument();
    expect(screen.getByText("400 บาท")).toBeInTheDocument();
    expect(screen.getByText("สถานะคืนเงิน : กำลังคืนเงิน")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "เปลี่ยนที่อยู่" }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "กลับไปหน้าประวัติ" })).toHaveAttribute(
      "href",
      "/service/e-service/sap-46/history",
    );
  });
});
