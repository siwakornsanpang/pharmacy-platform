# Auth UI Redesign & Password Request E-Service Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign `/login` to match Figma `729:443016`, build 4-step `/register` and 3-step `/forgot-password` frontend-mocked flows, and add the public E-Service `/service/e-service/request-password/apply` using shared E-Service components.

**Architecture:** Extract a shared `AuthCardShell` + `AuthToast` + `AuthOtpStep` layer under `apps/pharmacy-web/components/auth/` reused by `/login`, `/register`, and `/forgot-password`, while keeping `/login` wired to `/api/auth/pharmacy/login`. Register `request-password` in `E_SERVICE_MODULES`, allowlist only that slug in `middleware.ts`, and render it with `EServiceShell`, `DatePicker`, `FileUploadField`, `UploadSingle`, `EsCheckbox`, and `RequestDialog`.

**Tech Stack:** Next.js App Router, React 19, TypeScript, CSS Modules, Lucide React, Vitest + Testing Library.

## Global Constraints

- Login (`/login`) MUST keep using `/api/auth/pharmacy/login` + existing OTP step.
- Register (`/register`), Forgot Password (`/forgot-password`), and Password Request (`/service/e-service/request-password/apply`) MUST use frontend mocks (no new backend endpoints).
- `/service/e-service/request-password/apply` MUST be accessible without login; ALL other `/service/e-service/*` routes MUST remain session-protected in `middleware.ts`.
- `AppHeader` MUST hide navbar on `/login`, `/register`, and `/forgot-password`, and MUST stay unchanged for `request-password` (public `Navbar` when logged out, compact `MemberNavbar` when logged in).
- Password Request form placeholders MUST match Figma `729:495567` verbatim: `เลขที่ใบอนุญาต ฯ *` -> `กรุณาระบชื่อหน่วยงาน`, `อีเมล์ใหม่ *` -> `กรุณาระบุเบอร์โทรศัพท์สถานที่ปฏิบัติงาน`, `เบอร์โทรศัพท์ *` -> `กรุณาระบุเบอร์โทรศัพท์สถานที่ปฏิบัติงาน`.
- Submitting Password Request MUST show shared `RequestDialog` confirming submission with a button to return to `/login`.
- All new/updated pages MUST be responsive at `1440px`, `768px`, and `375px` with `document.documentElement.scrollWidth === innerWidth`.
- Do NOT reference temporary Figma asset URLs in code; download needed assets into `apps/pharmacy-web/public/images/public/auth/` or reuse existing local assets.

---

## File Structure

- **Create:**
  - `apps/pharmacy-web/components/auth/mockAuthData.ts` — Mock eligible pharmacist registry, university list, mock OTP (`111222`), email/phone validators, email masking helper.
  - `apps/pharmacy-web/components/auth/AuthToast.tsx` — Floating Light Toast (error & success variants matching Figma `724:63015` / `725:64175`).
  - `apps/pharmacy-web/components/auth/AuthOtpStep.tsx` — Shared 6-digit OTP input, countdown timer, resend action, and submit button.
  - `apps/pharmacy-web/components/auth/AuthCardShell.tsx` & `AuthCardShell.module.css` — Shared 2-column 1100×750 Figma card layout, responsive styles, form field & gradient button classes.
  - `apps/pharmacy-web/app/register/page.tsx` — 4-step registration page + Welcome screen.
  - `apps/pharmacy-web/app/forgot-password/page.tsx` — 3-step forgot-password page linking to `/service/e-service/request-password/apply`.
  - `apps/pharmacy-web/components/public/04_service/e-service/pages/request-password/RequestPasswordApplyPage.tsx` & `RequestPassword.module.css` — Public E-Service form using shared components.
  - `apps/pharmacy-web/tests/ui/auth-shared.test.tsx`
  - `apps/pharmacy-web/tests/ui/login-page.test.tsx`
  - `apps/pharmacy-web/tests/ui/register-page.test.tsx`
  - `apps/pharmacy-web/tests/ui/forgot-password-page.test.tsx`
  - `apps/pharmacy-web/tests/ui/request-password-service.test.tsx`
- **Modify:**
  - `apps/pharmacy-web/components/ui/AppHeader.tsx`
  - `apps/pharmacy-web/app/login/page.tsx`
  - `apps/pharmacy-web/middleware.ts`
  - `apps/pharmacy-web/components/public/04_service/e-service/eServiceConfig.ts`
  - `apps/pharmacy-web/app/(public)/04_service/e-service/[slug]/page.tsx`
  - `apps/pharmacy-web/app/(public)/04_service/e-service/[slug]/[step]/page.tsx`

---

### Task 1: Shared Auth Components (`components/auth/*`) & `AppHeader`

**Files:**
- Create: `apps/pharmacy-web/components/auth/mockAuthData.ts`
- Create: `apps/pharmacy-web/components/auth/AuthToast.tsx`
- Create: `apps/pharmacy-web/components/auth/AuthOtpStep.tsx`
- Create: `apps/pharmacy-web/components/auth/AuthCardShell.tsx`
- Create: `apps/pharmacy-web/components/auth/AuthCardShell.module.css`
- Modify: `apps/pharmacy-web/components/ui/AppHeader.tsx:13-16`
- Test: `apps/pharmacy-web/tests/ui/auth-shared.test.tsx`

**Interfaces:**
- Produces:
  - `MOCK_OTP: "111222"`, `MOCK_UNIVERSITIES: readonly string[]`, `findEligibleMember(idNumber: string, university: string): EligibleMember | null`, `maskEmail(email: string): string`, `isValidEmail(email: string): boolean`, `isValidPhone(phone: string): boolean`
  - `AuthToast({ type, message, onClose }: { type: "error" | "success"; message: string; onClose: () => void })`
  - `AuthOtpStep({ title, subtitle, otp, onChangeOtp, hasError, submitLabel, submitting, onSubmit, onResend, mockHint }: AuthOtpStepProps)`
  - `AuthCardShell({ backHref, onBack, hideLogo, toast, onCloseToast, children }: AuthCardShellProps)`

- [ ] **Step 1: Write the failing test**

Create `apps/pharmacy-web/tests/ui/auth-shared.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  findEligibleMember,
  isValidEmail,
  isValidPhone,
  maskEmail,
  MOCK_UNIVERSITIES,
} from "@/components/auth/mockAuthData";
import AuthOtpStep from "@/components/auth/AuthOtpStep";

afterEach(cleanup);

describe("mockAuthData helpers", () => {
  it("matches an eligible member by ID and university and rejects unknown entries", () => {
    const member = findEligibleMember("1502131549878", MOCK_UNIVERSITIES[0]);
    expect(member?.displayName).toBe("ภก. สมชาย รักชาติ");
    expect(findEligibleMember("9999999999999", MOCK_UNIVERSITIES[0])).toBeNull();
  });

  it("validates email, phone, and masks email", () => {
    expect(isValidEmail("somchai@gmail.com")).toBe(true);
    expect(isValidEmail("bad-email")).toBe(false);
    expect(isValidPhone("0812345678")).toBe(true);
    expect(isValidPhone("123")).toBe(false);
    expect(maskEmail("somchai@gmail.com")).toBe("som***@gmail.com");
  });
});

describe("AuthOtpStep", () => {
  it("renders 6 OTP inputs and submits entered digits", () => {
    const onSubmit = vi.fn();
    const onChangeOtp = vi.fn();
    render(
      <AuthOtpStep
        title="ตรวจสอบอีเมลของท่าน"
        subtitle="ระบบได้ส่งรหัส 6 หลัก"
        otp={["1", "1", "1", "2", "2", "2"]}
        onChangeOtp={onChangeOtp}
        submitLabel="สมัครสมาชิก"
        onSubmit={onSubmit}
        onResend={vi.fn()}
      />
    );
    expect(screen.getAllByRole("textbox")).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "สมัครสมาชิก" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test --workspace apps/pharmacy-web -- tests/ui/auth-shared.test.tsx`
Expected: FAIL because `components/auth/mockAuthData` and `AuthOtpStep` do not exist yet.

- [ ] **Step 3: Download Figma auth visual assets into `public/images/public/auth/`**

Reuse existing `/images/public/login/Column.png` if identical, or download the Figma pharmacist photo (`pharmacist-checking-medicines-drugstore`) and council emblem (`image 55` / `image 56`) + welcome avatar (`Rectangle`) into `apps/pharmacy-web/public/images/public/auth/`. Verify all saved files are non-empty.

- [ ] **Step 4: Implement `mockAuthData.ts`, `AuthToast.tsx`, `AuthOtpStep.tsx`, `AuthCardShell.tsx`, `AuthCardShell.module.css`, and update `AppHeader.tsx`**

Implement:
- `mockAuthData.ts`:
  - `EligibleMember` type (`idNumber`, `university`, `displayName`, `emailHint`).
  - `MOCK_UNIVERSITIES`: Thai pharmacy faculties starting with `"คณะเภสัชศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย"`.
  - `MOCK_ELIGIBLE_MEMBERS`: includes `{ idNumber: "1502131549878", university: "คณะเภสัชศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย", displayName: "ภก. สมชาย รักชาติ" }`.
  - `MOCK_OTP = "111222"`.
  - `findEligibleMember`, `isValidEmail`, `isValidPhone`, `maskEmail`.
- `AuthToast.tsx`: renders `role="alert"` floating toast at top-center (`#fff5f3` + `#f4b0a1` for error; `#f6fff9` + `#48c1b5` for success) with close button (`aria-label="ปิดการแจ้งเตือน"`).
- `AuthOtpStep.tsx`: renders 6 numeric inputs (`inputMode="numeric"`, `maxLength={1}`, auto-advance, backspace back-focus, paste 6 digits), 59-second countdown `ส่งอีกครั้งได้ใน 0:XX`, `ส่ง OTP อีกครั้ง` button (resets timer and calls `onResend`), and gradient submit button.
- `AuthCardShell.tsx` + `AuthCardShell.module.css`:
  - Desktop `1100×750px` card (`502px` left image + `598px` right white panel `padding: 32px 48px`, `border-radius: 32px`, `box-shadow: 0 8px 32px rgba(104, 104, 5, 0.16)`).
  - Shared form classes: `.fieldGroup`, `.label`, `.required`, `.input`, `.inputError`, `.errorText`, `.passwordWrap`, `.eyeBtn`, `.select`, `.primaryBtn` (`linear-gradient(90deg, #c2be74 0%, #686805 100%)`, `height: 56px`), `.footerLinks`, `.backBtn`, `.mockHint`.
  - Responsive rules for `≤900px` and `≤640px` ensuring zero horizontal overflow at `768px` and `375px`.
- `apps/pharmacy-web/components/ui/AppHeader.tsx`: change `if (pathname === "/login")` to `if (pathname === "/login" || pathname === "/register" || pathname === "/forgot-password")`.

- [ ] **Step 5: Run test to verify it passes**

Run: `npm run test --workspace apps/pharmacy-web -- tests/ui/auth-shared.test.tsx`
Expected: PASS (3 tests passing).

---

### Task 2: Login Page Redesign (`/login`)

**Files:**
- Modify: `apps/pharmacy-web/app/login/page.tsx`
- Test: `apps/pharmacy-web/tests/ui/login-page.test.tsx`

**Interfaces:**
- Consumes: `AuthCardShell`, `AuthOtpStep`, `useAuth`, `safeReturnTo`, `POST /api/auth/pharmacy/login`.

- [ ] **Step 1: Write the failing test**

Create `apps/pharmacy-web/tests/ui/login-page.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import LoginPage from "@/app/login/page";

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ refresh: vi.fn().mockResolvedValue(true) }),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("LoginPage", () => {
  it("renders Figma login fields, password toggle, and register/forgot links", () => {
    render(<LoginPage />);
    expect(screen.getByText("เข้าสู่ระบบบริการผู้ประกอบวิชาชีพเภสัชกรรม")).toBeTruthy();
    expect(screen.getByPlaceholderText("เลขที่ใบอนุญาตหรืออีเมลที่ลงทะเบียนไว้")).toBeTruthy();
    expect(screen.getByRole("link", { name: "ยังไม่เป็นสมาชิก?" }).getAttribute("href")).toBe("/register");
    expect(screen.getByRole("link", { name: "ลืมรหัสผ่าน" }).getAttribute("href")).toBe("/forgot-password");

    const pwInput = screen.getByLabelText(/รหัสผ่าน/);
    expect(pwInput.getAttribute("type")).toBe("password");
    fireEvent.click(screen.getByRole("button", { name: "แสดงรหัสผ่าน" }));
    expect(pwInput.getAttribute("type")).toBe("text");
  });

  it("submits credentials to /api/auth/pharmacy/login and advances to OTP step", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ requiresOtp: true, challengeId: "chal-1" }), { status: 200 })
    );
    render(<LoginPage />);
    fireEvent.change(screen.getByPlaceholderText("เลขที่ใบอนุญาตหรืออีเมลที่ลงทะเบียนไว้"), {
      target: { value: "ph123" },
    });
    fireEvent.change(screen.getByLabelText(/รหัสผ่าน/), { target: { value: "12345" } });
    fireEvent.click(screen.getByRole("button", { name: "เข้าสู่ระบบ" }));

    await waitFor(() => {
      expect(screen.getByText("ยืนยันรหัส OTP")).toBeTruthy();
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test --workspace apps/pharmacy-web -- tests/ui/login-page.test.tsx`
Expected: FAIL (old heading/placeholder/links).

- [ ] **Step 3: Refactor `apps/pharmacy-web/app/login/page.tsx`**

Update `LoginPage` to render inside `AuthCardShell`:
- Title: `เข้าสู่ระบบบริการผู้ประกอบวิชาชีพเภสัชกรรม`.
- Label `เลขที่ใบอนุญาต / อีเมล *` with placeholder `เลขที่ใบอนุญาตหรืออีเมลที่ลงทะเบียนไว้`.
- Label `รหัสผ่าน *` with working show/hide toggle (`aria-label="แสดงรหัสผ่าน"` / `"ซ่อนรหัสผ่าน"`).
- Compact mock credentials badge (`ph123` / `12345`, OTP `111222`).
- Submit calls `POST /api/auth/pharmacy/login` identically to before; errors display via `AuthToast` + inline message.
- Bottom links: `ยังไม่เป็นสมาชิก?` (`/register`) on left, `ลืมรหัสผ่าน` (`/forgot-password`) on right.
- Step `"otp"` uses `AuthOtpStep` inside `AuthCardShell` with `onBack` returning to `"login"` and keeping the exact `/api/auth/pharmacy/login` OTP verification + `auth.refresh()` + `safeReturnTo` redirect.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test --workspace apps/pharmacy-web -- tests/ui/login-page.test.tsx`
Expected: PASS.

---

### Task 3: 4-Step Register Flow (`/register`)

**Files:**
- Create: `apps/pharmacy-web/app/register/page.tsx`
- Test: `apps/pharmacy-web/tests/ui/register-page.test.tsx`

**Interfaces:**
- Consumes: `AuthCardShell`, `AuthOtpStep`, `findEligibleMember`, `MOCK_UNIVERSITIES`, `MOCK_OTP`, `isValidEmail`, `isValidPhone`, `maskEmail`.

- [ ] **Step 1: Write the failing test**

Create `apps/pharmacy-web/tests/ui/register-page.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import RegisterPage from "@/app/register/page";
import { MOCK_UNIVERSITIES } from "@/components/auth/mockAuthData";

afterEach(cleanup);

describe("RegisterPage", () => {
  it("blocks registration when ID/university is not in mock registry", () => {
    render(<RegisterPage />);
    fireEvent.change(screen.getByPlaceholderText("เลขที่บัตรประชาขน"), { target: { value: "0000000000000" } });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: MOCK_UNIVERSITIES[0] } });
    fireEvent.click(screen.getByRole("button", { name: "สมัครสมาชิก" }));
    expect(screen.getByRole("alert")).toHaveTextContent("ไม่สามารถสมัครสมาชิกได้");
    expect(screen.queryByText("ยืนยันช่องทางติดต่อ")).toBeNull();
  });

  it("completes all 4 steps and reaches the Welcome screen", () => {
    render(<RegisterPage />);
    // Step 1
    fireEvent.change(screen.getByPlaceholderText("เลขที่บัตรประชาขน"), { target: { value: "1502131549878" } });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: MOCK_UNIVERSITIES[0] } });
    fireEvent.click(screen.getByRole("button", { name: "สมัครสมาชิก" }));

    // Step 2: invalid email/phone first
    expect(screen.getByText("ยืนยันช่องทางติดต่อ")).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText("กรอกอีเมล"), { target: { value: "bad" } });
    fireEvent.click(screen.getByRole("button", { name: "ขอรหัส OTP" }));
    expect(screen.getByText("รูปแบบอีเมลไม่ถูกต้อง")).toBeTruthy();
    expect(screen.getByText("กรุณากรอกเบอร์โทร")).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText("กรอกอีเมล"), { target: { value: "somchai@gmail.com" } });
    fireEvent.change(screen.getByPlaceholderText("กรอกเบอร์โทร"), { target: { value: "0812345678" } });
    fireEvent.click(screen.getByRole("button", { name: "ขอรหัส OTP" }));

    // Step 3: wrong OTP then right OTP
    expect(screen.getByText("ตรวจสอบอีเมลของท่าน")).toBeTruthy();
    const boxes = screen.getAllByRole("textbox");
    "000000".split("").forEach((d, i) => fireEvent.change(boxes[i], { target: { value: d } }));
    fireEvent.click(screen.getByRole("button", { name: "สมัครสมาชิก" }));
    expect(screen.getByRole("alert")).toHaveTextContent("OTP ไม่ถูกต้อง");

    "111222".split("").forEach((d, i) => fireEvent.change(boxes[i], { target: { value: d } }));
    fireEvent.click(screen.getByRole("button", { name: "สมัครสมาชิก" }));

    // Step 4: mismatch password then match
    expect(screen.getByRole("heading", { name: "ตั้งรหัสผ่าน" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("รหัสผ่าน"), { target: { value: "Secret123!" } });
    fireEvent.change(screen.getByLabelText("ยืนยันรหัสผ่าน"), { target: { value: "Other123!" } });
    fireEvent.click(screen.getByRole("button", { name: "ตั้งรหัสผ่าน" }));
    expect(screen.getByRole("alert")).toHaveTextContent("รหัสผ่านไม่ตรงกัน กรุณาตรวจสอบอีกครั้ง");

    fireEvent.change(screen.getByLabelText("ยืนยันรหัสผ่าน"), { target: { value: "Secret123!" } });
    fireEvent.click(screen.getByRole("button", { name: "ตั้งรหัสผ่าน" }));

    // Welcome
    expect(screen.getByText("ยินดีต้อนรับ!")).toBeTruthy();
    expect(screen.getByText("ภก. สมชาย รักชาติ")).toBeTruthy();
    expect(screen.getByRole("link", { name: "ยื่นขอขึ้นทะเบียนและขอรับใบอนุญาติ" }).getAttribute("href"))
      .toBe("/login?returnTo=/service/e-service/sap-12/apply");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test --workspace apps/pharmacy-web -- tests/ui/register-page.test.tsx`
Expected: FAIL because `app/register/page.tsx` does not exist yet.

- [ ] **Step 3: Implement `apps/pharmacy-web/app/register/page.tsx`**

Implement the 4-step client component (`step: 1 | 2 | 3 | 4 | "welcome"`) matching Figma `719:61409`, `724:62387`, `724:62854`, `724:63321`, and `729:283640` with all labels, validation messages, toasts, show/hide password toggles, and subtle mock hint for Step 1 (`1502131549878` + `คณะเภสัชศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย`) and Step 3 (`Mock OTP: 111222`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test --workspace apps/pharmacy-web -- tests/ui/register-page.test.tsx`
Expected: PASS.

---

### Task 4: 3-Step Forgot Password Flow (`/forgot-password`)

**Files:**
- Create: `apps/pharmacy-web/app/forgot-password/page.tsx`
- Test: `apps/pharmacy-web/tests/ui/forgot-password-page.test.tsx`

**Interfaces:**
- Consumes: `AuthCardShell`, `AuthOtpStep`, `MOCK_OTP`, `maskEmail`.

- [ ] **Step 1: Write the failing test**

Create `apps/pharmacy-web/tests/ui/forgot-password-page.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ForgotPasswordPage from "@/app/forgot-password/page";

afterEach(cleanup);

describe("ForgotPasswordPage", () => {
  it("links to the public request-password service when user cannot access old email", () => {
    render(<ForgotPasswordPage />);
    expect(screen.getByText("ลืมรหัสผ่าน")).toBeTruthy();
    const link = screen.getByRole("link", { name: /เข้าอีเมลเดิมไม่ได้ ขอรับรหัสผ่านใหม่/ });
    expect(link.getAttribute("href")).toBe("/service/e-service/request-password/apply");
  });

  it("completes the 3-step forgot password flow", () => {
    render(<ForgotPasswordPage />);
    fireEvent.change(screen.getByPlaceholderText("อีเมลหรือเลขที่ใบอนุญาต *"), {
      target: { value: "somchai@gmail.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ขอรหัส OTP" }));

    expect(screen.getByText("ตรวจสอบอีเมลของท่าน")).toBeTruthy();
    const boxes = screen.getAllByRole("textbox");
    "111222".split("").forEach((d, i) => fireEvent.change(boxes[i], { target: { value: d } }));
    fireEvent.click(screen.getByRole("button", { name: "ยืนยัน" }));

    expect(screen.getByRole("heading", { name: "ตั้งรหัสผ่านใหม่" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("รหัสผ่าน"), { target: { value: "NewPass123!" } });
    fireEvent.change(screen.getByLabelText("ยืนยันรหัสผ่าน"), { target: { value: "NewPass123!" } });
    fireEvent.click(screen.getByRole("button", { name: "ตั้งรหัสผ่าน" }));

    expect(screen.getByRole("alert")).toHaveTextContent("ตั้งรหัสผ่านใหม่สำเร็จ");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test --workspace apps/pharmacy-web -- tests/ui/forgot-password-page.test.tsx`
Expected: FAIL because `app/forgot-password/page.tsx` does not exist yet.

- [ ] **Step 3: Implement `apps/pharmacy-web/app/forgot-password/page.tsx`**

Implement the 3-step client component matching Figma `729:482135`, `729:449525`, and `729:436500` inside `AuthCardShell`, with `AuthOtpStep` for Step 2, password mismatch toast for Step 3, and success toast + link/button back to `/login` when password reset completes.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test --workspace apps/pharmacy-web -- tests/ui/forgot-password-page.test.tsx`
Expected: PASS.

---

### Task 5: Public E-Service "ขอรับรหัสผ่านใหม่" (`request-password`) & Middleware

**Files:**
- Modify: `apps/pharmacy-web/middleware.ts:11-27`
- Modify: `apps/pharmacy-web/components/public/04_service/e-service/eServiceConfig.ts`
- Modify: `apps/pharmacy-web/app/(public)/04_service/e-service/[slug]/page.tsx:36-42`
- Modify: `apps/pharmacy-web/app/(public)/04_service/e-service/[slug]/[step]/page.tsx:63-77`
- Create: `apps/pharmacy-web/components/public/04_service/e-service/pages/request-password/RequestPasswordApplyPage.tsx`
- Create: `apps/pharmacy-web/components/public/04_service/e-service/pages/request-password/RequestPassword.module.css`
- Test: `apps/pharmacy-web/tests/ui/request-password-service.test.tsx`

**Interfaces:**
- Consumes: `EServiceShell`, `DatePicker`, `FileUploadField`, `UploadSingle`, `EsCheckbox`, `RequestDialog`, `EServiceModule`.

- [ ] **Step 1: Write the failing test**

Create `apps/pharmacy-web/tests/ui/request-password-service.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { middleware } from "@/middleware";
import Page from "@/app/(public)/04_service/e-service/[slug]/[step]/page";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

afterEach(cleanup);

describe("request-password middleware access", () => {
  it("allows unauthenticated access to /service/e-service/request-password/apply", () => {
    const res = middleware(new NextRequest("http://localhost:3000/service/e-service/request-password/apply"));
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
  it("validates required fields and shows RequestDialog on valid submit", async () => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();

    render(
      await Page({
        params: Promise.resolve({ slug: "request-password", step: "apply" }),
        searchParams: Promise.resolve({}),
      })
    );

    expect(screen.getByRole("heading", { name: "ขอรับรหัสผ่านใหม่" })).toBeTruthy();
    expect(screen.getByPlaceholderText("กรุณาระบชื่อหน่วยงาน")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "ยืนยัน" }));
    expect(screen.getByRole("status")).toHaveTextContent("กรุณากรอก");

    fireEvent.change(screen.getByPlaceholderText("กรุณาระบชื่อหน่วยงาน"), { target: { value: "ภ.12345" } });
    const contactPlaceholders = screen.getAllByPlaceholderText("กรุณาระบุเบอร์โทรศัพท์สถานที่ปฏิบัติงาน");
    fireEvent.change(contactPlaceholders[0], { target: { value: "new@gmail.com" } });
    fireEvent.change(contactPlaceholders[1], { target: { value: "0812345678" } });
    const file = new File(["id"], "id-card.pdf", { type: "application/pdf" });
    fireEvent.change(screen.getByLabelText("สำเนาบัตรประจำตัวประชาชน / พาสปอร์ต"), { target: { files: [file] } });
    fireEvent.click(screen.getByLabelText("รับทราบนโยบายการรักษาข้อมูลส่วนบุคคล"));

    fireEvent.click(screen.getByRole("button", { name: "ยืนยัน" }));
    expect(screen.getByText("ส่งคำขอรับรหัสผ่านใหม่เรียบร้อยแล้ว")).toBeTruthy();
    expect(screen.getByRole("link", { name: "กลับหน้าเข้าสู่ระบบ" }).getAttribute("href")).toBe("/login");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test --workspace apps/pharmacy-web -- tests/ui/request-password-service.test.tsx`
Expected: FAIL (middleware redirects `request-password` and module does not exist).

- [ ] **Step 3: Update `middleware.ts`, `eServiceConfig.ts`, `[slug]/page.tsx`, `[slug]/[step]/page.tsx`, and create `RequestPasswordApplyPage.tsx` + `RequestPassword.module.css`**

- In `middleware.ts`: add a guard before the E-Service session check:
  ```ts
  const isPublicEService = /^\/(?:service|04_service)\/e-service\/request-password(?:\/|$)/.test(pathname);
  if (/^\/(?:service|04_service)\/e-service(?:\/|$)/.test(pathname) && !isPublicEService) {
  ```
- In `eServiceConfig.ts`: add module `{ slug: "request-password", compactMobile: true, formCode: "ขอรับรหัสผ่านใหม่", title: "ขอรับรหัสผ่านใหม่", shortTitle: "ขอรับรหัสผ่านใหม่", description: "ยื่นคำขอรับรหัสผ่านใหม่กรณีเข้าอีเมลเดิมไม่ได้", serviceApiNames: ["ขอรับรหัสผ่านใหม่"], feeLabel: "", requestNo: "", steps: [{ id: "apply", kind: "standalone", code: "01", label: "ขอรับรหัสผ่านใหม่", hrefSuffix: "/service/e-service/request-password/apply" }] }`.
- In `[slug]/page.tsx`: redirect `"request-password"` to `/service/e-service/request-password/apply`.
- In `[slug]/[step]/page.tsx`: when `step === "apply" && slug === "request-password"`, return `<RequestPasswordApplyPage module={module} />`.
- In `RequestPasswordApplyPage.tsx` + `RequestPassword.module.css`:
  - Wrap with `EServiceShell` (`showStepper={false}`, breadcrumbs `หน้าแรก › งานบริการ › ขอรับรหัสผ่านใหม่`, `footerMeta={{ title: "ขอรับรหัสผ่านใหม่" }}`, `footerActions={[{ label: "ยืนยัน", variant: "primary", onClick: handleSubmit }]}`).
  - Card 1 `ข้อมูลสมาชิก`: 3-column grid (`grid-template-columns: repeat(3, minmax(0, 1fr))`, collapsing to `1fr` at `≤900px`) with all 10 fields matching Figma `729:495567` verbatim (including `DatePicker` for `วัน/เดือน/ปีเกิด (พศ.)`, exact placeholders `กรุณาระบชื่อหน่วยงาน` and `กรุณาระบุเบอร์โทรศัพท์สถานที่ปฏิบัติงาน`, and 2-column span for `สำเร็จการศึกษาจากสถานบันศึกษา*`).
  - Card 2 `แนบหลักฐาน`: `UploadSingle` + `FileUploadField` (`label="สำเนาบัตรประจำตัวประชาชน / พาสปอร์ต"`, `required`, `accept=".pdf"`, `acceptLabel=".pdf"`).
  - PDPA row: `EsCheckbox` (`aria-label="รับทราบนโยบายการรักษาข้อมูลส่วนบุคคล"`) + exact Figma text + `<a href="https://bit.ly/3y3HwVL" target="_blank" rel="noopener noreferrer">ได้ที่นี่</a>`.
  - Validation + `RequestDialog` on valid submit with `กลับหน้าเข้าสู่ระบบ` link to `/login`.

- [ ] **Step 4: Run tests and typecheck**

Run:
- `npm run test --workspace apps/pharmacy-web -- tests/ui/request-password-service.test.tsx`
- `npm run test --workspace apps/pharmacy-web`
- `npm run typecheck --workspace apps/pharmacy-web`
Expected: ALL PASS with zero TypeScript errors.

---

### Task 6: Final Visual & Responsive Verification

- [ ] **Step 1: Verify full test suite and typecheck**
  - Run `npm run typecheck --workspace apps/pharmacy-web`
  - Run `npm run test --workspace apps/pharmacy-web -- tests/ui`
- [ ] **Step 2: Verify responsive layout at 1440px, 768px, 375px**
  - Start dev server and inspect `/login`, `/register` (all 4 steps + welcome), `/forgot-password` (all 3 steps), and `/service/e-service/request-password/apply` (desktop + tablet + mobile) confirming `document.documentElement.scrollWidth === innerWidth` and verifying `RequestDialog` opens cleanly on mobile.
