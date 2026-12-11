export type Round = 2 | 3;
export type TransferPlan = Record<string, number>;

export const TRANSFER_FORM = "สภ.29 คำขอโอนย้ายหน่วยกิตการศึกษาต่อเนื่องฯ";
export const TRANSFER_FEE = 200;
export const CREDIT_MINIMUM = 10;
export const SOURCE_YEAR = 2572;
export const EXAMPLE_SUBMITTED_PLAN: TransferPlan = { drug: 2569 };
export const ROUNDS = {
  2: { firstYear: 2564, credits: [22, 15, 8, 30, 25], deficitYear: 2566 },
  3: { firstYear: 2569, credits: [6, 24, 28, 60, 0], deficitYear: 2569 },
} as const;

export const SEMINAR = "การประชุมเชิงปฏิบัติการ เพื่อพัฒนาสู่คุณภาพการบริบาลเภสัชกรรมชุมชนยุคใหม่";
export const ALLERGY = "โครงการประชุมวิชาการของชมรมร้านขายยาแห่งประเทศไทย จังหวัดอุดรธานี เรื่อง โรคภูมิแพ้ในเด็ก";
export const CHRONIC = "การพัฒนาทักษะการให้คำปรึกษาด้านยารักษาโรคเรื้อรังในร้านยา";
export const ACTIVITIES = [
  { id: "drug", credits: 10, title: "การประเมินและการจัดการอันตรกิริยาของยา (Drug Interactions) ที่พบบ่อย" },
  { id: "rdu", credits: 20, title: "แนวทางการส่งเสริมการใช้ยาอย่างสมเหตุผล (RDU) ในชุมชน" },
  { id: "ai", credits: 15, title: "เทคโนโลยีและปัญญาประดิษฐ์ (AI)กับการปรับตัวของเภสัชกรยุคดิจิทัล" },
  { id: "screening", credits: 10, title: "การคัดกรองและการดูแลผู้ป่วยโรคความดันโลหิตสูงและเบาหวานเบื้องต้น" },
  { id: "migraine", credits: 5, title: "โครงการประชุมวิชาการของชมรมร้านขายยาแห่งประเทศไทย จังหวัดอุดรธานี เรื่อง Pharmacotherapy of Migraine and Cardiac Arrhythmia" },
];
export const CROSS_ROUND_ACTIVITIES = ACTIVITIES.slice(2);

export function roundTitle(round: Round) {
  return round === 3 ? "รอบที่ 3 (รอบปัจจุบัน)" : "รอบที่ 2";
}

export function roundRange(round: Round) {
  const start = ROUNDS[round].firstYear;
  return `${start}-${start + 4}`;
}

export function parseTransferPlan(value: unknown): TransferPlan {
  if (typeof value !== "object" || value === null) return {};
  return Object.fromEntries(ACTIVITIES.flatMap(({ id }) => {
    const year = (value as Record<string, unknown>)[id];
    const canCross = year === ROUNDS[2].deficitYear && CROSS_ROUND_ACTIVITIES.some((item) => item.id === id);
    return canCross || year === ROUNDS[3].deficitYear ? [[id, year]] : [];
  }));
}

export function assignedCredits(plan: TransferPlan, year?: number) {
  return ACTIVITIES.reduce((total, { id, credits }) => (
    plan[id] && (year === undefined || plan[id] === year) ? total + credits : total
  ), 0);
}

export function calculateRound(round: Round, plan: TransferPlan) {
  const { firstYear, credits } = ROUNDS[round];
  return credits.map((base, index) => {
    const year = firstYear + index;
    return year === SOURCE_YEAR ? base - assignedCredits(plan) : base + assignedCredits(plan, year);
  });
}

export function hasIncompleteYears(plan: TransferPlan) {
  return calculateRound(3, plan)[3] < CREDIT_MINIMUM || ([2, 3] as const).some((round) => {
    const { firstYear, credits, deficitYear } = ROUNDS[round];
    return assignedCredits(plan, deficitYear) < (CREDIT_MINIMUM - credits[deficitYear - firstYear]) * 2;
  });
}

const DRAFT_KEY = "e-service:sap-29:draft";
const SUBMITTED_KEY = "e-service:sap-29:submitted";

export function loadTransferPlan(submitted = false): TransferPlan | null {
  try {
    const value = sessionStorage.getItem(submitted ? SUBMITTED_KEY : DRAFT_KEY);
    return value === null ? null : parseTransferPlan(JSON.parse(value));
  } catch {
    return null;
  }
}

export function storeTransferPlan(plan: TransferPlan, submitted = false) {
  try {
    sessionStorage.setItem(submitted ? SUBMITTED_KEY : DRAFT_KEY, JSON.stringify(plan));
    return true;
  } catch {
    return false;
  }
}
