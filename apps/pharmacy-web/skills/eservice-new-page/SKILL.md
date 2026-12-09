---
name: eservice-new-page
description: ใช้ทุกครั้งที่เพิ่มหรือแก้บริการ E-Service, หน้า, ขั้น หรือ component ใน apps/pharmacy-web (เช่น สภ.xx) เพื่อให้ header, footer, Stepper และ layout ตรงกับบริการเดิม ไม่เกิด layout shift และต้องทำ responsive (desktop + มือถือ) ทุกครั้งแม้ผู้ใช้ไม่ได้สั่ง
---

# เพิ่มหน้า E-Service โดยไม่เกิด layout shift

Layout shift ที่เคยเกิดมาจากสไตล์ที่ผูกกับชื่อบริการ (`sap-22`, `sap-33`) ตรง ๆ บริการใหม่เลยไม่ได้สไตล์ชุดนั้น ให้ทำตามกฎด้านล่าง

## กฎของ layout

| ส่วน | หน้า `/service`, `/service/e-service` | หน้าในบริการ `/service/e-service/<slug>/<step>` |
|---|---|---|
| Header (desktop) | 147px มีเมนูแถวล่าง | 82px แถวเดียว **ไม่มีเมนูแถวล่าง** |
| Header (มือถือ) | ปกติ | แบบย่อของบริการ ถ้าตั้ง `compactMobile: true` |
| Footer | `Footer` ตัวเดียวกัน สูง 742px ที่ 1440px | เหมือนกัน |

- `components/ui/AppHeader.tsx` ส่ง `compact={!!service}` ให้ทุกหน้าในบริการ **ห้ามยกเว้นรายบริการ** เหมือนที่เคยทำกับ `sap-12`
- ห้ามเขียน CSS ที่ผูก header หรือ shell กับ `[data-service="sap-xx"]` ให้ผูกกับ attribute ที่บอกรูปแบบแทน เช่น `[data-mobile-request]`

## Responsive ต้องทำทุกครั้ง (แม้ผู้ใช้ไม่ได้สั่ง)

ทุกหน้า ทุก component และทุกป๊อปอัปที่เพิ่มหรือแก้ ต้องใช้ได้ทั้ง desktop และมือถือในงานเดียวกัน ห้ามทำแค่ desktop แล้วรอผู้ใช้สั่งเพิ่ม

- ใส่ `@media` สำหรับ ≤640px (มือถือ) และ ≤900px (แท็บเล็ต) ไปพร้อม CSS ที่เขียน เช่น ตารางหรือกริดหลายคอลัมน์ให้ยุบเป็นแถวเดียว ปุ่มคู่ให้แบ่งความกว้างเท่ากัน ตัวอักษรและ padding ให้เล็กลงตามเฟรม mobile
- ถ้า Figma มีเฟรม mobile ให้ทำตามเฟรมนั้น ถ้าไม่มี ให้ใช้รูปแบบ mobile ของบริการเดิมที่ใกล้ที่สุด (สภ.22, สภ.46) และบอกผู้ใช้ตอนส่งมอบว่าส่วนไหนไม่มีแบบ mobile ให้อ้างอิง
- ป๊อปอัปต้องกว้างไม่เกิน `calc(100vw - 28px)` และเลื่อนดูได้เมื่อสูงเกินจอ
- ตัวแบ่งหน้า แถบปุ่ม และป้ายสถานะ ต้องขึ้นบรรทัดใหม่ (`flex-wrap`) แทนการล้นออกด้านข้าง
- ตรวจทุกครั้งที่ 1440px, 768px และ 375px ก่อนส่งมอบ ต้องไม่มีส่วนล้นด้านข้าง และบอกผู้ใช้ว่าตรวจขนาดไหนบ้าง

## ขั้นตอนเมื่อเพิ่มบริการใหม่

1. เพิ่ม module ใน `components/public/04_service/e-service/eServiceConfig.ts`
   - ใส่ `compactMobile: true` เพื่อใช้ตัวอักษร `--es-*` ชุดเดียวกับบริการใหม่ ๆ
   - เลขวงของ Stepper นับจาก step ที่มี `kind: "main"` เท่านั้น
2. ใส่ slug ใหม่ในรายการ `data-mobile-request` ของ `EServiceShell.tsx`
   ```tsx
   data-mobile-request={["sap-22", "sap-33", "sap-79", /* slug ใหม่ */].includes(module.slug) || undefined}
   ```
   ขั้นนี้ทำให้ได้ layout desktop ชุดเดียวกับ สภ.22 คือ Stepper วง 40px, หัวข้อสีครีม `#f2f1e4`, ปุ่ม footer สูง 56px และการ์ดโค้ง 24px
3. ห่อเนื้อหาของทุกหน้าด้วย `EServiceShell` เสมอ ห้ามสร้าง header, title band หรือ footer bar เอง
4. CSS เฉพาะหน้าให้ใส่ใน `pages/<slug>/*.module.css` และแก้แค่ส่วนเนื้อหา ห้ามแก้ `.titleInner`, `.stepper` หรือ `.footerInner`

## ตรวจก่อนส่งมอบ

เปิด dev server ล็อกอินแล้วรันใน console บนหน้า `/service` โดยแก้รายการ URL ให้ครบทุก step ของบริการใหม่

```js
const urls=["/service/e-service","/service/e-service/sap-22/apply","/service/e-service/<slug>/apply" /* ทุก step */];
const f=document.createElement('iframe');f.style.cssText='position:fixed;left:0;top:0;width:1440px;height:900px;opacity:0';document.body.append(f);const o=[];
for(const u of urls){await new Promise(r=>{f.onload=r;f.src=u;setTimeout(r,8000)});await new Promise(r=>setTimeout(r,1200));const d=f.contentDocument;
o.push(Math.round(d.querySelector('header').getBoundingClientRect().height)+' menu:'+d.body.innerText.includes('Pharmacy Academy')+' footer:'+Math.round(d.querySelector('footer').getBoundingClientRect().height)+' '+u)}
f.remove();o.join('\n')
```

ค่าที่ต้องได้:
- `/service/e-service`: header 147 และ `menu:true`
- ทุกหน้าในบริการ: header 82 และ `menu:false`
- footer: เท่ากันทุกหน้า

ตรวจด้วยตาเพิ่ม:
- เทียบ screenshot หน้า `apply` ของบริการใหม่กับ `sap-22/apply` ที่ desktop ดูหัวข้อ, Stepper และแถบปุ่มท้ายหน้า
- ทุกหน้าของบริการ (ไม่ใช่แค่ apply) ที่ 768px และ 375px ต้องได้ `document.documentElement.scrollWidth === innerWidth` คือไม่มีส่วนไหนล้นด้านข้าง และต้องเปิดป๊อปอัปทุกตัวที่มือถือดูด้วย
- รัน `npm run typecheck --workspace apps/pharmacy-web` และ `npm run test --workspace apps/pharmacy-web -- tests/ui`
