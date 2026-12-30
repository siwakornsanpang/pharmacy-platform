import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import MemberNavbar from "@/components/ui/MemberNavbar";
import ServiceList from "@/components/member/service/ServiceList";
import { middleware } from "@/middleware";
import { PHARMACY_SESSION_COOKIE } from "@/lib/server/pharmacy-auth/session";
import { createSession } from "@/lib/server/pharmacy-auth/session-store";

const authState = vi.hoisted(() => ({
  isLoggedIn: true,
  isLicensed: false,
  userName: "สมหญิง ใจงาม",
  userId: "",
  authReady: true,
  refresh: vi.fn(),
  logout: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => authState,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/service",
}));

const sampleServices = [
  {
    id: 1,
    name: "สภ.12 คำขอขึ้นทะเบียนและขอรับใบอนุญาต",
    shortName: "สภ.12",
    description: "สมัครสมาชิกและขอรับใบอนุญาต",
    linkUrl: null,
    iconUrl: null,
    isPopular: false,
    popularOrder: 0,
    order: 1,
  },
  {
    id: 2,
    name: "สภ.22 คำขอใบแทนใบอนุญาต",
    shortName: "สภ.22",
    description: "ขอใบแทนใบอนุญาต",
    linkUrl: null,
    iconUrl: null,
    isPopular: false,
    popularOrder: 0,
    order: 2,
  },
];

beforeEach(() => {
  vi.stubEnv("BACKEND_API_URL", "https://backend.example.test");
  vi.stubEnv("PHARMACY_WEB_ORIGIN", "https://app.example.test");
  vi.stubEnv("PHARMACY_SESSION_SECRET", "fake-pharmacy-session-secret-at-least-32-ch");
  vi.stubEnv("ACADEMY_BRIDGE_KEY", "fake-academy-secret");
  vi.stubEnv("CONFERENCE_API_URL", "https://conference.example.test");
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("Unlicensed new-graduate account restrictions", () => {
  it.each([[false, "sap-12"], [true, "sap-33"]] as const)("routes the mobile history link for licensed=%s and closes with Escape", (licensed, slug) => {
    authState.isLicensed = licensed;
    render(<MemberNavbar />);
    const toggle = screen.getByLabelText("เมนูสมาชิก");
    const menu = toggle.closest("details")!;
    fireEvent.click(toggle);
    expect(within(menu).getByText("ประวัติคำขอ")).toHaveAttribute("href", `/service/e-service/${slug}/history`);
    expect(within(menu).getByText("งานประชุม")).toHaveAttribute("href", "/meeting");
    fireEvent.keyDown(toggle, { key: "Escape" });
    expect(menu.open).toBe(false);
    expect(toggle).toHaveFocus();
  });

  it("hides license number in MemberNavbar when account has no pharmacist license", () => {
    authState.isLicensed = false;
    authState.userName = "สมหญิง ใจงาม";
    authState.userId = "";

    const { rerender } = render(<MemberNavbar />);
    expect(screen.getByText("สวัสดี สมหญิง ใจงาม")).toBeInTheDocument();
    expect(screen.queryByText(/ภ12345/)).not.toBeInTheDocument();

    authState.isLicensed = true;
    authState.userName = "ภก. สมชาย รักชาติ";
    authState.userId = "ภ12345";
    rerender(<MemberNavbar />);
    expect(screen.getByText("สวัสดี ภก. สมชาย รักชาติ")).toBeInTheDocument();
    expect(screen.getByText("ภ12345")).toBeInTheDocument();
  });

  it("shows all services in ServiceList but locks non-SAP12 services for unlicensed accounts", () => {
    authState.isLicensed = false;
    authState.userId = "";

    render(<ServiceList services={sampleServices} />);
    expect(screen.getByRole("link", { name: /สภ\.12/ })).toHaveAttribute(
      "href",
      "/service/e-service/sap-12"
    );
    expect(screen.queryByRole("link", { name: /สภ\.22/ })).toBeNull();
    expect(screen.getByText("สภ.22").closest("[aria-disabled='true']")).not.toBeNull();
  });

  it("blocks direct URL access to non-SAP12 e-services for unlicensed sessions in middleware", () => {
    const unlicensedCookie = createSession(
      {
        provider: "pharmacy-council",
        subject: "mock-user-newgrad-1",
        pharmacistLicense: "",
        firstName: "สมหญิง",
        lastName: "ใจงาม",
        email: "newgrad1@example.test",
        phone: "0800000451",
      },
      300
    );
    const licensedCookie = createSession(
      {
        provider: "pharmacy-council",
        subject: "mock-user-ph123",
        pharmacistLicense: "ภ12345",
        firstName: "สมชาย",
        lastName: "รักชาติ",
        email: "somchai@example.test",
        phone: "0800000440",
      },
      300
    );

    const sap12Req = new NextRequest("http://localhost:3000/service/e-service/sap-12/apply", {
      headers: { cookie: `${PHARMACY_SESSION_COOKIE}=${unlicensedCookie}` },
    });
    expect(middleware(sap12Req).status).toBe(200);

    const sap22BlockedReq = new NextRequest("http://localhost:3000/service/e-service/sap-22/apply", {
      headers: { cookie: `${PHARMACY_SESSION_COOKIE}=${unlicensedCookie}` },
    });
    const blockedRes = middleware(sap22BlockedReq);
    expect(blockedRes.status).toBe(307);
    expect(blockedRes.headers.get("location")).toBe("http://localhost:3000/service");

    const sap22AllowedReq = new NextRequest("http://localhost:3000/service/e-service/sap-22/apply", {
      headers: { cookie: `${PHARMACY_SESSION_COOKIE}=${licensedCookie}` },
    });
    expect(middleware(sap22AllowedReq).status).toBe(200);
  });

  describe("สภ.12 for licensed pharmacists", () => {
    const visit = (path: string, pharmacistLicense: string) => {
      const session = createSession({
        provider: "pharmacy-council", subject: "sap12-access", pharmacistLicense,
        firstName: "สมชาย", lastName: "รักชาติ", email: null, phone: null,
      }, 300);
      return middleware(new NextRequest(`http://localhost:3000${path}`, {
        headers: { cookie: `${PHARMACY_SESSION_COOKIE}=${session}` },
      }));
    };

    it.each(["", "/apply", "/evidence", "/payment"])("sends members away from sap-12%s but lets new graduates in", (step) => {
      for (const base of ["/service", "/04_service"]) {
        const path = `${base}/e-service/sap-12${step}`;
        expect(visit(path, "ภ12345").headers.get("location")).toBe("http://localhost:3000/service");
        expect(visit(path, "").headers.get("x-middleware-next")).toBe("1");
      }
    });

    it.each(["detail", "delivery", "history"])("keeps sap-12/%s open to members", (step) => {
      expect(visit(`/service/e-service/sap-12/${step}`, "ภ12345").headers.get("x-middleware-next")).toBe("1");
    });
  });
});
