"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AuthToast from "./AuthToast";
import styles from "./AuthCardShell.module.css";

export interface AuthCardShellProps {
  backHref?: string;
  onBack?: () => void;
  hideLogo?: boolean;
  toast?: { type: "error" | "success"; message: string } | null;
  onCloseToast?: () => void;
  children: React.ReactNode;
}

export default function AuthCardShell({
  backHref,
  onBack,
  hideLogo = false,
  toast,
  onCloseToast,
  children,
}: AuthCardShellProps) {
  return (
    <div className={`${styles.wrapper} ThaiFont`} data-auth-page>
      {toast ? (
        <AuthToast
          type={toast.type}
          message={toast.message}
          onClose={onCloseToast ?? (() => {})}
        />
      ) : null}

      <main className={styles.card}>
        <div className={styles.leftColumn}>
          <Image
            src="/images/public/auth/pharmacist-side.png"
            alt="เภสัชกรสภาเภสัชกรรม"
            fill
            sizes="502px"
            className={styles.leftImage}
            priority
          />
        </div>

        <div className={styles.rightColumn}>
          {backHref ? (
            <Link href={backHref} className={styles.backBtn}>
              <ArrowLeft size={20} aria-hidden="true" />
              <span>กลับ</span>
            </Link>
          ) : onBack ? (
            <button type="button" onClick={onBack} className={styles.backBtn}>
              <ArrowLeft size={20} aria-hidden="true" />
              <span>กลับ</span>
            </button>
          ) : null}

          <div className={styles.rightInner}>
            {!hideLogo ? (
              <Image
                src="/images/public/service/id-card-crest.png"
                alt="ตราสัญลักษณ์สภาเภสัชกรรม"
                width={82}
                height={120}
                className={styles.crestLogo}
                priority
              />
            ) : null}

            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
