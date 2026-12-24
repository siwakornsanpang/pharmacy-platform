import { TRANSFER_FORM } from "./pages/sap-29/sap29Data";

export type EServiceStepId =
  | "apply"
  | "apply-manual"
  | "transfer-current"
  | "transfer-previous"
  | "evidence"
  | "payment"
  | "payment-status"
  | "detail"
  | "delivery"
  | "result"
  | "history";

export type EServiceStep = {
  id: EServiceStepId;
  code: string;
  label: string;
  hrefSuffix: string;
  /** Main step that represents this page in the compact progress bar. */
  mobileGroup?: EServiceStepId;
  mobileFillPercent?: number;
} & (
  | { kind: "main" | "standalone" }
  | { kind: "subpage"; parentStep: EServiceStepId }
);

export type EServiceModule = {
  slug: string;
  formCode: string;
  title: string;
  shortTitle: string;
  description: string;
  serviceApiNames: string[];
  feeLabel: string;
  requestNo: string;
  steps: EServiceStep[];
  compactMobile?: boolean;
  documentDelivery?: boolean;
  requestIcon?: "scroll" | "receipt";
};

function wizardSteps(slug: string): EServiceStep[] {
  return [
    {
      id: "apply",
      code: "01",
      label: "ยื่นคำขอ",
      hrefSuffix: `/service/e-service/${slug}/apply`,
      kind: "main",
    },
    {
      id: "payment",
      code: "02",
      label: "ชำระเงิน",
      hrefSuffix: `/service/e-service/${slug}/payment`,
      kind: "main",
    },
    {
      id: "detail",
      code: "03",
      label: "ดำเนินการ",
      hrefSuffix: `/service/e-service/${slug}/detail`,
      kind: "main",
    },
    {
      id: "delivery",
      code: "04",
      label: "จัดส่งเอกสาร",
      hrefSuffix: `/service/e-service/${slug}/delivery`,
      kind: "main",
    },
  ];
}

export const E_SERVICE_MODULES: EServiceModule[] = [
  {
    slug: "pharmacist-id-card",
    compactMobile: true,
    formCode: "ขอบัตรประจำตัว",
    title: "คำขอบัตรประจำตัวผู้ประกอบวิชาชีพเภสัชกรรม",
    shortTitle: "คำขอบัตรประจำตัวผู้ประกอบวิชาชีพเภสัชกรรม",
    description: "ยื่นคำขอทำบัตรประจำตัวผู้ประกอบวิชาชีพเภสัชกรรม",
    serviceApiNames: ["คำขอบัตรประจำตัวผู้ประกอบวิชาชีพเภสัชกรรม"],
    feeLabel: "",
    requestNo: "2569/002",
    steps: [
      ...wizardSteps("pharmacist-id-card"),
      {
        id: "history",
        kind: "standalone",
        code: "S5",
        label: "ประวัติการยื่นคำขอ",
        hrefSuffix: "/service/e-service/pharmacist-id-card/history",
      },
    ],
  },
  {
    slug: "sap-12",
    compactMobile: true,
    formCode: "สภ.12",
    title: "คำขอขึ้นทะเบียนและขอรับใบอนุญาต",
    shortTitle: "คำขอสมาชิก",
    description: "สมัครสมาชิกสภาเภสัชกรรมและยื่นหลักฐานขึ้นทะเบียน สภ.17",
    serviceApiNames: ["คำขอสมาชิก", "สภ.12"],
    feeLabel: "",
    requestNo: "2569/001",
    steps: [
      { id: "apply", code: "01", label: "ยืนยันข้อมูล", hrefSuffix: "/service/e-service/sap-12/apply", kind: "main" },
      { id: "evidence", code: "02", label: "แนบหลักฐาน", hrefSuffix: "/service/e-service/sap-12/evidence", kind: "main" },
      { id: "payment", code: "03", label: "ชำระเงิน", hrefSuffix: "/service/e-service/sap-12/payment", kind: "main" },
      { id: "detail", code: "04", label: "ดำเนินการ", hrefSuffix: "/service/e-service/sap-12/detail", kind: "main" },
      { id: "delivery", code: "05", label: "จัดส่งเอกสาร", hrefSuffix: "/service/e-service/sap-12/delivery", kind: "main" },
      { id: "history", code: "S6", label: "ประวัติการยื่นคำขอ", hrefSuffix: "/service/e-service/sap-12/history", kind: "standalone" },
    ],
  },
  {
    slug: "sap-17-1",
    compactMobile: true,
    documentDelivery: true,
    requestIcon: "scroll",
    formCode: "สภ.17/1",
    title: "สภ.17/1 คำขอต่ออายุใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม",
    shortTitle: "สภ.17/1 คำขอต่ออายุใบอนุญาตฯ",
    description: "ต่ออายุใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม",
    serviceApiNames: ["ต่อใบอนุญาต", "คำขอต่ออายุใบอนุญาต", "สภ.17/1"],
    feeLabel: "ค่าบริการ 500 บาท",
    requestNo: "2569/002",
    steps: [
      ...wizardSteps("sap-17-1"),
      { id: "history", kind: "standalone", code: "S5", label: "ประวัติการยื่นคำขอ", hrefSuffix: "/service/e-service/sap-17-1/history" },
    ],
  },
  {
    slug: "sap-33",
    compactMobile: true,
    formCode: "สภ.33",
    title: "สภ.33 คำขอประกาศนียบัตรวิชาชีพ",
    shortTitle: "ประกาศนียบัตร",
    description: "คำขอประกาศนียบัตรวิชาชีพเภสัชกรรม",
    serviceApiNames: ["ประกาศนียบัตร", "สภ.33"],
    feeLabel: "ค่าบริการตามจำนวนที่เลือก",
    requestNo: "2569/001",
    steps: [
      ...wizardSteps("sap-33"),
      {
        id: "payment-status",
        kind: "subpage",
        parentStep: "payment",
        code: "S2-2",
        label: "สถานะชำระเงิน",
        hrefSuffix: `/service/e-service/sap-33/payment-status`,
      },
      {
        id: "history",
        kind: "standalone",
        code: "S5",
        label: "ประวัติการยื่นคำขอ",
        hrefSuffix: `/service/e-service/sap-33/history`,
      },
    ],
  },
  {
    slug: "sap-28",
    compactMobile: true,
    formCode: "สภ.28",
    title: "สภ.28 คำขอหนังสืออนุมัติหรือวุฒิบัตรแสดงความรู้ความชำนาญฯ",
    shortTitle: "หนังสืออนุมัติหรือวุฒิบัตร",
    description: "คำขอหนังสืออนุมัติหรือวุฒิบัตรแสดงความรู้ความชำนาญในการประกอบวิชาชีพเภสัชกรรม",
    serviceApiNames: ["สภ.28", "คำขอหนังสืออนุมัติหรือวุฒิบัตร"],
    feeLabel: "ค่าบริการตามจำนวนที่เลือก",
    requestNo: "2569/007",
    steps: [
      ...wizardSteps("sap-28"),
      { id: "payment-status", kind: "subpage", parentStep: "payment", code: "S2-2", label: "สถานะชำระเงิน", hrefSuffix: "/service/e-service/sap-28/payment-status" },
      { id: "history", kind: "standalone", code: "S5", label: "ประวัติการยื่นคำขอ", hrefSuffix: "/service/e-service/sap-28/history" },
    ],
  },
  {
    slug: "sap-29",
    compactMobile: true,
    formCode: "สภ.29",
    title: TRANSFER_FORM,
    shortTitle: TRANSFER_FORM,
    description: "คำขอโอนย้ายหน่วยกิตการศึกษาต่อเนื่องทางเภสัชศาสตร์",
    serviceApiNames: ["สภ.29", "คำขอโอนย้ายหน่วยกิตการศึกษาต่อเนื่อง"],
    feeLabel: "ค่าบริการ 200 บาท",
    requestNo: "2569/008",
    steps: [
      { id: "apply", code: "01", label: "ยื่นคำขอ", hrefSuffix: "/service/e-service/sap-29/apply", kind: "main", mobileFillPercent: 24.7 },
      { id: "payment", code: "02", label: "ชำระเงิน", hrefSuffix: "/service/e-service/sap-29/payment", kind: "main", mobileFillPercent: 49.4 },
      { id: "result", code: "03", label: "ผลการดำเนินการ", hrefSuffix: "/service/e-service/sap-29/result", kind: "main" },
      { id: "transfer-current", code: "S1-A", label: "โอนย้ายภายในรอบ", hrefSuffix: "/service/e-service/sap-29/transfer-current", kind: "subpage", parentStep: "apply" },
      { id: "transfer-previous", code: "S1-B", label: "โอนย้ายข้ามรอบ", hrefSuffix: "/service/e-service/sap-29/transfer-previous", kind: "subpage", parentStep: "apply" },
      { id: "history", code: "S5", label: "ประวัติการยื่นคำขอ", hrefSuffix: "/service/e-service/sap-29/history", kind: "standalone" },
    ],
  },
  {
    slug: "sap-46",
    compactMobile: true,
    formCode: "สภ.46",
    title: "สภ.46 คำขอกำหนดและรับรองหน่วยกิตการศึกษาต่อเนื่องฯ",
    shortTitle: "กำหนดและรับรองหน่วยกิตการศึกษาต่อเนื่อง",
    description: "คำขอกำหนดและรับรองหน่วยกิตการศึกษาต่อเนื่องทางเภสัชศาสตร์",
    serviceApiNames: ["สภ.46", "คำขอกำหนดและรับรองหน่วยกิต"],
    feeLabel: "200 บาทต่อคำขอ",
    requestNo: "2569/009",
    steps: [
      { id: "apply", code: "01", label: "ยื่นคำขอ", hrefSuffix: "/service/e-service/sap-46/apply", kind: "main" },
      { id: "payment", code: "02", label: "ชำระเงิน", hrefSuffix: "/service/e-service/sap-46/payment", kind: "main" },
      { id: "detail", code: "03", label: "ตรวจสอบข้อมูล", hrefSuffix: "/service/e-service/sap-46/detail", kind: "main" },
      { id: "result", code: "04", label: "ผลพิจารณา", hrefSuffix: "/service/e-service/sap-46/result", kind: "main" },
      { id: "history", code: "S5", label: "ประวัติการยื่นคำขอ", hrefSuffix: "/service/e-service/sap-46/history", kind: "standalone" },
    ],
  },
  {
    slug: "sap-70-1",
    compactMobile: true,
    formCode: "สภ.70/1",
    title: "สภ.70/1 คำขอการรับประเมินความรู้ทางการศึกษาต่อเนื่องฯ",
    shortTitle: "ประเมินความรู้การศึกษาต่อเนื่อง",
    description: "คำขอการรับประเมินความรู้ทางการศึกษาต่อเนื่องเพื่อเก็บหน่วยกิตชดเชย",
    serviceApiNames: ["สภ.70/1", "คำขอการรับประเมินความรู้ทางการศึกษาต่อเนื่อง"],
    feeLabel: "ค่าบริการ 4,000 บาท",
    requestNo: "2569/012",
    // Figma 377:51422: ยื่นคำขอ / ชำระเงิน / ตรวจสอบข้อมูล (อนุญาตให้สอบ) / ผลการดำเนินการ (ผ่าน, สิ้นสุดระยะเวลาการสอบ)
    steps: [
      { id: "apply", code: "01", label: "ยื่นคำขอ", hrefSuffix: "/service/e-service/sap-70-1/apply", kind: "main" },
      { id: "payment", code: "02", label: "ชำระเงิน", hrefSuffix: "/service/e-service/sap-70-1/payment", kind: "main" },
      { id: "detail", code: "03", label: "ตรวจสอบข้อมูล", hrefSuffix: "/service/e-service/sap-70-1/detail", kind: "main", mobileGroup: "result" },
      { id: "result", code: "04", label: "ผลการดำเนินการ", hrefSuffix: "/service/e-service/sap-70-1/result", kind: "main" },
      { id: "history", code: "S5", label: "ประวัติการยื่นคำขอ", hrefSuffix: "/service/e-service/sap-70-1/history", kind: "standalone" },
    ],
  },
  {
    slug: "sap-78",
    compactMobile: true,
    formCode: "สภ.78",
    title: "สภ.78 คำขอหยุดประกอบวิชาชีพเภสัชกรรมไว้เป็นการชั่วคราว",
    shortTitle: "หยุดประกอบวิชาชีพชั่วคราว",
    description: "คำขอแจ้งความประสงค์หยุดใบประกอบวิชาชีพเภสัชกรรม",
    serviceApiNames: ["สภ.78", "คำขอหยุดประกอบวิชาชีพ"],
    feeLabel: "ค่าจัดส่ง 50 บาท",
    requestNo: "2569/005",
    // Figma 366:26661: ยื่นคำขอ / ชำระเงิน / ดำเนินการ (อนุญาต/ไม่อนุญาต) / จัดส่งเอกสาร
    steps: [
      ...wizardSteps("sap-78"),
      { id: "payment-status", kind: "subpage", parentStep: "payment", code: "S2-2", label: "สถานะชำระเงิน", hrefSuffix: "/service/e-service/sap-78/payment-status" },
      { id: "history", kind: "standalone", code: "S5", label: "ประวัติการยื่นคำขอ", hrefSuffix: "/service/e-service/sap-78/history" },
    ],
  },
  {
    slug: "sap-19",
    compactMobile: true,
    formCode: "สภ.19",
    title: "สภ.19 คำขอหนังสือรับรองการขึ้นทะเบียนเป็นผู้ประกอบวิชาชีพเภสัชกรรม",
    shortTitle: "หนังสือรับรองการขึ้นทะเบียน",
    description: "คำขอหนังสือรับรองการขึ้นทะเบียนเป็นผู้ประกอบวิชาชีพเภสัชกรรม",
    serviceApiNames: ["สภ.19", "คำขอหนังสือรับรองการขึ้นทะเบียน"],
    feeLabel: "ค่าบริการ 200 บาท",
    requestNo: "2569/003",
    // Figma 363:22707: ยื่นคำขอ / ชำระเงิน / ดำเนินการ (เตรียมเอกสาร) / จัดส่งเอกสาร ใช้หน้า wizard ร่วม
    steps: [
      ...wizardSteps("sap-19"),
      { id: "payment-status", kind: "subpage", parentStep: "payment", code: "S2-2", label: "สถานะชำระเงิน", hrefSuffix: "/service/e-service/sap-19/payment-status" },
      { id: "history", kind: "standalone", code: "S5", label: "ประวัติการยื่นคำขอ", hrefSuffix: "/service/e-service/sap-19/history" },
    ],
  },
  {
    slug: "sap-21",
    compactMobile: true,
    formCode: "สภ.21",
    title: "สภ.21 คำขอใบแทนใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม",
    shortTitle: "ใบแทนใบอนุญาต",
    description: "คำขอใบแทนใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม",
    serviceApiNames: ["สภ.21", "คำขอใบแทนใบอนุญาต"],
    feeLabel: "ค่าบริการ 200 บาท",
    requestNo: "2569/006",
    // Figma 366:27836: ยื่นคำขอ / ชำระเงิน / ดำเนินการ / จัดส่งเอกสาร ใช้หน้า wizard ร่วม
    steps: [
      ...wizardSteps("sap-21"),
      { id: "payment-status", kind: "subpage", parentStep: "payment", code: "S2-2", label: "สถานะชำระเงิน", hrefSuffix: "/service/e-service/sap-21/payment-status" },
      { id: "history", kind: "standalone", code: "S5", label: "ประวัติการยื่นคำขอ", hrefSuffix: "/service/e-service/sap-21/history" },
    ],
  },
  {
    slug: "sap-23",
    documentDelivery: true,
    compactMobile: true,
    formCode: "สภ.23",
    title: "สภ.23 คำขอใบแปลใบอนุญาตผู้ประกอบวิชาชีพเภสัชกรรม",
    shortTitle: "สภ.23 คำขอใบแปลใบอนุญาตฯ",
    description: "คำขอใบแปลใบอนุญาตผู้ประกอบวิชาชีพเภสัชกรรม",
    serviceApiNames: ["สภ.23", "คำขอใบแปลใบอนุญาต"],
    feeLabel: "ค่าบริการ 200 บาท",
    requestNo: "2569/004",
    steps: [
      ...wizardSteps("sap-23"),
      { id: "payment-status", kind: "subpage", parentStep: "payment", code: "S2-2", label: "สถานะชำระเงิน", hrefSuffix: "/service/e-service/sap-23/payment-status" },
      { id: "history", kind: "standalone", code: "S5", label: "ประวัติการยื่นคำขอ", hrefSuffix: "/service/e-service/sap-23/history" },
    ],
  },
  {
    slug: "sap-22",
    compactMobile: true,
    formCode: "สภ.22",
    title: "สภ.22 คำขอเปลี่ยนชื่อตัว ชื่อสกุล เพิ่มยศ หรือเพิ่มอภิไธย",
    shortTitle: "เปลี่ยนชื่อ / ยศ / อภิไธย",
    description: "คำขอเปลี่ยนชื่อตัว ชื่อสกุล เพิ่มยศ หรือเพิ่มอภิไธย",
    serviceApiNames: ["สภ.22"],
    feeLabel: "ค่าบริการ 500 บาท",
    requestNo: "2569/002",
    steps: [
      ...wizardSteps("sap-22"),
      {
        id: "apply-manual",
        code: "S1-M",
        label: "ยื่นคำขอ (Manual)",
        hrefSuffix: `/service/e-service/sap-22/apply-manual`,
        kind: "subpage",
        parentStep: "apply",
      },
      {
        id: "payment-status",
        kind: "subpage",
        parentStep: "payment",
        code: "S2-2",
        label: "สถานะชำระเงิน",
        hrefSuffix: `/service/e-service/sap-22/payment-status`,
      },
      {
        id: "history",
        kind: "standalone",
        code: "S5",
        label: "ประวัติการยื่นคำขอ",
        hrefSuffix: `/service/e-service/sap-22/history`,
      },
    ],
  },
  {
    slug: "sap-79",
    compactMobile: true,
    formCode: "สภ.79",
    title: "สภ.79 คำขอกลับมาใช้ใบประกอบวิชาชีพเภสัชกรรม",
    shortTitle: "กลับมาใช้ใบประกอบวิชาชีพ",
    description: "คำขอกลับมาใช้ใบประกอบวิชาชีพเภสัชกรรม",
    serviceApiNames: ["สภ.79"],
    feeLabel: "ไม่เสียค่าธรรมเนียม",
    requestNo: "2569/011",
    steps: [
      { id: "apply", code: "01", label: "ยื่นคำขอ", hrefSuffix: "/service/e-service/sap-79/apply", kind: "main" },
      { id: "detail", code: "02", label: "ตรวจสอบข้อมูล", hrefSuffix: "/service/e-service/sap-79/detail", kind: "main" },
      { id: "result", code: "03", label: "ผลการดำเนินการ", hrefSuffix: "/service/e-service/sap-79/result", kind: "main" },
      { id: "history", code: "S5", label: "ประวัติการยื่นคำขอ", hrefSuffix: "/service/e-service/sap-79/history", kind: "standalone" },
    ],
  },
  {
    slug: "request-password",
    compactMobile: true,
    formCode: "ขอรับรหัสผ่านใหม่",
    title: "ขอรับรหัสผ่านใหม่",
    shortTitle: "ขอรับรหัสผ่านใหม่",
    description: "ยื่นคำขอรับรหัสผ่านใหม่กรณีไม่สามารถเข้าถึงอีเมลเดิมได้",
    serviceApiNames: ["คำขอรหัสผ่าน", "ขอรับรหัสผ่านใหม่"],
    feeLabel: "",
    requestNo: "",
    steps: [
      {
        id: "apply",
        kind: "standalone",
        code: "01",
        label: "ขอรับรหัสผ่านใหม่",
        hrefSuffix: "/service/e-service/request-password/apply",
      },
    ],
  },
];

export function getEServiceModule(slug: string): EServiceModule | undefined {
  return E_SERVICE_MODULES.find((m) => m.slug === slug);
}

/** Unlicensed new graduates can only access สภ.12/17 registration and public password request. */
export function isServiceAllowedForUnlicensed(hrefOrSlug: string | null | undefined): boolean {
  if (!hrefOrSlug) return false;
  return /^(?:sap-12|request-password)$/.test(hrefOrSlug)
    || /^\/(?:service|04_service)\/e-service\/(?:sap-12|request-password)(?:\/|$|\?)/.test(hrefOrSlug);
}

export function eServiceHref(
  slug: string,
  step: EServiceStepId,
  { replacement = false, state, submitted = false, pickup = false, requestNo }: {
    replacement?: boolean;
    state?: string;
    submitted?: boolean;
    pickup?: boolean;
    requestNo?: string;
  } = {},
) {
  const query = new URLSearchParams();
  if (replacement && step !== "apply" && step !== "apply-manual") query.set("replacement", "1");
  if (state) query.set("state", state);
  if (submitted) query.set("submitted", "1");
  if (pickup && step !== "apply" && step !== "apply-manual") query.set("pickup", "1");
  if (requestNo) query.set("requestNo", requestNo);
  const suffix = query.size ? `?${query.toString()}` : "";
  return `/service/e-service/${slug}/${step}${suffix}`;
}

export function resolveEServiceHref(
  serviceName?: string | null,
  shortName?: string | null
): string | null {
  const candidates = [shortName, serviceName].filter(Boolean) as string[];
  for (const mod of E_SERVICE_MODULES) {
    if (
      candidates.some((name) =>
        mod.serviceApiNames.some(
          (api) => api === name || name.includes(api) || api.includes(name)
        )
      )
    ) {
      // เข้า flow จริงทันที ไม่ผ่านหน้า hub เลือกหน้าจอ
      if (mod.slug === "sap-17-1" || mod.slug === "sap-33" || mod.slug === "sap-29" || mod.slug === "request-password") {
        return `/service/e-service/${mod.slug}/apply`;
      }
      if (mod.slug === "sap-78" || mod.slug === "sap-19" || mod.slug === "sap-70-1" || mod.slug === "sap-21" || mod.slug === "sap-22" || mod.slug === "sap-79" || mod.slug === "sap-28" || mod.slug === "sap-46") {
        return `/service/e-service/${mod.slug}/apply`;
      }
      return `/service/e-service/${mod.slug}`;
    }
  }
  return null;
}
