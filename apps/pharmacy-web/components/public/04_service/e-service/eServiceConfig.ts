export type EServiceStepId =
  | "apply"
  | "apply-manual"
  | "payment"
  | "payment-status"
  | "detail"
  | "delivery"
  | "history";

export type EServiceStep = {
  id: EServiceStepId;
  code: string;
  label: string;
  hrefSuffix: string;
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
      label: "จัดเตรียมเอกสาร",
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
    slug: "sap-33",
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
    slug: "sap-22",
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
];

export function getEServiceModule(slug: string): EServiceModule | undefined {
  return E_SERVICE_MODULES.find((m) => m.slug === slug);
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
      if (mod.slug === "sap-33") {
        return `/service/e-service/sap-33/apply`;
      }
      if (mod.slug === "sap-22") {
        return `/service/e-service/sap-22/apply`;
      }
      return `/service/e-service/${mod.slug}`;
    }
  }
  return null;
}
