# แบบปรับ Component กลางสำหรับขั้นชำระเงิน ดำเนินการ และจัดส่งเอกสารของ E-Service

ปรับโครงสร้างหน้าหลังยื่นคำขอของ E-Service ใน `apps/pharmacy-web` ให้ทุกบริการใช้ชิ้นส่วน UI และสไตล์กลางชุดเดียวกันครบทั้ง 9 บริการ (`pharmacist-id-card`, `sap-12`, `sap-21`, `sap-22`, `sap-28`, `sap-33`, `sap-46`, `sap-78`, `sap-79`) โดยคงการแยกหน้าเฉพาะทางของ `sap-46` และ `sap-79` ไว้เฉพาะส่วนที่ขั้นตอนต่างจากบริการมาตรฐาน

## 1. หลักการและขอบเขต

- บริการมาตรฐาน 7 ตัว (`pharmacist-id-card`, `sap-12`, `sap-21`, `sap-22`, `sap-28`, `sap-33`, `sap-78`) ยังใช้หน้ากลาง `PaymentPage`, `DetailPage` และ `DeliveryPage` ผ่าน dynamic route `app/(public)/04_service/e-service/[slug]/[step]/page.tsx` เหมือนเดิม
- บริการที่ขั้นตอนต่างจากมาตรฐาน 2 ตัว (`sap-46` ที่แตกได้หลายหมายเลขคำขอและไม่มีจัดส่งเอกสาร, `sap-79` ที่ไม่เสียค่าธรรมเนียมและไม่มีจัดส่งเอกสาร) ยังประกอบหน้าใน `pages/sap-46/Sap46Pages.tsx` และ `pages/sap-79/Sap79Pages.tsx` แต่เปลี่ยนมาเรียกใช้ component กลางชุดเดียวกับหน้ากลางทั้งหมด
- ไม่แตะหน้า `apply` / `evidence` ของแต่ละบริการ, ไม่เปลี่ยนกฎคำนวณค่าธรรมเนียมหรือค่าจัดส่งรายบริการ และยังไม่เพิ่มบริการใหม่ (เช่น `สภ.19`) ในงานนี้

## 2. Component กลาง (สร้างใหม่ 1 ไฟล์ + ขยายไฟล์เดิม 2 ไฟล์)

### 2.1 ขยาย `PromptPayCard.tsx`
เพิ่ม hook และ modal สำหรับฟลว์การจ่ายเงิน QR PromptPay เพื่อลดการเขียนซ้ำระหว่าง `PaymentPage` และ `Sap46PaymentPage`:
- `usePromptPayFlow({ onSuccess })`: จัดการ state `phase` (`"form" | "qr" | "checking" | "success"`), นับถอยหลัง `14:59`, เปลี่ยนจาก `qr -> checking` (5 วินาที), `checking -> success` (1.8 วินาที), และเรียก `onSuccess` หลัง `success` (1.6 วินาที) พร้อมฟังก์ชัน `start()`
- `PromptPayFlowModals({ phase })`: แสดง overlay modal สำหรับ `checking` ("กำลังตรวจสอบการชำระเงิน") และ `success` ("ชำระเงินเรียบร้อย")

### 2.2 ขยาย `PaymentCards.tsx`
- คง `PromptPayIcon`, `PaymentMethodCard` และ `ReceiptCard` (เพิ่ม prop `showWarning?: boolean` ค่าเริ่มต้น `true` เพื่อให้ควบคุมข้อความเตือนของใบเสร็จได้ตามแบบของแต่ละบริการ)
- เพิ่ม `PaymentInfoCard({ total, paidAt, refundStatus, mobileAlternateTitle })`: การ์ด "ข้อมูลชำระเงิน" ที่แสดงยอดชำระ ช่องทาง `PromptPayIcon` + "QR Prompt Pay" เวลาชำระ และสถานะคืนเงิน (เมื่อมี) ใช้ร่วมกันใน `DetailPage`, `DeliveryPage`, `Sap46ReviewPage` และ `Sap46ResultPage`

### 2.3 สร้าง `RequestSummaryCards.tsx`
รวม 4 ชิ้นส่วนสรุปคำขอที่ใช้ร่วมกันใน `DetailPage`, `DeliveryPage`, `Sap46Pages` และ `Sap79Pages`:
- `RequestItemsCard`: แสดงการ์ดหัวข้อ `หมายเลขคำขอ <requestNo>` และตารางรายการ รองรับ 2 โหมด:
  - โหมดสรุปรายการ (`รายการ`, `จำนวน` และตัวเลือก `ราคา`) สำหรับหน้าดำเนินการ จัดส่ง และผลพิจารณา
  - โหมดชำระเงิน (มีเส้นคั่น `ค่าธรรมเนียม`/`ค่าจัดส่ง` และแถบ `ยอดชำระรวม`) สำหรับ `Sap46PaymentPage` (และใช้โครงตารางเดียวกับ `PaymentPage`)
- `ShippingAddressCard({ name, phone, lines, onEdit })`: การ์ด "ที่อยู่จัดส่ง" แบบอ่านอย่างเดียว แสดงปุ่ม "เปลี่ยนที่อยู่" เฉพาะเมื่อส่ง `onEdit` มา ใช้ใน `DetailPage` และ `DeliveryPage`
- `ProcessingStatusBanner({ label, detail, plain })`: แบนเนอร์สถานะไอคอนนาฬิกาทราย (`กำลังดำเนินการ ใช้เวลาดำเนินการ 2-3 วัน` หรือข้อความเฉพาะเช่น `อยู่ระหว่างดำเนินการ` ของ `sap-78`) ใช้ใน `DetailPage`, `Sap46ReviewPage` และ `Sap79ReviewPage`
- `HistoryBackLink({ href, className })` และ `mobileHistoryFooter(module, historyHref)`: ปุ่มและแถบล่าง "กลับไปหน้าประวัติ" ใช้ร่วมกันใน `DetailPage`, `DeliveryPage`, `Sap46Pages` และ `Sap79Pages`

## 3. การปรับสไตล์กลางให้ครบทั้ง 9 บริการ

- ใน `EServiceShell.tsx`: เปิดใช้ class `referenceFlow` และ attribute `data-mobile-request` กับทุกบริการใน `E_SERVICE_MODULES` แทนการ hardcode รายชื่อ slug แยกกลุ่ม ทำให้ `pharmacist-id-card`, `sap-22` และ `sap-33` ใช้ระบบระยะห่าง ฟอนต์ และการ์ดชุดเดียวกับอีก 6 บริการ
- ใน `EServiceShell.module.css`: ตรวจและคงการจับคู่ของ selector ที่พึ่งโครง DOM เช่น `.card:has(.choiceRow)`, `.card:has(.payTotalRow)`, `.card:has(> h2 + p > img)` หรือเปลี่ยนไปใช้ class ที่ชัดเจนบนการ์ดกลาง เพื่อไม่ให้ layout พังหลังดึง component ออกไป
- คงความต่างเฉพาะของ `sap-12` (breadcrumb และ 5 ขั้นตอน) และ `sap-78` (decision banner อนุญาต/ไม่อนุญาต) ไว้ผ่าน props แทนการเขียนซ้ำ

## 4. การจัดการ Error และ Edge Cases

- คง `try/catch` สำหรับ `navigator.clipboard.writeText` ใน `DeliveryPage` และ `sessionStorage` ใน `Sap46Pages` / `Sap79Pages` / `selectionStorage`
- คงเงื่อนไข `disabled` ของปุ่ม "ชำระเงิน" และ "บันทึกแบบร่าง" ระหว่าง phase `qr` / `checking` / `success` หรือเมื่อยังไม่ได้เลือกหลักสูตร/กิจกรรม
- คงการ cleanup timer ใน `usePromptPayFlow` เมื่อ unmount หรือเปลี่ยนหน้า

## 5. เกณฑ์ตรวจรับและการทดสอบ

1. รัน `npm run typecheck` (หรือ `tsc --noEmit`) ใน `apps/pharmacy-web` ผ่านโดยไม่มี error
2. รันชุด Vitest เดิมของ E-Service ทั้งหมด (`e-service-stepper`, `sap22-application`, `sap28-request`, `sap33-apply`, `sap46-request`, `sap78-application`, `IdCardApplyPage`) ผ่านทั้งหมด
3. เพิ่ม unit test สำหรับ `usePromptPayFlow` (ตรวจลำดับ phase และ callback `onSuccess`) และ `RequestItemsCard` / `PaymentInfoCard` (ตรวจการแสดงผลทั้งแบบมีราคาและไม่มีราคา)
4. ตรวจไม่ให้มีโค้ด QR modal, `PaymentInfo`, `RequestItems`, `HistoryButton` ซ้ำซ้อนใน `Sap46Pages.tsx`, `Sap79Pages.tsx`, `DetailPage.tsx`, `DeliveryPage.tsx`
