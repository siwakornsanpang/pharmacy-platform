import {
  EMPTY_JURISTIC_RECEIPT,
  EMPTY_PHARMACIST_RECEIPT,
  MOCK_RENEWAL_RECEIPT,
  MOCK_SAVED_ADDRESSES,
  type JuristicReceiptInfo,
  type PharmacistReceiptInfo,
  type SavedAddress,
} from "./mockData";
import { useDraft } from "./requestDraft";

/** สิ่งที่เลือกในหน้าชำระเงิน หน้าดำเนินการและจัดส่งอ่านชุดเดียวกันเพื่อให้ยอดและที่อยู่ตรงกัน */
export type PaymentForm = {
  shipMode: "council" | "mine";
  addresses: SavedAddress[];
  selectedAddressId: string;
  receiptMode: "pharmacist" | "juristic";
  pharmacistReceipt: PharmacistReceiptInfo;
  juristicReceipt: JuristicReceiptInfo;
};

export const paymentKey = (slug: string) => `${slug}:payment`;

export function initialPaymentForm(slug: string, pickup: boolean): PaymentForm {
  return {
    shipMode: slug === "sap-22" && !pickup ? "mine" : "council",
    addresses: MOCK_SAVED_ADDRESSES,
    selectedAddressId: (MOCK_SAVED_ADDRESSES.find((address) => address.isDefault) ?? MOCK_SAVED_ADDRESSES[0]).id,
    receiptMode: "pharmacist",
    pharmacistReceipt: slug === "sap-17-1" ? MOCK_RENEWAL_RECEIPT : EMPTY_PHARMACIST_RECEIPT,
    juristicReceipt: EMPTY_JURISTIC_RECEIPT,
  };
}

export function selectedPaymentAddress({ addresses, selectedAddressId }: PaymentForm) {
  return addresses.find((address) => address.id === selectedAddressId) ?? addresses[0];
}

/** วิธีรับเอกสารที่เลือกไว้ (undefined = ยังไม่เคยเปิดหน้าชำระเงินในแท็บนี้) */
export function useDeliveryChoice(slug: string): { pickup: boolean; address?: SavedAddress } | undefined {
  const form = useDraft<PaymentForm>(paymentKey(slug));
  if (!form) return undefined;
  return form.shipMode === "council" ? { pickup: true } : { pickup: false, address: selectedPaymentAddress(form) };
}
