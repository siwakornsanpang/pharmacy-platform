import { MOCK_COURSES, SAP28_COURSES, type CourseRow } from "./mockData";

/** บริการที่ยื่นคำขอด้วยการเลือกหลักสูตร (สภ.33, สภ.28) ใช้หน้าเลือกหลักสูตร/ชำระเงิน/ดำเนินการ/จัดส่งชุดเดียวกัน */
export type CourseFlow = {
  courses: typeof MOCK_COURSES;
  feePerItem: number;
  heading: string;
  crumb: string;
  searchLabel: string;
  /** หัวคอลัมน์ ตามลำดับ: หลักสูตร, branch (null = ซ่อน), batch, date */
  columns: { branch: string | null; batch: string; date: string };
};

export const COURSE_FLOWS: Record<string, CourseFlow> = {
  "sap-33": {
    courses: MOCK_COURSES,
    feePerItem: 500,
    heading: "เลือกหลักสูตรที่ต้องการขอประกาศนียบัตรฯ",
    crumb: "ประกาศนียบัตร",
    searchLabel: "ค้นหาหลักสูตรหรือประกาศนียบัตร",
    columns: { branch: "ประกาศนียบัตรสาขา", batch: "รุ่น", date: "วันที่อบรม" },
  },
  "sap-28": {
    courses: SAP28_COURSES,
    feePerItem: 2000,
    heading: "เลือกหลักสูตรที่ต้องการขอหนังสืออนุมัติหรือวุฒิบัตรแสดงความรู้ความชำนาญฯ",
    crumb: "สภ.28 คำขอหนังสืออนุมัติหรือวุฒิบัตรแสดงความรู้ความชำนาญฯ",
    searchLabel: "ค้นหาหลักสูตร",
    columns: { branch: null, batch: "ประกาศฉบับที่", date: "วันที่ประกาศ" },
  },
};

export function getCourseFlow(slug: string): CourseFlow | undefined {
  return COURSE_FLOWS[slug];
}

export function courseRequestLabel(course: CourseRow, slug: string) {
  if (slug !== "sap-28") return course.course;
  const number = course.requestNumber ?? SAP28_COURSES.find(({ id }) => id === course.id)?.requestNumber ?? 1;
  return `${course.course} (คำขอครั้งที่ ${number})`;
}
