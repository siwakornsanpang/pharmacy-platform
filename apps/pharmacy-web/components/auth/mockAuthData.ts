export interface EligibleMember {
  idNumber: string;
  university: string;
  displayName: string;
}

export const MOCK_OTP = "111222";

export const MOCK_UNIVERSITIES = [
  "คณะเภสัชศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย",
  "คณะเภสัชศาสตร์ มหาวิทยาลัยมหิดล",
  "คณะเภสัชศาสตร์ มหาวิทยาลัยเชียงใหม่",
  "คณะเภสัชศาสตร์ มหาวิทยาลัยขอนแก่น",
  "คณะเภสัชศาสตร์ มหาวิทยาลัยสงขลานครินทร์",
] as const;

export const MOCK_ELIGIBLE_MEMBERS: EligibleMember[] = [
  {
    idNumber: "1234567890123",
    university: "คณะเภสัชศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย",
    displayName: "ภก. สมชาย รักชาติ",
  },
  {
    idNumber: "1234567890124",
    university: "คณะเภสัชศาสตร์ มหาวิทยาลัยมหิดล",
    displayName: "ภญ. วราภรณ์ ใจดี",
  },
];

export function findEligibleMember(
  idNumber: string,
  university: string
): EligibleMember | null {
  const normalizedId = idNumber.trim();
  const normalizedUniversity = university.trim();
  if (!normalizedId || !normalizedUniversity) {
    return null;
  }
  return (
    MOCK_ELIGIBLE_MEMBERS.find(
      (member) =>
        member.idNumber === normalizedId &&
        member.university === normalizedUniversity
    ) ?? null
  );
}

export function isValidEmail(email: string): boolean {
  const normalized = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[\s-]/g, "");
  return /^0\d{8,9}$/.test(digits);
}

export function maskEmail(email: string): string {
  const normalized = email.trim();
  const atIndex = normalized.indexOf("@");
  if (atIndex <= 0) {
    return normalized;
  }
  const local = normalized.slice(0, atIndex);
  const domain = normalized.slice(atIndex);
  const visibleLength = local.length <= 2 ? 1 : 3;
  return `${local.slice(0, visibleLength)}***${domain}`;
}
