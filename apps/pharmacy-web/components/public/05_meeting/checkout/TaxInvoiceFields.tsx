import { AddressLocationFields, RequiredField } from "@/components/public/04_service/e-service/AddressFields";
import shell from "@/components/public/04_service/e-service/EServiceShell.module.css";
import type { TaxInvoiceInput } from "@/lib/conference/types";
import styles from "./checkout-flow.module.css";

export function TaxInvoiceFields({
  value,
  errors,
  onChange,
  hideType,
}: {
  hideType?: boolean;
  value: TaxInvoiceInput;
  errors: Partial<Record<keyof TaxInvoiceInput, string>>;
  onChange: (name: keyof TaxInvoiceInput, next: string | null) => void;
}) {
  function field(name: keyof TaxInvoiceInput) {
    return { name, value: value[name] ?? "", error: errors[name], onChange: (next: string) => onChange(name, next) };
  }
  return (
    <div className={styles.invoicePanel}>
      {!hideType && (
        <div className={styles.segmented} role="radiogroup" aria-label="ประเภทผู้เสียภาษี">
          <label>
            <input
              type="radio"
              name="taxpayerType"
              checked={value.taxpayerType === "individual"}
              onChange={() => onChange("taxpayerType", "individual")}
            />
            <span>บุคคลธรรมดา</span>
          </label>
          <label>
            <input
              type="radio"
              name="taxpayerType"
              checked={value.taxpayerType === "juristic"}
              onChange={() => onChange("taxpayerType", "juristic")}
            />
            <span>นิติบุคคล</span>
          </label>
        </div>
      )}
      <div key={value.taxpayerType} className={shell.fieldGrid}>
        <RequiredField {...field("taxpayerName")} label="ชื่อผู้เสียภาษี" placeholder="ชื่อบุคคลหรือชื่อนิติบุคคล" />
        <RequiredField {...field("taxId")} label="เลขประจำตัวผู้เสียภาษี" numeric placeholder="13 หลัก" />
        {value.taxpayerType === "juristic" && (
          <>
            <RequiredField
              {...field("branchType")}
              label="ประเภทสาขา"
              placeholder="เลือกประเภทสาขา"
              options={[
                { value: "headOffice", label: "สำนักงานใหญ่" },
                { value: "branch", label: "สาขา" },
              ]}
            />
            {value.branchType === "branch" && (
              <RequiredField {...field("branchNumber")} label="เลขสาขา" numeric placeholder="5 หลัก" />
            )}
          </>
        )}
        <RequiredField {...field("addressLine")} label="ที่อยู่" type="textarea" wide placeholder="เลขที่ อาคาร ถนน" />
        <AddressLocationFields value={value} errors={errors} onChange={onChange} />
        <RequiredField {...field("email")} label="อีเมลรับเอกสาร" type="email" placeholder="อีเมลรับเอกสาร" />
        <RequiredField {...field("phone")} label="เบอร์โทรศัพท์" type="tel" placeholder="เบอร์โทรศัพท์" />
      </div>
    </div>
  );
}
