/**
 * สภ.46 คำขอกำหนดและรับรองหน่วยกิตการศึกษาต่อเนื่องฯ — กติกาของแต่ละกิจกรรมตาม Figma S1 (node 372-48765)
 * ผู้ยื่นกรอกข้อมูลที่ใช้พิจารณา ระบบคำนวณหน่วยกิตเบื้องต้นให้เอง (Figma note 409:33076)
 */

export type Sap46Field =
  | { key: string; label: string; kind: "text"; placeholder: string; required: boolean }
  | { key: string; label: string; kind: "select"; options: { value: string; label: string }[]; required: boolean };

export type Sap46Row = Record<string, string> & { evidence: string };

export type Sap46Activity = {
  id: string;
  no: number;
  title: string;
  criteria: string[];
  evidence: string;
  cap: string;
  fields: Sap46Field[];
  creditsRequired: boolean;
  evidenceRequired: boolean;
  /** หน่วยกิตของแถวเดียว */
  rowCredits: (row: Sap46Row) => number;
  /** เพดานหน่วยกิตต่อปีการศึกษาต่อเนื่อง (อาจขึ้นกับค่าในแถว) */
  maxCredits: (rows: Sap46Row[]) => number;
  defaults: Record<string, string>;
};

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ value: String(from + i), label: String(from + i) }));

const topic = (placeholder = "กรุณาระบุหัวข้อ", required = true): Sap46Field => ({ key: "topic", label: "หัวข้อ", kind: "text", placeholder, required });
const course: Sap46Field = { key: "topic", label: "หลักสูตร", kind: "text", placeholder: "ระบุชื่อหลักสูตร", required: true };
const num = (row: Sap46Row, key: string) => Number(row[key]) || 0;

const PUBLICATION_RATES: Record<string, number> = {
  "intl-author": 2,
  "intl-coauthor": 1,
  "local-author": 1,
  "local-coauthor": 0.5,
};

export const SAP46_ACTIVITIES: Sap46Activity[] = [
  {
    id: "a1",
    no: 1,
    title: "การนำเสนอผลงานในการประชุมเชิงวิจัย/คลินิก (Technical/Clinic Conferences)",
    criteria: ["กำหนดให้ชั่วโมงบรรยาย 1 ชั่วโมง เทียบเท่ากับ 1 หน่วยกิตการศึกษาต่อเนื่อง"],
    evidence: "กำหนดการประชุมและใบรับรองผ่านการประชุม",
    cap: "ไม่เกิน 5 หน่วยกิตต่อปีการศึกษาต่อเนื่อง",
    fields: [topic(), { key: "hours", label: "จำนวนชั่วโมง", kind: "select", options: range(1, 8), required: true }],
    creditsRequired: true,
    evidenceRequired: true,
    rowCredits: (row) => num(row, "hours"),
    maxCredits: () => 5,
    defaults: { hours: "1" },
  },
  {
    id: "a2",
    no: 2,
    title: "การเป็นวิทยากรในการประชุมเชิงวิจัย/คลินิก",
    criteria: [
      "กำหนดให้ชั่วโมงบรรยาย 1 ชั่วโมง เทียบเท่ากับ 2 หน่วยกิตการศึกษาต่อเนื่อง กรณีวิทยากรมากกว่าหนึ่งคนในหัวข้อบรรยาย ให้กำหนดหน่วยกิตการศึกษาต่อเนื่องเป็นสองเท่าของหน่วยกิตที่กำหนดในช่องเวลาของหัวข้อที่บรรยาย แล้วหารด้วยจำนวนวิทยากรในหัวข้อที่บรรยาย จะเป็นหน่วยกิตการศึกษาต่อเนื่อง ที่วิทยากรแต่ละคนจะได้รับ",
    ],
    evidence: "กำหนดการประชุมและหนังสือเชิญเป็นวิทยากร",
    cap: "ไม่เกิน 5 หน่วยกิตต่อปีการศึกษาต่อเนื่อง",
    fields: [
      topic("กรุณาระบุหัวข้อ", false),
      { key: "speakers", label: "จำนวนวิทยากร", kind: "select", options: range(1, 10), required: true },
      { key: "hours", label: "จำนวนชั่วโมง", kind: "select", options: range(1, 8), required: true },
    ],
    creditsRequired: false,
    evidenceRequired: false,
    rowCredits: (row) => Math.round(((num(row, "hours") * 2) / Math.max(1, num(row, "speakers"))) * 100) / 100,
    maxCredits: () => 5,
    defaults: { speakers: "1", hours: "1" },
  },
  {
    id: "a3",
    no: 3,
    title: "การตีพิมพ์บทความวิจัย หรือเป็นผู้เขียนบทความในวารสารวิชาการนานาชาติหรือในต่างประเทศ",
    criteria: [
      "บทความในวารสารวิชาการนานาชาติ",
      "• ผู้ตีพิมพ์ กำหนด 2 หน่วยกิตต่อ 1 บทความ",
      "• ผู้ร่วมตีพิมพ์ กำหนด 1 หน่วยกิตต่อ 1 บทความ",
      "บทความในวารสารวิชาการในประเทศ",
      "• ผู้ตีพิมพ์ กำหนด 1 หน่วยกิตต่อ 1 บทความ",
      "• ผู้ร่วมตีพิมพ์ กำหนด 0.5 หน่วยกิตต่อ 1 บทความ",
    ],
    evidence: "บทความวิชาการที่ได้รับการตีพิมพ์",
    cap: "ไม่เกิน 5 หน่วยกิตต่อปีการศึกษาต่อเนื่อง",
    fields: [
      topic("กรุณาระบุหัวข้อ", false),
      {
        key: "role",
        label: "ตำแหน่ง",
        kind: "select",
        required: true,
        options: [
          { value: "local-author", label: "ผู้ตีพิมพ์ (ในประเทศ)" },
          { value: "local-coauthor", label: "ผู้ร่วมตีพิมพ์ (ในประเทศ)" },
          { value: "intl-author", label: "ผู้ตีพิมพ์ (นานาชาติ)" },
          { value: "intl-coauthor", label: "ผู้ร่วมตีพิมพ์ (นานาชาติ)" },
        ],
      },
      { key: "count", label: "จำนวนบทความ", kind: "select", options: range(1, 10), required: true },
    ],
    creditsRequired: false,
    evidenceRequired: false,
    rowCredits: (row) => (PUBLICATION_RATES[row.role] ?? 0) * num(row, "count"),
    maxCredits: () => 5,
    defaults: { role: "local-author", count: "1" },
  },
  {
    id: "a4",
    no: 4,
    title: "การเป็นผู้เขียนบทความหรือผู้ผลิตสื่อที่เผยแพร่สู่สาธารณะ",
    criteria: [
      "• บทความและแผ่นพับ ได้รับหน่วยกิต 0.5 หน่วยกิตต่อเรื่อง",
      "• Infographics หรือ มัลติมีเดียอื่น ได้รับหน่วยกิต 0.5 หน่วยกิตต่อชิ้นงาน",
    ],
    evidence: "สื่อที่ได้รับการเผยแพร่ และข้อมูลของช่องทางที่เผยแพร่",
    cap: "ไม่เกิน 5 หน่วยกิตต่อปีการศึกษาต่อเนื่อง",
    fields: [topic("กรุณาระบุหัวข้อ", false)],
    creditsRequired: false,
    evidenceRequired: false,
    rowCredits: () => 0.5,
    maxCredits: () => 5,
    defaults: {},
  },
  {
    id: "a5",
    no: 5,
    title: "การเป็นอาจารย์แหล่งฝึกของนิสิต นักศึกษาเภสัชศาสตร์",
    criteria: ["กำหนดให้ 1 หน่วยกิต/ผลัด โดยเฉลี่ยตามรายชื่ออาจารย์แหล่งฝึกที่ยื่นขอ"],
    evidence: "หนังสือส่งตัว และตารางหรือหลักสูตรการฝึกปฏิบัติงาน",
    cap: "ไม่เกิน 5 หน่วยกิตต่อปีการศึกษาต่อเนื่อง",
    fields: [
      { key: "topic", label: "สถานที่ปฏิบัติงาน", kind: "text", placeholder: "ระบุสถานที่ปฏิบัติงาน", required: false },
      { key: "rounds", label: "จำนวนผลัด", kind: "select", options: range(1, 10), required: true },
    ],
    creditsRequired: false,
    evidenceRequired: false,
    rowCredits: (row) => num(row, "rounds"),
    maxCredits: () => 5,
    defaults: { rounds: "1" },
  },
  {
    id: "a6",
    no: 6,
    title: "การศึกษาต่อในระดับบัณฑิตศึกษา ในหลักสูตรที่เกี่ยวข้องกับสาขาเภสัชศาสตร์ วิทยาศาสตร์การแพทย์แขนงต่าง ๆ",
    criteria: [
      "• บัณฑิตศึกษาเต็มเวลา Full-time ได้รับหน่วยกิตการศึกษาต่อเนื่อง 10 หน่วยกิตการศึกษาต่อเนื่องต่อปีการศึกษา",
      "• บัณฑิตศึกษานอกเวลา Part-time ได้รับหน่วยกิตการศึกษาต่อเนื่อง 5 หน่วยกิตการศึกษาต่อเนื่องต่อปีการศึกษา",
    ],
    evidence: "หลักฐานการลงทะเบียนเรียนและแนบ Transcript",
    cap: "ขอรับการกำหนดและรับรองหน่วยกิตได้ไม่เกิน 10 หน่วยกิตต่อปีการศึกษาต่อเนื่องสำหรับการศึกษาเต็มเวลา และ ไม่เกิน 5 หน่วยกิตต่อปีการศึกษาต่อเนื่องสำหรับการศึกษานอกเวลา",
    fields: [
      { ...course, required: false },
      { key: "mode", label: "บัณฑิตศึกษา", kind: "select", required: true, options: [{ value: "full", label: "เต็มเวลา" }, { value: "part", label: "นอกเวลา" }] },
    ],
    creditsRequired: false,
    evidenceRequired: false,
    rowCredits: (row) => (row.mode === "part" ? 5 : 10),
    maxCredits: (rows) => (rows.some((row) => row.mode !== "part") ? 10 : 5),
    defaults: { mode: "full" },
  },
  {
    id: "a7",
    no: 7,
    title: "การเข้าศึกษาในหลักสูตรอบรมระยะสั้น (Short course training) เพื่อประกาศนียบัตรวิชาชีพเภสัชกรรม",
    criteria: ["ยื่นขอรับการกำหนดและรับรองหน่วยกิตได้ไม่เกิน 30 หน่วยกิตต่อปีการศึกษาต่อเนื่องต่อหลักสูตร"],
    evidence:
      "หลักฐานการลงทะเบียนเรียนในหลักสูตรและประกาศวิทยาลัยวิชาชีพที่รับผิดชอบการอบรมว่าเป็นผู้ผ่านการอบรมตามหลักสูตร หรือประกาศสภาเภสัชกรรมว่าเป็นผู้ได้รับประกาศนียบัตรวิชาชีพ",
    cap: "ขอรับการกำหนดและรับรองหน่วยกิตได้ไม่เกิน 30 หน่วยกิตต่อปีการศึกษาต่อเนื่อง",
    fields: [{ ...course, required: false }],
    creditsRequired: false,
    evidenceRequired: false,
    rowCredits: () => 30,
    maxCredits: () => 30,
    defaults: {},
  },
  {
    id: "a8",
    no: 8,
    title: "การเข้าศึกษาในหลักสูตรอบรมเพื่อประกาศนียบัตรวิชาชีพชั้นสูง และหลักสูตรวุฒิบัตรทางเภสัชกรรม",
    criteria: ["ยื่นขอรับการกำหนดและรับรองหน่วยกิตได้ไม่เกิน 60 หน่วยกิตต่อปีการศึกษาต่อเนื่องต่อหลักสูตร"],
    evidence:
      "หลักฐานการลงทะเบียนเรียนในหลักสูตรและประกาศวิทยาลัยวิชาชีพที่รับผิดชอบการอบรมว่าเป็นผู้ผ่านการอบรมตามหลักสูตร หรือประกาศสภาเภสัชกรรมว่าเป็นผู้ได้รับประกาศนียบัตรวิชาชีพชั้นสูงหรือวุฒิบัตรแล้วแต่กรณี",
    cap: "ขอรับการกำหนดและรับรองหน่วยกิตได้ไม่เกิน 60 หน่วยกิตต่อปีการศึกษาต่อเนื่อง",
    fields: [{ ...course, required: false }],
    creditsRequired: false,
    evidenceRequired: false,
    rowCredits: () => 60,
    maxCredits: () => 60,
    defaults: {},
  },
  {
    id: "a9",
    no: 9,
    title: "กิจกรรมที่เกี่ยวข้องกับโรคอุบัติใหม่หรือโรคอุบัติซ้ำ โดยให้ความรู้ เป็นจิตอาสา",
    criteria: ["กำหนดให้การปฏิบัติงานหรือกิจกรรม 3 ชั่วโมง เทียบเท่ากับ 1 หน่วยกิตการศึกษาต่อเนื่อง"],
    evidence: "คำขอตามแบบ สภ.77",
    cap: "ขอรับการกำหนดและรับรองหน่วยกิตได้ไม่เกิน 5 หน่วยกิตต่อปีการศึกษาต่อเนื่อง",
    fields: [topic(), { key: "hours", label: "จำนวนชั่วโมง", kind: "select", options: range(3, 30), required: true }],
    creditsRequired: true,
    evidenceRequired: true,
    rowCredits: (row) => Math.floor(num(row, "hours") / 3),
    maxCredits: () => 5,
    defaults: { hours: "3" },
  },
];

export const SAP46_FEE_PER_REQUEST = 200;
export const SAP46_FIRST_REQUEST_NO = 9;
export const SAP46_FORM = "สภ.46 คำขอกำหนดและรับรองหน่วยกิตการศึกษาต่อเนื่องฯ";
const STORAGE_KEY = "eservice:sap-46:request";
const DRAFT_KEY = "eservice:sap-46:draft";

export function formatCredits(value: number) {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);
}

export function emptyRow(activity: Sap46Activity): Sap46Row {
  const row: Record<string, string> = { evidence: "" };
  for (const field of activity.fields) row[field.key] = activity.defaults[field.key] ?? "";
  return row as Sap46Row;
}

/** หน่วยกิตรวมของกิจกรรม (ไม่เกินเพดาน) */
export function activityCredits(activity: Sap46Activity, rows: Sap46Row[]) {
  const sum = rows.reduce((total, row) => total + activity.rowCredits(row), 0);
  return Math.min(sum, activity.maxCredits(rows));
}

export function rowMissing(activity: Sap46Activity, row: Sap46Row) {
  return activity.fields.some((field) => field.required && !row[field.key]?.trim()) || (activity.evidenceRequired && !row.evidence);
}

/** 1 กิจกรรม = 1 คำขอ = 1 หมายเลขคำขอ (Figma note 408:25027, 409:32565) */
export type Sap46Request = {
  requestNo: string;
  activityId: string;
  title: string;
  credits: number;
  rows: Sap46Row[];
};

export function requestNoAt(index: number) {
  return `2569/${String(SAP46_FIRST_REQUEST_NO + index).padStart(3, "0")}`;
}

export function saveSap46Requests(requests: Sap46Request[]) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

/** ตัวอย่างเมื่อยังไม่มีคำขอใน session: ตามเฟรม S3/S4 ที่เป็นกิจกรรมข้อ 2 ได้ 5 หน่วยกิต */
export const SAP46_SAMPLE_REQUESTS: Sap46Request[] = [
  { requestNo: requestNoAt(0), activityId: "a2", title: SAP46_ACTIVITIES[1].title, credits: 5, rows: [] },
];

function readStoredRequests(key: string): Sap46Request[] {
  try {
    const raw = sessionStorage.getItem(key);
    const data: unknown = raw ? JSON.parse(raw) : null;
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function loadSap46Requests() {
  const requests = readStoredRequests(STORAGE_KEY);
  return requests.length ? requests : SAP46_SAMPLE_REQUESTS;
}

export function loadSap46Draft() {
  return Object.fromEntries(readStoredRequests(DRAFT_KEY).map(({ activityId, rows }) => [activityId, rows]));
}

export function saveSap46Draft(requests: Sap46Request[]) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(requests));
  } catch {
    /* ignore */
  }
}

/** ตัวอย่างผลพิจารณาตาม Figma S4 */
export const SAP46_RESULTS = {
  approved: { remark: null as string | null },
  partial: { credits: 4, remark: "[ความเห็นคณะกรรมการ]" },
  rejected: { reason: "[เหตุผลที่ไม่อนุญาตที่เจ้าหน้าที่ระบุกลับมา]" },
  reviewedOn: "01/12/2569",
  paidAt: "04-01-2026 16:00",
};

export type Sap46ResultState = "approved" | "partial" | "rejected";

/** อ่าน ?state= ของหน้าผลพิจารณา (เรียกจาก server component ได้) */
export function parseSap46State(value?: string): Sap46ResultState {
  return value === "partial" || value === "rejected" ? value : "approved";
}
