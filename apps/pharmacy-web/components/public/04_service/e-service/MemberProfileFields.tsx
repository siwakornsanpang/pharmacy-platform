import styles from "./pages/Sap22ApplyPage.module.css";

const profile = [
  ["ชื่อภาษาไทย", "ภก. สมชาย รักชาติ"],
  ["ชื่อภาษาอังกฤษ", "Mr.Somchai Rakchat"],
  ["เลขประจำตัวสภ.", "ภ.1234"],
  ["เลขบัตรประจำตัวประชาชน", "1 5021 31549 878"],
] as const;

export default function MemberProfileFields({ className }: { className: string }) {
  return (
    <dl className={className}>
      {profile.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
}

export function MemberProfileCard() {
  return (
    <section className={styles.panel}>
      <h2>ข้อมูลส่วนตัว</h2>
      <MemberProfileFields className={styles.profile} />
    </section>
  );
}
