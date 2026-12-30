"use client";

import Link from "next/link";
import styles from "./ServiceList.module.css";
import SectionHeader from "@/components/ui/SectionHeader";
import { useAuth } from "@/context/AuthContext";
import { ServiceItem } from "@/features/content/mapping";
import { isServiceAllowedForUnlicensed, resolveEServiceHref } from "@/components/public/04_service/e-service/eServiceConfig";

interface ServiceListProps {
  services: ServiceItem[];
  title?: string;
  viewAllHref?: string;
  viewAllText?: string;
}

// สภ.17 is already included in the สภ.12 registration flow.
function isStandaloneSap17({ name, shortName }: ServiceItem) {
  const labels = `${name} ${shortName ?? ""}`;
  return /สภ\.\s*17\b(?!\s*\/)/.test(labels) && !/สภ\.\s*12\b/.test(labels);
}

// สภ.12 is the new-member application. Match its target because the CMS can rename or reorder it.
function isMembershipApplication({ name, shortName, linkUrl }: ServiceItem) {
  const href = resolveEServiceHref(name, shortName) || linkUrl || "";
  return /^\/service\/e-service\/sap-12(?:\/|$|\?)/.test(href);
}

export default function ServiceList({
  services,
  title = "E-Service",
  viewAllHref,
  viewAllText = "ดูทั้งหมด",
}: ServiceListProps) {
  const { isLoggedIn, isLicensed, authReady } = useAuth();
  if (!services || services.length === 0) return null;

  const orderedServices = [...services]
    .filter((item) => !item.isPopular && !isStandaloneSap17(item))
    .filter((item) => !isLicensed || !isMembershipApplication(item))
    .sort((a, b) => a.order - b.order);

  if (orderedServices.length === 0) return null;

  const restrictToNewGrad = authReady && isLoggedIn && !isLicensed;
  const resolvedViewAllHref =
    restrictToNewGrad && viewAllHref && !isServiceAllowedForUnlicensed(viewAllHref)
      ? "/service/e-service/sap-12/history"
      : viewAllHref;

  return (
    <section className={styles.section}>
      <div className={styles.sectionCon}>
        <SectionHeader
          className={styles.listHeader}
          title={title}
          viewAllHref={resolvedViewAllHref}
          viewAllText={viewAllText}
        />
        <div className={styles.serviceListGrid}>
          {orderedServices.map((item, index) => {
            const localHref = resolveEServiceHref(item.name, item.shortName);
            const href = localHref || item.linkUrl || null;
            const label = (item.shortName || item.name || "").trim();
            const locked = restrictToNewGrad && !isServiceAllowedForUnlicensed(href);
            const content = (
              <div className={`${styles.serviceLabel} ThaiFont`} title={label}>
                <span className={styles.serviceIndex}>{index + 1}.</span>
                <span className={styles.serviceText}>{label}</span>
              </div>
            );

            if (href && !locked) {
              return (
                <Link
                  key={item.id}
                  href={href}
                  className={styles.serviceListItem}
                  target={!localHref && href.startsWith("http") ? "_blank" : "_self"}
                  rel={
                    !localHref && href.startsWith("http")
                      ? "noopener noreferrer"
                      : undefined
                  }
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  {content}
                </Link>
              );
            }

            return (
              <div
                key={item.id}
                aria-disabled={locked || undefined}
                title={locked ? "ต้องยื่นคำขอขึ้นทะเบียน (สภ.12) และได้รับใบอนุญาตก่อน" : undefined}
                className={`${styles.serviceListItem} ${locked ? styles.serviceListItemLocked : ""}`}
              >
                {content}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
