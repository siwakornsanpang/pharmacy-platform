"use client";

import { useId, useState } from "react";
import provinces from "@/public/data/pharmacist-stats.json";
import styles from "./EServiceShell.module.css";

const provinceNames = provinces.map((p) => p.name).sort((a, b) => a.localeCompare(b, "th"));

type Props = {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  type?: "text" | "email" | "tel" | "textarea";
  numeric?: boolean;
  options?: readonly { label: string; value: string }[];
  wide?: boolean;
};

export function RequiredField({
  label,
  name,
  value,
  onChange,
  placeholder,
  error,
  type = "text",
  numeric,
  options,
  wide,
}: Props) {
  const id = useId();
  const [touched, setTouched] = useState(false);
  const message = touched && !value.trim() ? (options ? "กรุณาเลือก" : "กรุณากรอก") + label : error;
  const input = {
    id,
    name,
    value,
    required: true,
    className: "ThaiFont",
    onBlur: () => setTouched(true),
    "aria-invalid": !!message,
    "aria-describedby": message ? id + "-error" : undefined,
  };
  return (
    <div className={`${styles.field} ${wide ? styles.fieldWide : ""}`}>
      <label htmlFor={id} className="ThaiFont">
        {label}
        <span aria-hidden className={styles.requiredStar}>
          *
        </span>
      </label>
      {options ? (
        <select {...input} onChange={(e) => onChange(e.target.value)}>
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea {...input} placeholder={placeholder} rows={3} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input
          {...input}
          type={type}
          inputMode={numeric ? "numeric" : undefined}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {message && (
        <small role="alert" id={id + "-error"} className={styles.fieldError}>
          {message}
        </small>
      )}
    </div>
  );
}

type Location = Record<"province" | "district" | "subdistrict" | "postalCode", string>;
export function AddressLocationFields({
  value,
  onChange,
  errors = {},
  receipt = false,
}: {
  value: Location;
  onChange: (key: keyof Location, next: string) => void;
  errors?: Partial<Location>;
  receipt?: boolean;
}) {
  const names =
    value.province && !provinceNames.includes(value.province) ? [value.province, ...provinceNames] : provinceNames;
  function field(name: keyof Location) {
    return { name, value: value[name], error: errors[name], onChange: (next: string) => onChange(name, next) };
  }
  return (
    <>
      <RequiredField
        {...field("province")}
        label="จังหวัด"
        placeholder="เลือกจังหวัด"
        options={names.map((name) => ({ label: name, value: name }))}
      />
      <RequiredField {...field("district")} label="อำเภอ/เขต" placeholder={receipt ? "ปากช่อง" : "อำเภอหรือเขต"} />
      <RequiredField {...field("subdistrict")} label="ตำบล/แขวง" placeholder={receipt ? "ปากช่อง" : "ตำบลหรือแขวง"} />
      <RequiredField
        {...field("postalCode")}
        label="รหัสไปรษณีย์"
        numeric
        placeholder={receipt ? "30130" : "รหัสไปรษณีย์"}
      />
    </>
  );
}
