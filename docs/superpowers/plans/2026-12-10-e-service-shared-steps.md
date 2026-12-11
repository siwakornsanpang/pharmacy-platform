# E-Service Shared Post-Apply Steps Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unify shared UI cards, QR PromptPay payment flow/modals, and shell styling across all 9 E-Service modules (`pharmacist-id-card`, `sap-12`, `sap-21`, `sap-22`, `sap-28`, `sap-33`, `sap-46`, `sap-78`, `sap-79`) without merging custom flow pages (`sap-46`, `sap-79`) into `PaymentPage`/`DetailPage`.

**Architecture:** Extend `PromptPayCard.tsx` with `usePromptPayFlow` and `PromptPayFlowModals`, extend `PaymentCards.tsx` with `PaymentInfoCard`, and add a single new module `RequestSummaryCards.tsx` containing `RequestItemsCard`, `ShippingAddressCard`, `ProcessingStatusBanner`, `HistoryBackLink`, and `mobileHistoryFooter`. Wire all 5 post-apply page files (`PaymentPage`, `DetailPage`, `DeliveryPage`, `Sap46Pages`, `Sap79Pages`) to these shared units and apply `referenceFlow` / `data-mobile-request` uniformly in `EServiceShell.tsx`.

**Tech Stack:** Next.js App Router, React 19, TypeScript, CSS Modules, Lucide React, Vitest + Testing Library.

## Global Constraints

- Scope: `apps/pharmacy-web/components/public/04_service/e-service/` only. Do NOT modify `apply` or `evidence` pages.
- Do NOT change fee or shipping calculation rules for any service (`sap-12`, `sap-21`, `sap-22`, `sap-28`, `sap-33`, `sap-46`, `sap-78`, `pharmacist-id-card`).
- Do NOT add new E-Service modules (e.g., `sap-19`).
- Preserve existing `try/catch` guards around `sessionStorage` and `navigator.clipboard.writeText`, and button `disabled` states during payment phases.
- Preserve existing CSS selectors in `EServiceShell.module.css` (including `:has(.choiceRow)`, `:has(.payTotalRow)`, `:has(> h2 + p > img)`).
- Verification commands must run from `apps/pharmacy-web` (`Set-Location apps\pharmacy-web; npm.cmd ...`).

---

### Task 1: Extract PromptPay Flow Hook & Modals

**Files:**
- Modify: `apps/pharmacy-web/components/public/04_service/e-service/PromptPayCard.tsx`
- Test: `apps/pharmacy-web/tests/ui/e-service-shared-components.test.tsx`

**Interfaces:**
- Produces in `PromptPayCard.tsx`:
  - `export type PromptPayPhase = "form" | "qr" | "checking" | "success"`
  - `export function usePromptPayFlow(opts: { onSuccess: () => void }): { phase: PromptPayPhase; seconds: number; start: () => void }`
  - `export function PromptPayFlowModals({ phase }: { phase: PromptPayPhase }): JSX.Element | null`
  - Default export `PromptPayCard({ seconds }: { seconds: number })` unchanged.

- [ ] **Step 1: Write the failing test**
  Create `apps/pharmacy-web/tests/ui/e-service-shared-components.test.tsx` testing `usePromptPayFlow` phase transitions (`form -> qr -> checking -> success -> onSuccess` with fake timers) and `PromptPayFlowModals` rendering.
- [ ] **Step 2: Run test to verify it fails**
  Run: `Set-Location apps\pharmacy-web; npm.cmd exec vitest -- run tests/ui/e-service-shared-components.test.tsx`
  Expected: FAIL (`usePromptPayFlow` not exported).
- [ ] **Step 3: Implement `usePromptPayFlow` and `PromptPayFlowModals` in `PromptPayCard.tsx`**
  Add `"use client"`, `usePromptPayFlow` with `14 * 60 + 59` countdown, `5000ms` QR -> checking, `1800ms` checking -> success, `1600ms` success -> `onSuccess()`, timer cleanup on unmount, and `PromptPayFlowModals`.
- [ ] **Step 4: Run test to verify it passes**
  Run: `Set-Location apps\pharmacy-web; npm.cmd exec vitest -- run tests/ui/e-service-shared-components.test.tsx`
  Expected: PASS.

---

### Task 2: Add `PaymentInfoCard` and `RequestSummaryCards.tsx`

**Files:**
- Modify: `apps/pharmacy-web/components/public/04_service/e-service/PaymentCards.tsx`
- Create: `apps/pharmacy-web/components/public/04_service/e-service/RequestSummaryCards.tsx`
- Test: `apps/pharmacy-web/tests/ui/e-service-shared-components.test.tsx`

**Interfaces:**
- Produces in `PaymentCards.tsx`:
  - `ReceiptCard` gains optional `showWarning?: boolean` (default `true`).
  - `export function PaymentInfoCard(props: { total: number; paidAt?: string; refundStatus?: string; alternateMobileTitle?: boolean }): JSX.Element`
- Produces in `RequestSummaryCards.tsx`:
  - `export type RequestItemRow = { item: string; qty?: number | null; price?: number; muted?: boolean; bold?: boolean }`
  - `export function RequestItemsCard(props: { requestNo: string; rows: RequestItemRow[]; withPrice?: boolean; fees?: { label: string; qty: number; price: number }[]; total?: number; tableClassName?: string; cardClassName?: string; iconVariant?: "receipt" | "scroll" }): JSX.Element`
  - `export function ShippingAddressCard(props: { name: string; phone: string; lines: string[]; onEdit?: () => void }): JSX.Element`
  - `export function ProcessingStatusBanner(props: { label?: string; detail?: string; plain?: boolean; className?: string }): JSX.Element`
  - `export function HistoryBackLink(props: { href: string; className?: string }): JSX.Element`
  - `export function mobileHistoryFooter(module: EServiceModule, href: string): { mobileFooterOnly: true; footerMeta: { title: string }; footerActions: [{ label: string; href: string; variant: "outline" }] }`

- [ ] **Step 1: Add failing tests for `PaymentInfoCard`, `RequestItemsCard`, `ShippingAddressCard`, `ProcessingStatusBanner`, `HistoryBackLink`**
  Append test cases to `apps/pharmacy-web/tests/ui/e-service-shared-components.test.tsx`.
- [ ] **Step 2: Run test to verify it fails**
  Run: `Set-Location apps\pharmacy-web; npm.cmd exec vitest -- run tests/ui/e-service-shared-components.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Implement `PaymentInfoCard` in `PaymentCards.tsx` and create `RequestSummaryCards.tsx`**
- [ ] **Step 4: Run test to verify it passes**
  Run: `Set-Location apps\pharmacy-web; npm.cmd exec vitest -- run tests/ui/e-service-shared-components.test.tsx`
  Expected: PASS.

---

### Task 3: Wire Shared Components into `PaymentPage`, `DetailPage`, `DeliveryPage`, `Sap46Pages`, `Sap79Pages`

**Files:**
- Modify: `apps/pharmacy-web/components/public/04_service/e-service/pages/PaymentPage.tsx`
- Modify: `apps/pharmacy-web/components/public/04_service/e-service/pages/DetailPage.tsx`
- Modify: `apps/pharmacy-web/components/public/04_service/e-service/pages/DeliveryPage.tsx`
- Modify: `apps/pharmacy-web/components/public/04_service/e-service/pages/sap-46/Sap46Pages.tsx`
- Modify: `apps/pharmacy-web/components/public/04_service/e-service/pages/sap-79/Sap79Pages.tsx`

**Interfaces:**
- Consumes: `usePromptPayFlow`, `PromptPayFlowModals`, `PaymentInfoCard`, `RequestItemsCard`, `ShippingAddressCard`, `ProcessingStatusBanner`, `HistoryBackLink`, `mobileHistoryFooter`.

- [ ] **Step 1: Refactor `PaymentPage.tsx`**
  Replace inline `payPhase`/`qrSeconds`/timer effects and checking/success modal overlays with `usePromptPayFlow` and `PromptPayFlowModals`. Preserve exact DOM for `.choiceRow` and `.payTotalRow`.
- [ ] **Step 2: Refactor `DetailPage.tsx`**
  Replace duplicated status banner, request items card, shipping address card, payment info card, and history link with `ProcessingStatusBanner`, `RequestItemsCard`, `ShippingAddressCard`, `PaymentInfoCard`, `HistoryBackLink`.
- [ ] **Step 3: Refactor `DeliveryPage.tsx`**
  Replace duplicated request items card, shipping address card, payment info card, and history link with `RequestItemsCard`, `ShippingAddressCard`, `PaymentInfoCard`, `HistoryBackLink`.
- [ ] **Step 4: Refactor `Sap46Pages.tsx`**
  Replace duplicated `Sap46PaymentPage` QR phase/timers/modals with `usePromptPayFlow` + `PromptPayFlowModals`, replace local `RequestCard` with `RequestItemsCard`, replace local `PaymentInfo` with `PaymentInfoCard`, replace local `HistoryButton` with `HistoryBackLink`, and replace review status paragraph with `ProcessingStatusBanner`.
- [ ] **Step 5: Refactor `Sap79Pages.tsx`**
  Replace local `RequestItems`, `HistoryButton`, `mobileHistory`, and status banner with `RequestItemsCard`, `HistoryBackLink`, `mobileHistoryFooter`, and `ProcessingStatusBanner`.
- [ ] **Step 6: Run all E-Service unit tests**
  Run: `Set-Location apps\pharmacy-web; npm.cmd exec vitest -- run tests/ui/e-service-stepper.test.tsx tests/ui/e-service-shared-components.test.tsx tests/ui/sap22-application.test.tsx tests/ui/sap28-request.test.tsx tests/ui/sap33-apply.test.tsx tests/ui/sap46-request.test.tsx tests/ui/sap78-application.test.tsx components/public/04_service/e-service/pages/pharmacist-id-card/IdCardApplyPage.test.tsx`
  Expected: All PASS.

---

### Task 4: Unify `EServiceShell` Reference Flow Styling Across All 9 Services

**Files:**
- Modify: `apps/pharmacy-web/components/public/04_service/e-service/EServiceShell.tsx`
- Modify: `apps/pharmacy-web/components/public/04_service/e-service/EServiceShell.module.css` (only if needed to avoid conflicts)

- [ ] **Step 1: Apply `styles.referenceFlow` and `data-mobile-request` uniformly in `EServiceShell.tsx`**
  Replace the hardcoded slug whitelist arrays (`["sap-12", "sap-21", ...]` and `["sap-78", "sap-21", ...]`) so all 9 modules in `E_SERVICE_MODULES` share the unified styling.
- [ ] **Step 2: Run TypeScript check and full E-Service test suite**
  Run:
  - `Set-Location apps\pharmacy-web; npm.cmd exec tsc -- --noEmit`
  - `Set-Location apps\pharmacy-web; npm.cmd exec vitest -- run tests/ui/e-service-stepper.test.tsx tests/ui/e-service-shared-components.test.tsx tests/ui/sap22-application.test.tsx tests/ui/sap28-request.test.tsx tests/ui/sap33-apply.test.tsx tests/ui/sap46-request.test.tsx tests/ui/sap78-application.test.tsx components/public/04_service/e-service/pages/pharmacist-id-card/IdCardApplyPage.test.tsx`
  Expected: 0 TypeScript errors, 100% tests PASS.
