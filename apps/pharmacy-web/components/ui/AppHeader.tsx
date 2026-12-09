"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getEServiceModule } from "@/components/public/04_service/e-service/eServiceConfig";
import Navbar from "./Navbar";
import MemberNavbar from "./MemberNavbar";

export default function AppHeader() {
  const pathname = usePathname();
  const { authReady, isLoggedIn } = useAuth();

  // Hide navbar on login page
  if (pathname === "/login") {
    return null;
  }
  const slug = pathname.match(/^\/(?:service|04_service)\/e-service\/([^/]+)(?:\/|$)/)?.[1];
  const service = slug ? getEServiceModule(slug) : undefined;

  return (
    <header className="sticky top-0 z-[1100]">
      {authReady && isLoggedIn ? (
        <MemberNavbar compact={!!service && slug !== "sap-12"} mobileService={service?.compactMobile ? slug : undefined} />
      ) : <Navbar />}
    </header>
  );
}
