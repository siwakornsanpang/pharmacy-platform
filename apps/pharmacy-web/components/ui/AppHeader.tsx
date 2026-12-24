"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getEServiceModule } from "@/components/public/04_service/e-service/eServiceConfig";
import Navbar from "./Navbar";
import MemberNavbar from "./MemberNavbar";

export default function AppHeader() {
  const pathname = usePathname();
  const { authReady, isLoggedIn } = useAuth();

  // Hide navbar on auth pages
  if (pathname === "/login" || pathname === "/register" || pathname === "/forgot-password") {
    return null;
  }
  const slug = pathname.match(/^\/(?:service|04_service)\/e-service\/([^/]+)(?:\/|$)/)?.[1];
  const service = slug ? getEServiceModule(slug) : undefined;

  return (
    <header className="sticky top-0 z-[1100]">
      {authReady && isLoggedIn ? (
        // หน้าในแต่ละบริการใช้ header แถวเดียว (ไม่มีเมนูแถวล่าง) ขนาดเท่ากันทุกบริการ
        <MemberNavbar key={pathname} compact={!!service} mobileService={service?.compactMobile ? slug : undefined} />
      ) : <Navbar />}
    </header>
  );
}
