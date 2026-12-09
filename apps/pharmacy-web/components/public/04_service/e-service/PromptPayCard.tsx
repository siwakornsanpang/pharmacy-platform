import { QrCode } from "lucide-react";
import styles from "./EServiceShell.module.css";

function formatMmSs(totalSec: number) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function PromptPayCard({ seconds }: { seconds: number }) {
  return (
    <section className={styles.promptPayCard}>
      <div className={`${styles.promptPayHead} ThaiFont`}>
        <span className={styles.promptPayHeadMark}>P</span>
        Promptpay
      </div>
      <p className={`${styles.payCountdown} ThaiFont`}>
        กรุณาชำระภายใน <strong>{formatMmSs(seconds)}</strong>
      </p>
      <div className={styles.promptPayBody}>
        <div className={styles.thaiQrBanner}>Thai QR Payment</div>
        <div className={styles.promptPayLogoRow}>
          <span className={styles.promptPayLogo}>PromptPay</span>
        </div>
        <div className={styles.qrBoxLarge}>
          <QrCode size={180} strokeWidth={1.2} color="#0b1f4a" />
        </div>
        <p className={`${styles.qrOrgName} ThaiFont`}>สภาเภสัชกรรม</p>
      </div>
    </section>
  );
}
