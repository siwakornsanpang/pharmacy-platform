import { MOCK_PAID_AT } from "../../mockData";

// สภ.70/1 คำขอการรับประเมินความรู้ทางการศึกษาต่อเนื่องฯ — ข้อมูลตัวอย่าง (Figma 377:51422)
export const SAP701_FORM = "สภ.70/1 คำขอการรับประเมินความรู้ทางการศึกษาต่อเนื่องฯ";

/** เกณฑ์: ปีละอย่างน้อย 10 หน่วยกิต รวม 5 ปีอย่างน้อย 100 หน่วยกิต (ปีที่ขาดแสดงตัวแดง — Figma note 409:33064) */
export const SAP701_MIN_PER_YEAR = 10;
export const SAP701_MIN_TOTAL = 100;

export type CreditRound = {
  id: string;
  label: string;
  period: string;
  overdue: string;
  years: { year: number; credits: number }[];
};

/** S1: รอบที่ขาดหน่วยกิต (ข้อมูลดึงจากระบบ CPE) */
export const SAP701_ROUND: CreditRound = {
  id: "round-2",
  label: "รอบที่ 2",
  period: "2564-2568",
  overdue: "1 ปี 2 เดือน",
  years: [
    { year: 2564, credits: 12 },
    { year: 2565, credits: 15 },
    { year: 2566, credits: 8 },
    { year: 2567, credits: 10 },
    { year: 2568, credits: 25 },
  ],
};

/** S4: หน่วยกิตหลังปรับจากผลสอบผ่าน (ทุกปี >= 10 และรวม 100 หน่วยกิต) */
export const SAP701_ADJUSTED: CreditRound = {
  ...SAP701_ROUND,
  years: [
    { year: 2564, credits: 20 },
    { year: 2565, credits: 15 },
    { year: 2566, credits: 10 },
    { year: 2567, credits: 30 },
    { year: 2568, credits: 25 },
  ],
};

export const creditTotal = (round: CreditRound) => round.years.reduce((sum, y) => sum + y.credits, 0);

/** ค่าธรรมเนียมตามเงื่อนไขในหน้า S1 ข้อ 2 */
export const SAP701_FEES = [
  { item: "ค่าสมัครสอบ จำนวน 2 ชุดวิชา", qty: 2, price: 2000 },
  { item: "ค่าเก็บหน่วยกิตชดเชย", qty: 1, price: 1000 },
  { item: "ค่าเก็บหน่วยกิตชดเชยครบเกิน 1 ปี", qty: 1, price: 1000 },
];
export const SAP701_TOTAL = SAP701_FEES.reduce((sum, row) => sum + row.price, 0);

export const SAP701_REVIEW = {
  examWindow: "1 มิถุนายน 2569 - 31 ธันวาคม 2569",
  reviewedOn: "01/12/2569",
  paidAt: MOCK_PAID_AT,
};

export type Sap701ReviewState = "approved" | "waiting";
export type Sap701ResultState = "passed" | "expired";
export const parseSap701Review = (state?: string): Sap701ReviewState => (state === "waiting" ? "waiting" : "approved");
export const parseSap701Result = (state?: string): Sap701ResultState => (state === "expired" ? "expired" : "passed");
