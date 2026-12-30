import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { middleware } from "@/middleware";
import Page from "@/app/(public)/04_service/e-service/[slug]/[step]/page";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});

describe("request-password middleware access", () => {
  it("allows unauthenticated access to /service/e-service/request-password/apply", () => {
    const res = middleware(new NextRequest("http://localhost:3000/service/e-service/request-password/apply"));
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it("allows unauthenticated access to /04_service/e-service/request-password/apply", () => {
    const res = middleware(new NextRequest("http://localhost:3000/04_service/e-service/request-password/apply"));
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it("still redirects unauthenticated access to protected e-services", () => {
    const res = middleware(new NextRequest("http://localhost:3000/service/e-service/sap-22/apply"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/login");
  });
});

describe("RequestPasswordApplyPage", () => {
  it("validates required fields, PDF attachment, and PDPA consent, then shows RequestDialog on valid submit", async () => {
    Object.defineProperties(HTMLDialogElement.prototype, {
      showModal: {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = true;
        },
      },
      close: {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = false;
        },
      },
    });

    render(
      await Page({
        params: Promise.resolve({ slug: "request-password", step: "apply" }),
        searchParams: Promise.resolve({}),
      })
    );

    expect(screen.getByRole("heading", { name: "ขอรับรหัสผ่านใหม่" })).toBeTruthy();

    const submitButton = screen.getByRole("button", { name: "ยืนยัน" });
    fireEvent.click(submitButton);
    expect(screen.getByRole("status")).toHaveTextContent("กรุณากรอก");

    fireEvent.change(screen.getByPlaceholderText("กรุณาระบุเลขที่ใบอนุญาต"), { target: { value: "ภ.12345" } });
    const email = screen.getByPlaceholderText("กรุณาระบุอีเมลใหม่");
    fireEvent.change(email, { target: { value: "bad-email" } });
    fireEvent.change(screen.getByPlaceholderText("กรุณาระบุเบอร์โทรศัพท์"), { target: { value: "0812345678" } });
    fireEvent.change(screen.getByPlaceholderText("คณะเภสัชศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย"), {
      target: { value: "คณะเภสัชศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย" },
    });

    const citizenId = screen.getByLabelText("เลขประจำตัวประชาชน");
    for (const invalid of ["abc", "150213154987"]) {
      fireEvent.change(citizenId, { target: { value: invalid } });
      fireEvent.click(submitButton);
      expect(screen.getByRole("status")).toHaveTextContent("13 หลัก");
    }
    fireEvent.change(citizenId, { target: { value: "1-5021-31549-87-8" } });

    fireEvent.click(submitButton);
    expect(screen.getByRole("status")).toHaveTextContent("อีเมล");

    fireEvent.change(email, { target: { value: "new@gmail.com" } });
    fireEvent.click(submitButton);
    expect(screen.getByRole("status")).toHaveTextContent("แนบ");

    const file = new File(["id"], "id-card.pdf", { type: "application/pdf" });
    fireEvent.change(screen.getByLabelText("สำเนาบัตรประจำตัวประชาชน / พาสปอร์ต"), { target: { files: [file] } });
    fireEvent.click(submitButton);
    expect(screen.getByRole("status")).toHaveTextContent("นโยบาย");

    fireEvent.click(screen.getByLabelText("รับทราบนโยบายการรักษาข้อมูลส่วนบุคคล"));
    fireEvent.click(submitButton);

    expect(screen.getByText("ส่งคำขอรับรหัสผ่านใหม่เรียบร้อยแล้ว")).toBeTruthy();
    expect(screen.getByRole("link", { name: "กลับหน้าเข้าสู่ระบบ" }).getAttribute("href")).toBe("/login");
  });
});
