export type CourseRow = {
  id: string;
  course: string;
  branch: string;
  batch: string;
  date: string;
  requestNumber?: number;
};

export type HistoryRow = {
  id: string;
  requestNo: string;
  date: string;
  form: string;
  paymentStatus: string;
  paymentTone: "danger" | "success" | "warning" | "neutral" | "action";
  processStatus: string;
  processTone: "danger" | "success" | "warning" | "neutral";
  moduleSlug: "sap-33" | "sap-19" | "sap-70-1" | "sap-21" | "sap-78" | "sap-22" | "sap-12" | "pharmacist-id-card" | "sap-79" | "sap-28" | "sap-46";
  /** ลิงก์เฉพาะแถว (เช่น คำขอที่มีผลพิจารณาแล้ว) แทนหน้า detail */
  href?: string;
};

export const MOCK_COURSES: (CourseRow & {
  firstDate: string;
  lastDate: string;
})[] = [
  {
    id: "c1",
    course:
      "หลักสูตรการฝึกระยะสั้น ผู้ประกอบวิชาชีพเภสัชกรรม ผู้ปฏิบัติงานด้านสุขภาพดิจิทัลและปัญญาประดิษฐ์ ระดับ 4",
    branch: "สุขภาพดิจิทัลและปัญญาประดิษฐ์ ระดับ 4",
    batch: "11",
    date: "27 มี.ค 2569 - 28 มี.ค 2569",
    firstDate: "2026-03-27",
    lastDate: "2026-03-28",
  },
  {
    id: "c2",
    course: "หนังสือรับรอง ในการประกอบวิชาชีพเภสัชกรรมในร้านยา",
    branch: "-",
    batch: "-",
    date: "29 มี.ค 2569",
    firstDate: "2026-03-29",
    lastDate: "2026-03-29",
  },
  {
    id: "c3",
    course: "หลักสูตรประกาศนียบัตร",
    branch: "หลักสูตรการใช้กัญชาทางการแพทย์พื้นฐานสำหรับเภสัชกร",
    batch: "101",
    date: "30 มี.ค 2569",
    firstDate: "2026-03-30",
    lastDate: "2026-03-30",
  },
  {
    id: "c4",
    course: "หลักสูตรประกาศนียบัตร",
    branch: "หลักสูตรการสร้างเสริมภูมิคุ้มกันโรคโดยเภสัชกร",
    batch: "-",
    date: "31 มี.ค 2569",
    firstDate: "2026-03-31",
    lastDate: "2026-03-31",
    requestNumber: 2,
  },
];

export const MOCK_HISTORY: HistoryRow[] = [
  {
    id: "1",
    requestNo: "2569/001",
    date: "27 มีนาคม 2569 01:00",
    form: "สภ.33 คำขอประกาศนียบัตรวิชาชีพ",
    paymentStatus: "ยังไม่ชำระเงิน",
    paymentTone: "danger",
    processStatus: "แบบร่างยื่นคำขอ",
    processTone: "neutral",
    moduleSlug: "sap-33",
  },
  {
    id: "2",
    requestNo: "2569/001",
    date: "27 มีนาคม 2569 01:00",
    form: "สภ.33 คำขอประกาศนียบัตรวิชาชีพ",
    paymentStatus: "ชำระเงิน",
    paymentTone: "action",
    processStatus: "รอการชำระเงิน",
    processTone: "warning",
    moduleSlug: "sap-33",
  },
  {
    id: "3",
    requestNo: "2569/001",
    date: "27 มีนาคม 2569 01:00",
    form: "สภ.33 คำขอประกาศนียบัตรวิชาชีพ",
    paymentStatus: "ชำระเงินแล้ว",
    paymentTone: "success",
    processStatus: "จัดส่งสำเร็จ",
    processTone: "success",
    moduleSlug: "sap-33",
  },
  {
    id: "4",
    requestNo: "2569/001",
    date: "27 มีนาคม 2569 01:00",
    form: "สภ.33 คำขอประกาศนียบัตรวิชาชีพ",
    paymentStatus: "ชำระเงินแล้ว",
    paymentTone: "success",
    processStatus: "กำลังจัดส่ง",
    processTone: "warning",
    moduleSlug: "sap-33",
  },
  {
    id: "5",
    requestNo: "2569/001",
    date: "27 มีนาคม 2569 01:00",
    form: "สภ.33 คำขอประกาศนียบัตรวิชาชีพ",
    paymentStatus: "ชำระเงินแล้ว",
    paymentTone: "success",
    processStatus: "รอตรวจสอบ",
    processTone: "warning",
    moduleSlug: "sap-33",
  },
  {
    id: "6",
    requestNo: "2569/001",
    date: "27 มีนาคม 2569 01:00",
    form: "สภ.33 คำขอประกาศนียบัตรวิชาชีพ",
    paymentStatus: "คืนเงินเรียบร้อย",
    paymentTone: "danger",
    processStatus: "ข้อมูลไม่ครบถ้วน",
    processTone: "danger",
    moduleSlug: "sap-33",
  },
  {
    id: "7",
    requestNo: "2569/001",
    date: "27 มีนาคม 2569 01:00",
    form: "สภ.33 คำขอประกาศนียบัตรวิชาชีพ",
    paymentStatus: "กำลังคืนเงิน",
    paymentTone: "warning",
    processStatus: "ยกเลิกคำขอ",
    processTone: "danger",
    moduleSlug: "sap-33",
  },
  {
    id: "8",
    requestNo: "2569/002",
    date: "27 มีนาคม 2569 02:10",
    form: "สภ.22 คำขอเปลี่ยนชื่อตัว ชื่อสกุล เพิ่มยศ หรือเพิ่มอภิไธย",
    paymentStatus: "ยกเลิก",
    paymentTone: "danger",
    processStatus: "ยกเลิกคำขอ",
    processTone: "danger",
    moduleSlug: "sap-22",
  },
  {
    id: "9",
    requestNo: "2569/002",
    date: "26 มีนาคม 2569 14:20",
    form: "สภ.22 คำขอเปลี่ยนชื่อตัว ชื่อสกุล เพิ่มยศ หรือเพิ่มอภิไธย",
    paymentStatus: "ชำระเงินแล้ว",
    paymentTone: "success",
    processStatus: "กำลังจัดเตรียมเอกสาร",
    processTone: "warning",
    moduleSlug: "sap-22",
  },
];

export const COUNCIL_ADDRESS = {
  title: "สำนักงานเลขาธิการสภาเภสัชกรรม",
  lines: [
    "อาคารมหิตลาธิเบศร ชั้น 8 กระทรวงสาธารณสุข",
    "เลขที่ 88/19 หมู่ 4 ถนนติวานนท์ ตำบลตลาดขวัญ",
    "อำเภอเมือง จังหวัดนนทบุรี 11000",
  ],
  phone: "02-591-9992",
};

export const USER_ADDRESS = {
  name: "คุณสมชาย รักชาติ",
  phone: "081-2154-161",
  lines: [
    "เลขที่ 123/12 หมู่บ้านแมวป่า ตรอก/ซอย 7 ถนนมิตรภาพ",
    "ตำบลปากช่อง อำเภอปากช่อง จังหวัดนครราชสีมา 30130",
  ],
};

export type SavedAddressTag = "default" | "home" | "work";

export type SavedAddress = {
  id: string;
  name: string;
  phone: string;
  line1: string;
  line2: string;
  tags: SavedAddressTag[];
  type: "home" | "work";
  firstName: string;
  lastName: string;
  houseNo: string;
  village: string;
  moo: string;
  soi: string;
  road: string;
  subdistrict: string;
  district: string;
  province: string;
  zip: string;
  isDefault: boolean;
};

export const MOCK_SAVED_ADDRESSES: SavedAddress[] = [
  {
    id: "a1",
    name: "คุณสมชาย รักชาติ",
    phone: "081-2154-161",
    line1: "เลขที่ 123/12 หมู่บ้าน/อาคาร หมู่บ้านแมวป่า ตรอก/ซอย 7 ถนน มิตรภาพ",
    line2: "ตำบล ปากช่อง อำเภอ ปากช่อง จังหวัด นครราชสีมา 30130",
    tags: ["default", "home"],
    type: "home",
    firstName: "สมชาย",
    lastName: "รักชาติ",
    houseNo: "123/12",
    village: "หมู่บ้านแมวป่า",
    moo: "-",
    soi: "7",
    road: "มิตรภาพ",
    subdistrict: "ปากช่อง",
    district: "ปากช่อง",
    province: "นครราชสีมา",
    zip: "30130",
    isDefault: true,
  },
  {
    id: "a2",
    name: "คุณสมชาย รักชาติ",
    phone: "081-2154-161",
    line1: "เลขที่ 123/12 หมู่บ้าน/อาคาร หมู่บ้านแมวป่า ตรอก/ซอย 7 ถนน มิตรภาพ",
    line2: "ตำบล ปากช่อง อำเภอ ปากช่อง จังหวัด นครราชสีมา 30130",
    tags: ["home"],
    type: "home",
    firstName: "สมชาย",
    lastName: "รักชาติ",
    houseNo: "123/12",
    village: "หมู่บ้านแมวป่า",
    moo: "-",
    soi: "7",
    road: "มิตรภาพ",
    subdistrict: "ปากช่อง",
    district: "ปากช่อง",
    province: "นครราชสีมา",
    zip: "30130",
    isDefault: false,
  },
  {
    id: "a3",
    name: "คุณสมชาย รักชาติ",
    phone: "081-2154-161",
    line1: "เลขที่ 88/19 อาคารมหิตลาธิเบศร ชั้น 8 ถนนติวานนท์",
    line2: "ตำบลตลาดขวัญ อำเภอเมือง จังหวัดนนทบุรี 11000",
    tags: ["work"],
    type: "work",
    firstName: "สมชาย",
    lastName: "รักชาติ",
    houseNo: "88/19",
    village: "อาคารมหิตลาธิเบศร",
    moo: "-",
    soi: "-",
    road: "ติวานนท์",
    subdistrict: "ตลาดขวัญ",
    district: "เมือง",
    province: "นนทบุรี",
    zip: "11000",
    isDefault: false,
  },
];

export type ReceiptAddressFields = {
  houseNo: string;
  village: string;
  moo: string;
  soi: string;
  road: string;
  subdistrict: string;
  district: string;
  province: string;
  zip: string;
};

export type PharmacistReceiptInfo = ReceiptAddressFields & {
  firstName: string;
  lastName: string;
  phone: string;
  taxId: string;
};

export type JuristicReceiptInfo = ReceiptAddressFields & {
  companyName: string;
  taxId: string;
  contactFirstName: string;
  contactLastName: string;
  phone: string;
};

export function formatReceiptAddressLines(a: ReceiptAddressFields) {
  return {
    line1: `เลขที่ ${a.houseNo} หมู่บ้าน/อาคาร ${a.village} ตรอก/ซอย ${a.soi} ถนน ${a.road}`,
    line2: `ตำบล ${a.subdistrict} อำเภอ ${a.district} จังหวัด ${a.province} ${a.zip}`,
  };
}

const DEFAULT_RECEIPT_ADDRESS: ReceiptAddressFields = {
  houseNo: "123/12",
  village: "หมู่บ้านแมวป่า",
  moo: "-",
  soi: "7",
  road: "มิตรภาพ",
  subdistrict: "ปากช่อง",
  district: "ปากช่อง",
  province: "นครราชสีมา",
  zip: "30130",
};

export const MOCK_PHARMACIST_RECEIPT: PharmacistReceiptInfo = {
  firstName: "สมชาย",
  lastName: "รักชาติ",
  phone: "081-2154-161",
  taxId: "12231243142",
  ...DEFAULT_RECEIPT_ADDRESS,
};

export const MOCK_JURISTIC_RECEIPT: JuristicReceiptInfo = {
  companyName: "บริษัท ตัวอย่าง จำกัด",
  taxId: "12231243142",
  contactFirstName: "สมชาย",
  contactLastName: "รักชาติ",
  phone: "044-2141-124",
  ...DEFAULT_RECEIPT_ADDRESS,
};

export const SAP12_APPLICATION_ITEMS = [
  { item: "สภ.12 คำขอสมัครเป็นสมาชิกสภาเภสัชกรรม", qty: 1, price: 200 },
  { item: "สภ.17 คำขอขึ้นทะเบียนใบอนุญาตผู้ประกอบวิชาชีพ", qty: 1, price: 5000 },
];

export const SAP12_HISTORY_ROW: HistoryRow = {
  id: "sap12-wireframe",
  requestNo: "2569/001",
  date: "27 มีนาคม 2569 01:00",
  form: "คำขอขึ้นทะเบียนและขอรับใบอนุญาต",
  paymentStatus: "ชำระเงินแล้ว",
  paymentTone: "success",
  processStatus: "จัดส่งสำเร็จ",
  processTone: "success",
  moduleSlug: "sap-12",
};

export const ID_CARD_FORM = "คำขอบัตรประจำตัวผู้ประกอบวิชาชีพเภสัชกรรม";

export const ID_CARD_HISTORY_ROW: HistoryRow = {
  ...SAP12_HISTORY_ROW,
  id: "pharmacist-id-card-wireframe",
  requestNo: "2569/002",
  form: ID_CARD_FORM,
  moduleSlug: "pharmacist-id-card",
};

export function paymentLines(moduleSlug: string, replacement = false) {
  if (moduleSlug === "pharmacist-id-card") {
    return [
      { item: ID_CARD_FORM, qty: 1, price: 300 },
      { item: "ค่าธรรมเนียม", qty: 1, price: 0 },
      { item: "ค่าจัดส่ง", qty: 1, price: 0 },
    ];
  }
  if (moduleSlug === "sap-12") {
    return [
      ...SAP12_APPLICATION_ITEMS,
      { item: "ค่าธรรมเนียม", qty: 1, price: 0 },
      { item: "ค่าจัดส่ง", qty: 1, price: 50 },
    ];
  }
  if (moduleSlug === "sap-28") {
    return [
      { item: "สภ.28 คำขอหนังสืออนุมัติหรือวุฒิบัตรแสดงความรู้ความชำนาญฯ", qty: 2, price: 4000 },
      { item: "ค่าธรรมเนียม", qty: 1, price: 20 },
      { item: "ค่าจัดส่ง", qty: 1, price: 50 },
    ];
  }
  if (moduleSlug === "sap-78") {
    // Figma S2: คำขอและค่าธรรมเนียมไม่มีค่าใช้จ่าย จ่ายเฉพาะค่าจัดส่ง
    return [
      { item: "สภ.78 คำขอหยุดประกอบวิชาชีพเภสัชกรรมไว้เป็นการชั่วคราว", qty: 1, price: 0 },
      { item: "ค่าธรรมเนียม", qty: 1, price: 0 },
      { item: "ค่าจัดส่ง", qty: 1, price: 50 },
    ];
  }
  if (moduleSlug === "sap-19") {
    return [
      { item: "สภ.19 คำขอหนังสือรับรองการขึ้นทะเบียนเป็นผู้ประกอบวิชาชีพเภสัชกรรม", qty: 1, price: 200 },
      { item: "ค่าธรรมเนียม", qty: 1, price: 20 },
      { item: "ค่าจัดส่ง", qty: 1, price: 50 },
    ];
  }
  if (moduleSlug === "sap-21") {
    return [
      { item: "สภ.21 คำขอใบแทนใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม", qty: 1, price: 200 },
      { item: "ค่าธรรมเนียม", qty: 1, price: 20 },
      { item: "ค่าจัดส่ง", qty: 1, price: 50 },
    ];
  }
  if (moduleSlug === "sap-33") {
    return [
      { item: "สภ.33 คำขอประกาศนียบัตรวิชาชีพ", qty: 4, price: 2000 },
      { item: "ค่าธรรมเนียม", qty: 1, price: 20 },
      { item: "ค่าจัดส่ง", qty: 1, price: 50 },
    ];
  }
  return [
    {
      item: "สภ.22 คำขอเปลี่ยนชื่อตัว ชื่อสกุล เพิ่มยศ หรือเพิ่มอภิไธย",
      qty: 1,
      price: 500,
    },
    ...(replacement ? [{ item: "สภ.21 คำขอใบแทนใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม", qty: 1, price: 200 }] : []),
    { item: "ค่าธรรมเนียม", qty: 1, price: 20 },
    { item: "ค่าจัดส่ง", qty: 1, price: 50 },
  ];
}

export const SAP79_FORM = "สภ.79 คำขอกลับมาใช้ใบประกอบวิชาชีพเภสัชกรรม";

/** Mock: วันที่หยุดประกอบวิชาชีพมาจากระบบ (ผู้ใช้แก้ไขไม่ได้) */
export const SAP79_STOPPED_ON = "12/01/2558";

export const SAP79_REJECTION = {
  reviewedOn: "01/12/2569",
  reason: "เอกสารประกอบการพิจารณาไม่ครบถ้วน กรุณาติดต่อฝ่ายทะเบียนและใบอนุญาต",
};

export const SAP79_HISTORY_ROW: HistoryRow = {
  id: "sap-79-wireframe",
  requestNo: "2569/011",
  date: "27 มีนาคม 2569 01:00",
  form: SAP79_FORM,
  paymentStatus: "ไม่เสียค่าธรรมเนียม",
  paymentTone: "neutral",
  processStatus: "รอตรวจสอบ",
  processTone: "warning",
  moduleSlug: "sap-79",
};

/** สภ.28 — หลักสูตรที่ใช้ขอหนังสืออนุมัติ/วุฒิบัตร (Figma S1) ข้อมูลตัวอย่าง */
export const SAP28_COURSES: typeof MOCK_COURSES = [
  {
    id: "w1",
    course: "วุฒิบัตรแสดงความรู้ ความชำนาญในการประกอบวิชาชีพเภสัชกรรม สาขาเภสัชบำบัด",
    branch: "",
    batch: "62/2569",
    date: "27 มี.ค 2569",
    firstDate: "2026-03-27",
    lastDate: "2026-03-27",
  },
  {
    id: "w2",
    course: "วุฒิบัตรแสดงความรู้ความชำนาญในการประกอบวิชาชีพเภสัชกรรม คุ้มครองผู้บริโภคด้านยาและสุขภาพ",
    branch: "",
    batch: "62/2569",
    date: "27 มี.ค 2569",
    firstDate: "2026-03-27",
    lastDate: "2026-03-27",
    requestNumber: 2,
  },
];

export const SAP28_HISTORY_ROW: HistoryRow = {
  id: "sap28-1",
  requestNo: "2569/007",
  date: "27 มีนาคม 2569 01:00",
  form: "สภ.28 คำขอหนังสืออนุมัติหรือวุฒิบัตรแสดงความรู้ความชำนาญฯ",
  paymentStatus: "ชำระเงินแล้ว",
  paymentTone: "success",
  processStatus: "กำลังดำเนินการ",
  processTone: "warning",
  moduleSlug: "sap-28",
};

/** สภ.46 — 1 กิจกรรม = 1 หมายเลขคำขอ (Figma S5 แถว 2569/009, 2569/010) */
export const SAP46_HISTORY_ROWS: HistoryRow[] = [
  {
    id: "sap46-009",
    requestNo: "2569/009",
    date: "27 มีนาคม 2569 01:00",
    form: "สภ.46 คำขอกำหนดและรับรองหน่วยกิตการศึกษาต่อเนื่องฯ",
    paymentStatus: "ชำระเงินแล้ว",
    paymentTone: "success",
    processStatus: "ดำเนินการสำเร็จ",
    processTone: "success",
    moduleSlug: "sap-46",
    href: "/service/e-service/sap-46/result?requestNo=2569%2F009",
  },
  {
    id: "sap46-010",
    requestNo: "2569/010",
    date: "27 มีนาคม 2569 01:00",
    form: "สภ.46 คำขอกำหนดและรับรองหน่วยกิตการศึกษาต่อเนื่องฯ",
    paymentStatus: "ชำระเงินแล้ว",
    paymentTone: "success",
    processStatus: "ไม่อนุมัติ",
    processTone: "danger",
    moduleSlug: "sap-46",
    href: "/service/e-service/sap-46/result?state=rejected&requestNo=2569%2F010",
  },
];

export const SAP701_HISTORY_ROW: HistoryRow = {
  id: "sap-70-1-wireframe",
  requestNo: "2569/012",
  date: "27 มีนาคม 2569 01:00",
  form: "สภ.70/1 คำขอการรับประเมินความรู้ทางการศึกษาต่อเนื่องฯ",
  paymentStatus: "ชำระเงินแล้ว",
  paymentTone: "success",
  processStatus: "อนุญาตให้สอบ",
  processTone: "success",
  moduleSlug: "sap-70-1",
};

export const SAP19_HISTORY_ROW: HistoryRow = {
  id: "sap-19-wireframe",
  requestNo: "2569/003",
  date: "27 มีนาคม 2569 01:00",
  form: "สภ.19 คำขอหนังสือรับรองการขึ้นทะเบียนฯ",
  paymentStatus: "ชำระเงินแล้ว",
  paymentTone: "success",
  processStatus: "อยู่ระหว่างจัดส่งเอกสาร",
  processTone: "warning",
  moduleSlug: "sap-19",
  href: "/service/e-service/sap-19/delivery",
};

export const SAP21_HISTORY_ROW: HistoryRow = {
  id: "sap-21-wireframe",
  requestNo: "2569/006",
  date: "27 มีนาคม 2569 01:00",
  form: "สภ.21 คำขอใบแทนใบอนุญาตฯ",
  paymentStatus: "ชำระเงิน",
  paymentTone: "action",
  processStatus: "รอการชำระเงิน",
  processTone: "warning",
  moduleSlug: "sap-21",
};

export const SAP78_DECISION = {
  approvedTitle: "อนุญาตให้หยุดประกอบวิชาชีพเภสัชกรรมเป็นการชั่วคราว",
  deniedTitle: "ไม่อนุญาตให้หยุดประกอบวิชาชีพเภสัชกรรมเป็นการชั่วคราว",
  startOn: "01/12/2569",
  reviewedOn: "01/12/2569",
  approvedNote: "สภาเภสัชกรรมจะจัดส่งหนังสือรับรองการอนุญาตให้หยุดประกอบวิชาชีพเภสัชกรรมให้ตามที่อยู่ที่แจ้งไว้",
  deniedReason: "[หมายเหตุที่เจ้าหน้าที่ระบุมา]",
};

export const SAP78_HISTORY_ROW: HistoryRow = {
  id: "sap-78-wireframe",
  requestNo: "2569/005",
  date: "27 มีนาคม 2569 01:00",
  form: "สภ.78 คำขอหยุดประกอบวิชาชีพเภสัชกรรม",
  paymentStatus: "กำลังคืนเงิน",
  paymentTone: "warning",
  processStatus: "รอดำเนินการ",
  processTone: "warning",
  moduleSlug: "sap-78",
};

/** ประวัติการยื่นคำขอเป็นของรวมทุกแบบฟอร์ม (Figma S5) ทุก URL /<slug>/history ใช้ชุดเดียวกัน */
export const ALL_HISTORY_ROWS: HistoryRow[] = [
  SAP12_HISTORY_ROW,
  ID_CARD_HISTORY_ROW,
  SAP78_HISTORY_ROW,
  SAP19_HISTORY_ROW,
  SAP701_HISTORY_ROW,
  SAP21_HISTORY_ROW,
  SAP28_HISTORY_ROW,
  SAP79_HISTORY_ROW,
  ...SAP46_HISTORY_ROWS,
  ...MOCK_HISTORY,
];
