import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ServiceList from "@/components/member/service/ServiceList";
import type { ServiceItem } from "@/features/content/mapping";

const auth = vi.hoisted(() => ({ authReady: true, isLoggedIn: false, isLicensed: false }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => auth }));

afterEach(cleanup);

function service(order: number, name: string, shortName: string | null = null): ServiceItem {
  return {
    id: order, order, name, shortName, linkUrl: null, iconUrl: null,
    description: null, isPopular: false, popularOrder: 0,
  };
}

it.each([
  { isLoggedIn: false, isLicensed: false },
  { isLoggedIn: true, isLicensed: false },
])("links to the password form and skips standalone สภ.17 for %o", (state) => {
  Object.assign(auth, state);
  render(<ServiceList services={[
    service(1, "คำขอสมาชิก (สภ.12) และขอรับใบอนุญาต (สภ.17)", "คำขอสมาชิก"),
    service(2, "คำขอรหัสผ่าน"),
    service(3, "ต่อใบอนุญาต"),
    service(6, "คำขอขึ้นทะเบียนใบอนุญาตผู้ประกอบวิชาชีพ (สภ.17)"),
    service(7, "คำขอใบแทนใบอนุญาต (สภ.21)"),
  ]} />);

  expect(screen.getByRole("link", { name: /คำขอสมาชิก/ })).toHaveAttribute(
    "href", "/service/e-service/sap-12",
  );
  expect(screen.getByRole("link", { name: /2\.\s*คำขอรหัสผ่าน/ })).toHaveAttribute(
    "href", "/service/e-service/request-password/apply",
  );
  expect(screen.queryByText(/สภ\.17/)).toBeNull();
  const renewal = screen.getByText("ต่อใบอนุญาต");
  expect(renewal.parentElement).toHaveTextContent(/^3\./);
  if (state.isLoggedIn && !state.isLicensed) {
    expect(renewal.closest("[aria-disabled='true']")).not.toBeNull();
  } else {
    expect(renewal.closest("a")).toHaveAttribute("href", "/service/e-service/sap-17-1/apply");
  }
  expect(screen.getByText(/สภ\.21/).parentElement).toHaveTextContent(/^4\./);
});

it("hides the สภ.12 membership request from licensed pharmacists and renumbers the list", () => {
  Object.assign(auth, { isLoggedIn: true, isLicensed: true });
  render(<ServiceList services={[
    service(1, "คำขอสมาชิก"),
    { ...service(2, "ชื่อใหม่จาก CMS"), linkUrl: "/service/e-service/sap-12" },
    service(3, "คำขอรหัสผ่าน"),
    service(4, "ต่อใบอนุญาต"),
  ]} />);
  expect(screen.queryByText("คำขอสมาชิก")).toBeNull();
  expect(screen.queryByText("ชื่อใหม่จาก CMS")).toBeNull();
  expect(screen.getByRole("link", { name: /^1\.\s*คำขอรหัสผ่าน/ })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /^2\.\s*ต่อใบอนุญาต/ })).toHaveAttribute(
    "href", "/service/e-service/sap-17-1/apply",
  );
});

it("distinguishes renewal สภ.17/1 from standalone registration สภ.17", () => {
  Object.assign(auth, { isLoggedIn: true, isLicensed: true });
  render(<ServiceList services={[service(3, "สภ.17/1 คำขอต่ออายุใบอนุญาต")]}/>);
  expect(screen.getByRole("link", { name: /สภ\.17\/1/ })).toHaveAttribute(
    "href", "/service/e-service/sap-17-1/apply",
  );
});
