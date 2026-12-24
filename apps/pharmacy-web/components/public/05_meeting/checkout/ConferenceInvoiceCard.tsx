import { useRef } from "react";
import { Building2, UserRound } from "lucide-react";
import shell from "@/components/public/04_service/e-service/EServiceShell.module.css";
import receipt from "@/components/public/04_service/e-service/PaymentCards.module.css";
import { emptyTaxInvoice, validateTaxInvoice } from "@/lib/conference/checkout";
import type { TaxInvoiceInput } from "@/lib/conference/types";
import type { BuyerProps } from "./ConferenceGate";
import { TaxInvoiceFields } from "./TaxInvoiceFields";
import ui from "./conference-payment.module.css";

type Kind = TaxInvoiceInput["taxpayerType"];
type Props = {
  profile: BuyerProps["profile"];
  value?: TaxInvoiceInput;
  onChange: (invoice?: TaxInvoiceInput) => void;
  disabled: boolean;
  showErrors: boolean;
};

export function ConferenceInvoiceCard({ profile, value, onChange, disabled, showErrors }: Props) {
  const drafts = useRef<Partial<Record<Kind, TaxInvoiceInput>>>({});
  const lastType = useRef<Kind>("individual");
  const personal = profile.pharmacistLicense ? "นามเภสัชกร" : "บุคคลธรรมดา";
  function choose(type?: Kind) {
    if (value) {
      lastType.current = value.taxpayerType;
      drafts.current[value.taxpayerType] = value;
    }
    if (!type) {
      onChange(undefined);
      return;
    }
    onChange(
      drafts.current[type] ?? {
        ...emptyTaxInvoice(),
        taxpayerType: type,
        taxpayerName: type === "individual" ? profile.displayName : "",
        email: profile.email ?? "",
        phone: profile.phone ?? "",
      },
    );
  }
  return (
    <section className={`${shell.card} ${receipt.receiptCard} ${ui.invoice} ThaiFont`}>
      <h2 className={receipt.receiptTitle}>
        <label className={ui.requestInvoice}>
          <input
            type="checkbox"
            checked={!!value}
            disabled={disabled}
            onChange={(e) => choose(e.target.checked ? lastType.current : undefined)}
          />
          ขอใบกำกับภาษี
        </label>
      </h2>
      {value && (
        <>
          <div className={receipt.receiptChoices}>
            {(["individual", "juristic"] as const).map((type) => {
              const Icon = type === "individual" ? UserRound : Building2;
              return (
                <button
                  key={type}
                  type="button"
                  className={`${receipt.receiptChoice} ${value.taxpayerType === type ? receipt.receiptChoiceActive : ""}`}
                  aria-pressed={value.taxpayerType === type}
                  disabled={disabled}
                  onClick={() => choose(type)}
                >
                  <Icon size={24} strokeWidth={1.5} aria-hidden />
                  {type === "individual" ? personal : "นิติบุคคล"}
                </button>
              );
            })}
          </div>
          <fieldset className={ui.invoiceFields} disabled={disabled}>
            <TaxInvoiceFields
              hideType
              value={value}
              errors={showErrors ? validateTaxInvoice(value) : {}}
              onChange={(name, next) =>
                onChange({
                  ...value,
                  [name]: next,
                  ...(name === "branchType" && next !== "branch" ? { branchNumber: null } : {}),
                })
              }
            />
          </fieldset>
          <p className={receipt.receiptWarning}>กรุณาตรวจสอบข้อมูลใบกำกับภาษีก่อนยืนยันการชำระเงิน</p>
        </>
      )}
    </section>
  );
}
