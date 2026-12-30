"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getEServiceModule } from "@/components/public/04_service/e-service/eServiceConfig";
import styles from "./MemberNavbar.module.css";

type NavLink =
    | { name: string; href: string; children?: undefined }
    | {
          name: string;
          href: string;
          children: { name: string; href: string }[];
      };

const memberLinks: NavLink[] = [
    { name: "หน้าแรก", href: "/home" },
    { name: "ข้อมูลของฉัน", href: "/profile" },
    {
        name: "E-Service",
        href: "/service",
        children: [
            { name: "ยื่นคำขอ", href: "/service" },
            { name: "ประวัติคำขอ", href: "/service/e-service/sap-33/history" },
        ],
    },
    { name: "งานประชุม", href: "/meeting" },
    { name: "Pharmacy Academy", href: "/learning" },
    { name: "สินค้าสภาเภสัชกรรม", href: "/store" },
];

function isLinkActive(pathname: string, href: string) {
    if (href === "/home") return pathname === "/" || pathname === "/home";
    if (href === "/service") {
        return pathname === "/service" || pathname.startsWith("/service/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
}

export default function MemberNavbar({ compact = false, mobileService }: { compact?: boolean; mobileService?: string }) {
    const pathname = usePathname();
    const { isLicensed, userName, userId, logout } = useAuth();
    const [openDropdown, setOpenDropdown] = useState<string | null>(null);
    const mobileMenu = useRef<HTMLDetailsElement>(null);
    const serviceHref = (href: string) => !isLicensed && href === "/service/e-service/sap-33/history"
        ? "/service/e-service/sap-12/history" : href;
    // บริการที่ไม่มีหน้าประวัติของตัวเอง (คำขอรหัสผ่าน) ใช้หน้าประวัติรวม
    const hasHistory = mobileService && getEServiceModule(mobileService)?.steps.some((step) => step.id === "history");
    const mobileHistoryHref = hasHistory ? `/service/e-service/${mobileService}/history` : serviceHref("/service/e-service/sap-33/history");
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (mobileMenu.current && !mobileMenu.current.contains(event.target as Node)) mobileMenu.current.open = false;
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setOpenDropdown(null);
            }
        };
        document.addEventListener("pointerdown", handleClickOutside);
        return () => document.removeEventListener("pointerdown", handleClickOutside);
    }, []);

    return (
        <nav data-service={mobileService} data-full={!compact || undefined} className={`${styles.navbar} ${mobileService ? styles.sap12 : ""} ThaiFont`}>
            <div className={styles.topBanner}>
                <div className={styles.brandArea}>
                    <Image
                        src="/images/public/icon.jpg"
                        alt="Logo"
                        width={40}
                        height={40}
                        className={styles.logo}
                    />
                    {mobileService && <Image unoptimized src="/images/public/service/id-card-crest.png" alt="" width={24} height={36} className={styles.sap12Crest} />}
                    <div>
                        <h1 className={styles.brandTitle}>สภาเภสัชกรรม</h1>
                        <p className={styles.brandSubtitle}>The Pharmacy Council of Thailand</p>
                    </div>

                    <div className={styles.navDivider}></div>
                    <h2 className={styles.systemName}>ระบบบริการผู้ประกอบวิชาชีพเภสัชกรรม</h2>
                </div>

                <div className={styles.actionsArea}>
                    <div className={styles.langSwitch}>
                        <svg
                            className={styles.langSwitchIcon}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
                            />
                        </svg>
                        <span className={styles.langSwitchText}>TH</span>
                    </div>

                    <div className={styles.userArea}>
                        <div className={styles.userInfo}>
                            <div className={styles.userDetails}>
                                <span className={styles.userGreeting}>สวัสดี {userName}</span>
                                {userId ? <span className={styles.userID}>{userId}</span> : null}
                            </div>
                            <div className={styles.avatarWrapper}>
                                <Image
                                    src={mobileService === "sap-23" || mobileService === "sap-29"
                                        ? "/images/public/service/sap12-nav-avatar.png"
                                        : "/images/public/member/image.png"}
                                    alt="Avatar"
                                    width={40}
                                    height={40}
                                    className={styles.userAvatar}
                                />
                            </div>
                        </div>
                        <button className={styles.logoutBtn} onClick={logout} title="ออกจากระบบ">
                            <LogOut size={14} />
                            <span>ออกจากระบบ</span>
                        </button>
                    </div>
                </div>
                {!compact && <details ref={mobileMenu} className={styles.memberMenu}
                    onKeyDown={e => {
                        if (e.key === "Escape") {
                            e.currentTarget.open = false;
                            e.currentTarget.querySelector("summary")?.focus();
                        }
                    }}>
                    <summary aria-label="เมนูสมาชิก">
                        <Image unoptimized src="/images/public/service/sap12-mobile-menu.svg" width={24} height={24} alt="" />
                        เมนู
                    </summary>
                    <div onClick={() => { if (mobileMenu.current) mobileMenu.current.open = false; }}>
                        {memberLinks.flatMap(link => link.children ?? [link]).map(item => {
                            const href = serviceHref(item.href);
                            const current = href === "/service" ? pathname === href : isLinkActive(pathname, href);
                            return <Link key={href} href={href} aria-current={current ? "page" : undefined}>
                                {href === "/service" ? "E-Service · ยื่นคำขอ" : item.name}
                            </Link>;
                        })}
                        <button type="button" onClick={logout}>ออกจากระบบ</button>
                    </div>
                </details>}
                {mobileService && <div className={styles.sap12Controls}>
                    <Image src="/images/public/service/sap12-nav-avatar.png" width={36} height={36} alt="" className={styles.sap12Avatar} />
                    <details key={pathname} className={styles.sap12Menu}>
                        <summary aria-label="เมนูสมาชิก">
                            <Image unoptimized src="/images/public/service/sap12-mobile-menu.svg" width={24} height={24} alt="" />
                        </summary>
                        <div>
                            <Link href="/home">หน้าแรก</Link>
                            <Link href="/profile">ข้อมูลของฉัน</Link>
                            <Link href="/service">งานบริการ</Link>
                            <Link href={mobileHistoryHref}>ประวัติการยื่นคำขอ</Link>
                            <button type="button" onClick={logout}>ออกจากระบบ</button>
                        </div>
                    </details>
                </div>}
            </div>

            {!compact && <div className={styles.lowerNav}>
                <div className={styles.navContainer}>
                    {memberLinks.map((link) => {
                        const isActive = isLinkActive(pathname, link.href);

                        if (link.children) {
                            const isOpen = openDropdown === link.name;
                            return (
                                <div
                                    key={link.name}
                                    className={styles.dropdownWrap}
                                    ref={dropdownRef}
                                >
                                    <button
                                        type="button"
                                        className={`${isActive ? styles.navItemActive : styles.navItem} ${styles.dropdownTrigger} ThaiFont`}
                                        aria-expanded={isOpen}
                                        aria-haspopup="menu"
                                        onClick={() =>
                                            setOpenDropdown(isOpen ? null : link.name)
                                        }
                                    >
                                        {link.name}
                                        <ChevronDown
                                            size={14}
                                            className={`${styles.dropdownChevron} ${isOpen ? styles.dropdownChevronOpen : ""}`}
                                        />
                                        {isActive && <div className={styles.activeIndicator} />}
                                    </button>

                                    {isOpen && (
                                        <div className={styles.dropdownMenu} role="menu">
                                            {link.children.map((child) => {
                                                const childHref = serviceHref(child.href);
                                                const childActive =
                                                    childHref === "/service"
                                                        ? pathname === "/service"
                                                        : pathname === childHref ||
                                                          pathname.startsWith(`${childHref}/`);
                                                return (
                                                    <Link
                                                        key={child.href}
                                                        href={childHref}
                                                        role="menuitem"
                                                        className={`${styles.dropdownItem} ${childActive ? styles.dropdownItemActive : ""} ThaiFont`}
                                                        onClick={() => setOpenDropdown(null)}
                                                    >
                                                        {child.name}
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        }

                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={`${isActive ? styles.navItemActive : styles.navItem} ThaiFont`}
                            >
                                {link.name}
                                {isActive && <div className={styles.activeIndicator} />}
                            </Link>
                        );
                    })}
                </div>
            </div>}
        </nav>
    );
}
