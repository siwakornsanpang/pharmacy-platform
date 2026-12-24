# Auth UI Redesign & Password Request E-Service Design

**Date:** 2026-12-12
**App:** `apps/pharmacy-web`
**Figma File:** `3ennEPRS1WhZX7MlG7krTF`

## 1. Scope & Goals

Update the authentication flows and add a public E-Service for requesting a new password when the member can no longer access their registered email:

1. **Login (`/login`)** — Align UI with Figma `729:443016` while keeping the existing `/api/auth/pharmacy/login` + OTP authentication flow.
2. **Register (`/register`)** — New 4-step frontend-mocked registration flow matching Figma `719:61409` (Step 1), `724:62387` (Step 2), `724:62854` (Step 3), and `724:63321` (Step 4 + Welcome screen `729:283640`).
3. **Forgot Password (`/forgot-password`)** — New 3-step frontend-mocked password reset flow matching Figma `729:415282` (`729:482135` -> `729:449525` -> `729:436500`), linking to the new public E-Service when the user cannot access their previous email.
4. **Password Request E-Service (`/service/e-service/request-password/apply`)** — New public E-Service module matching Figma `729:495567` 100%, accessible without login, built exclusively with shared E-Service components (`EServiceShell`, `FileUploadField`, `UploadSingle`, `EsCheckbox`, `DatePicker`, `RequestDialog`).

All screens must be responsive across desktop (`1440px`), tablet (`768px`), and mobile (`375px`) with zero horizontal overflow.

---

## 2. Architecture

### 2.1 Shared Auth Layer (`apps/pharmacy-web/components/auth/`)

- **`AuthCardShell.tsx` + `AuthCardShell.module.css`**
  - Renders the full-viewport Figma background (`#fcfcfc` with downloaded Figma background artwork) and the centered `1100×750px` two-column card (`border-radius: 32px`, `drop-shadow(0px 4px 25px #d9d9d9)`).
  - Left column (`502px`): pharmacist image (`pharmacist-checking-medicines-drugstore`) downloaded from Figma into `public/images/public/auth/`.
  - Right column (`598px`, `padding: 32px 48px`, `gap: 24px`): optional top back button (`← กลับ`), masked Pharmacy Council logo (`82×120px`), main form content slot, and bottom primary CTA (`linear-gradient(to right, #c2be74, #686805)`, `height: 56px`, `border-radius: 8px`, `20px Medium`).
  - Responsive: at `≤900px` hides left image and centers the right column (`max-width: 560px`, full rounded corners); at `≤640px` tightens padding to `24px 20px` and scales typography/OTP boxes to fit `375px`.
- **`AuthToast.tsx`**
  - Floating top-center Light Toast matching Figma `724:63015` / `724:63419` (Error: `#fff5f3`, border `#f4b0a1`, title `#27303a`) and `725:64175` (Success: `#f6fff9`, border `#48c1b5`, title `#27303a`) with close button.
- **`AuthOtpStep.tsx`**
  - Reusable 6-digit OTP verification view (`50×60px` inputs, `#afb1b6` default border, `#ed1313` error border), auto-focus/backspace/paste support, 60-second resend countdown (`ส่งอีกครั้งได้ใน 0:59`), and `ส่ง OTP อีกครั้ง` action. Used by both `/register` (Step 3) and `/forgot-password` (Step 2).
- **`mockAuthData.ts`**
  - Frontend mock data and validation helpers:
    - Eligible pharmacist registry for Register Step 1 (e.g. `1502131549878` + `คณะเภสัชศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย`, `displayName: "ภก. สมชาย รักชาติ"`).
    - Mock OTP code (`111222`), email masking helper (`som***@gmail.com`), and university dropdown options.
    - Helper to validate Thai email and 10-digit phone number.

### 2.2 Header & Middleware Updates

- **`apps/pharmacy-web/components/ui/AppHeader.tsx`**
  - Hide global navbar on `/login`, `/register`, and `/forgot-password`.
  - Keep existing behavior for `/service/e-service/request-password/apply`: render public `<Navbar />` when logged out, and `<MemberNavbar compact mobileService="request-password" />` when logged in.
- **`apps/pharmacy-web/middleware.ts`**
  - Keep `/service/e-service/*` protected by session validation, with an explicit allowlist ONLY for `/service/e-service/request-password` (and `/04_service/e-service/request-password`) and its subpaths so guests can open the password request form without logging in.
  - Keep all other E-Service slugs strictly protected.

---

## 3. Screen Specifications

### 3.1 Login (`/login` — Figma `729:443016`)

- Uses `AuthCardShell` (no back button).
- Title: `เข้าสู่ระบบบริการผู้ประกอบวิชาชีพเภสัชกรรม` (`24px SemiBold`).
- Fields:
  - `เลขที่ใบอนุญาต / อีเมล *` — placeholder `เลขที่ใบอนุญาตหรืออีเมลที่ลงทะเบียนไว้`.
  - `รหัสผ่าน *` — password input with show/hide toggle button.
- Keeps existing mock credential hint (`ph123` / `12345`, OTP `111222`) styled subtly to match the new card.
- Primary button: `เข้าสู่ระบบ` -> calls `POST /api/auth/pharmacy/login`. On `requiresOtp`, transitions to the existing OTP verification step styled inside `AuthCardShell` + `AuthOtpStep`, then refreshes auth and redirects to `safeReturnTo(returnTo)`.
- Bottom links (2-column row):
  - Left: `ยังไม่เป็นสมาชิก?` -> `/register`
  - Right: `ลืมรหัสผ่าน` -> `/forgot-password`

### 3.2 Register (`/register` — 4-Step Frontend Mock)

- **Step 1 — Verify Eligibility (`719:61409`)**
  - Title: `คำขอสมัครเป็นสมาชิกสภาเภสัชกรรม`
  - Fields:
    - `เลขที่บัตรประชาชน / พาสปอร์ต *` (placeholder: `เลขที่บัตรประชาขน`)
    - `สำเร็จการศึกษาจากสถาบันการศึกษา *` (Dropdown, placeholder: `โปรดเลือก`)
  - Compact mock hint showing a valid ID + university so testers can verify both pass and fail paths.
  - Primary button: `สมัครสมาชิก`
    - Match found in mock registry -> advance to Step 2.
    - No match -> stay on Step 1 and show Error Toast: `ไม่พบข้อมูลรายชื่อในระบบ ไม่สามารถสมัครสมาชิกได้`.
  - Footer link: `เป็นสมาชิกอยู่แล้ว?` -> `/login`.
- **Step 2 — Contact Info (`724:62387`)**
  - Top back button: `← กลับ` (returns to Step 1).
  - Title: `ยืนยันช่องทางติดต่อ`
  - Subtitle: `ระบบจะส่งรหัส OTP ไปที่อีเมลของท่านเพื่อยืนยันตัวตน อีเมลนี้จะใช้รับแจ้งผลการขึ้นทะเบียนและกู้คืนรหัสผ่านในอนาคต`
  - Fields:
    - `อีเมล*` (placeholder: `กรอกอีเมล`, inline error: `รูปแบบอีเมลไม่ถูกต้อง` + red border `#ed1313`)
    - `เบอร์โทร*` (placeholder: `กรอกเบอร์โทร`, inline error: `กรุณากรอกเบอร์โทร` + red border `#ed1313`)
  - Primary button: `ขอรหัส OTP` -> validates email & phone -> advances to Step 3.
- **Step 3 — Verify OTP (`724:62854`)**
  - Uses `AuthOtpStep` with `← กลับ` (returns to Step 2).
  - Title: `ตรวจสอบอีเมลของท่าน`
  - Subtitle: `ระบบได้ส่งรหัส 6 หลักไปที่ <maskedEmail> แล้ว` + newline + `รหัสมีอายุ 10 นาที (Ref: AB12)`.
  - Primary button: `สมัครสมาชิก`
    - Wrong OTP (not `111222`) -> red borders on all 6 boxes + Error Toast `OTP ไม่ถูกต้อง`.
    - Correct OTP -> advances to Step 4.
- **Step 4 — Set Password & Welcome (`724:63321` & `729:283640`)**
  - Form view (`724:63535`): `← กลับ` (returns to Step 3), title `ตั้งรหัสผ่าน`, subtitle `ใช้รหัสผ่านนี้คู่กับเลขที่ใบอนุญาตหรืออีเมล เพื่อเข้าสู่ระบบ E-service หลังได้รับใบอนุญาต`, fields `รหัสผ่าน` and `ยืนยันรหัสผ่าน` (with show/hide toggles), primary button `ตั้งรหัสผ่าน`.
    - Empty or mismatched passwords -> Error Toast `รหัสผ่านไม่ตรงกัน กรุณาตรวจสอบอีกครั้ง`.
  - Welcome view (`729:283640`): Success Toast `สมัครสมาชิกสำเร็จ`, heading `ยินดีต้อนรับ!` (`32px Bold #686805`), circular avatar (`120×120px`, border `#a2a241`), member name (`ภก. สมชาย รักชาติ`), instructions text, primary button `ยื่นขอขึ้นทะเบียนและขอรับใบอนุญาติ` linking to `/login?returnTo=/service/e-service/sap-12/apply`.

### 3.3 Forgot Password (`/forgot-password` — Figma `729:415282`)

- **Step 1 — Identify Account (`729:482135`)**
  - `← กลับ` -> `/login`.
  - Title: `ลืมรหัสผ่าน`
  - Subtitle: `กรอกอีเมลหรือเลขที่ใบอนุญาตที่ลงทะเบียนไว้ ระบบจะส่งรหัส OTP ไปที่อีเมลของท่านเพื่อตั้งรหัสผ่านใหม่`
  - Field: `อีเมล / หรือเลขที่ใบอนุญาต *` (placeholder: `อีเมลหรือเลขที่ใบอนุญาต *`).
  - Inline link with icon: `เข้าอีเมลเดิมไม่ได้ ขอรับรหัสผ่านใหม่` -> `/service/e-service/request-password/apply`.
  - Primary button: `ขอรหัส OTP` -> validates non-empty input -> advances to Step 2.
- **Step 2 — Verify OTP (`729:449525`)**
  - Uses `AuthOtpStep` with `← กลับ` (returns to Step 1), mock OTP `111222`, Error Toast `OTP ไม่ถูกต้อง`.
  - Primary button: `ยืนยัน` -> advances to Step 3.
- **Step 3 — Set New Password (`729:436500`)**
  - `← กลับ` (returns to Step 2), title `ตั้งรหัสผ่านใหม่`, fields `รหัสผ่าน` + `ยืนยันรหัสผ่าน` (show/hide toggle), primary button `ตั้งรหัสผ่าน`.
  - Mismatched/empty -> Error Toast `รหัสผ่านไม่ตรงกัน กรุณาตรวจสอบอีกครั้ง`.
  - Valid -> shows Success Toast `ตั้งรหัสผ่านใหม่สำเร็จ` and provides navigation/redirect back to `/login`.

### 3.4 New E-Service: ขอรับรหัสผ่านใหม่ (`/service/e-service/request-password/apply` — Figma `729:495567`)

- **Registration in `eServiceConfig.ts`**:
  - `slug: "request-password"`, `compactMobile: true`, `formCode: "ขอรับรหัสผ่านใหม่"`, `title: "ขอรับรหัสผ่านใหม่"`, `shortTitle: "ขอรับรหัสผ่านใหม่"`, single step `apply` (`kind: "standalone"`).
  - `/service/e-service/request-password` redirects to `/service/e-service/request-password/apply`.
  - Registered in `app/(public)/04_service/e-service/[slug]/[step]/page.tsx`.
- **Shell & Shared Components**:
  - Wrapped in `EServiceShell` with `showStepper={false}`, `breadcrumbs={[{ label: "หน้าแรก", href: "/home" }, { label: "งานบริการ", href: "/service" }, { label: "ขอรับรหัสผ่านใหม่" }]}`, `footerMeta={{ title: "ขอรับรหัสผ่านใหม่" }}` (matching Figma bottom bar), and `footerActions` with primary `ยืนยัน` button (`#686805`, `200×56px` on desktop, full width on mobile).
- **Card 1 — `ข้อมูลสมาชิก` (`rounded 24px`, `padding 24px`, 3-column desktop grid collapsing to 1 column at `≤900px`)**:
  - Row 1: `คำนำหน้าภาษาไทย` (Dropdown: `ภก`, `ภญ`, `นาย`, `นาง`, `นางสาว`), `ชื่อภาษาไทย`, `นามสกุลภาษาไทย`.
  - Row 2: `เลขประจำตัวประชาชน`, `เลขพาสปอร์ต` (placeholder `กรอกเลขพาสปอร์ต`), `วัน/เดือน/ปีเกิด (พศ.)` (shared `DatePicker` component, placeholder `--/--/----`).
  - Row 3:
    - `เลขที่ใบอนุญาต ฯ *` — exact Figma placeholder `กรุณาระบชื่อหน่วยงาน`
    - `อีเมล์ใหม่ *` — exact Figma placeholder `กรุณาระบุเบอร์โทรศัพท์สถานที่ปฏิบัติงาน`
    - `เบอร์โทรศัพท์ *` — exact Figma placeholder `กรุณาระบุเบอร์โทรศัพท์สถานที่ปฏิบัติงาน`
  - Row 4 (spans 2 columns on desktop, 1 on mobile): `สำเร็จการศึกษาจากสถานบันศึกษา*`.
- **Card 2 — `แนบหลักฐาน`**:
  - Uses shared `UploadSingle` + `FileUploadField` (`label="สำเนาบัตรประจำตัวประชาชน / พาสปอร์ต"`, `required`, `accept=".pdf"`, `acceptLabel=".pdf"`, max 10 MB).
- **PDPA Consent**:
  - Uses shared `EsCheckbox` with exact Figma text and link `ได้ที่นี่` (`https://bit.ly/3y3HwVL`, `target="_blank" rel="noopener noreferrer"`).
- **Submission & Confirmation**:
  - Clicking `ยืนยัน` validates required fields (`เลขที่ใบอนุญาต ฯ`, `อีเมล์ใหม่`, `เบอร์โทรศัพท์`, `สำเร็จการศึกษาจากสถานบันศึกษา`, attached PDF file, PDPA checkbox) and highlights missing fields.
  - On valid submit, opens shared `RequestDialog` confirming submission (`ส่งคำขอรับรหัสผ่านใหม่เรียบร้อยแล้ว`) with a primary button navigating back to `/login`.

---

## 4. Verification Plan

1. **Automated Tests (Vitest)**:
   - `middleware` test verifying `/service/e-service/request-password/apply` is publicly accessible without a session cookie while `/service/e-service/sap-22/apply` still redirects to `/login`.
   - UI tests for `/register` (eligible vs non-eligible mock check, Step 2 email/phone validation, Step 3 OTP error/success, Step 4 password mismatch/welcome).
   - UI tests for `/forgot-password` (3-step flow + link to `/service/e-service/request-password/apply`) and `RequestPasswordApplyPage` (required validation + `RequestDialog` on valid submit).
2. **Typecheck & Test Suite**:
   - `npm run typecheck --workspace apps/pharmacy-web`
   - `npm run test --workspace apps/pharmacy-web`
3. **Visual & Responsive Check**:
   - Verify `1440px`, `768px`, and `375px` viewports for zero horizontal overflow (`scrollWidth === innerWidth`) and layout consistency with `eservice-new-page`.
