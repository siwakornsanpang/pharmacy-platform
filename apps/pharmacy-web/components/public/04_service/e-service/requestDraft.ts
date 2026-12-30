import { useState, useSyncExternalStore } from "react";

/**
 * แบบร่างของคำขอ เก็บใน sessionStorage จึงอยู่ต่อเมื่อรีเฟรช และหายเมื่อปิดแท็บหรือออกจากระบบ
 * ไฟล์แนบอยู่ได้แค่ในหน่วยความจำ รีเฟรชแล้วต้องเลือกใหม่
 */
const prefix = "eservice:draft:";
const memory = new Map<string, unknown>();
const listeners = new Set<() => void>();

export const DRAFT_SAVED = "บันทึกแบบร่างสำเร็จ";
export const DRAFT_FAILED = "ไม่สามารถบันทึกแบบร่างได้";
export const DRAFT_FILES_NOTE = "หากรีเฟรชหน้า ต้องเลือกไฟล์แนบใหม่";

export function draftMessage(saved: boolean, files: Record<string, File | undefined> = {}) {
  if (!saved) return DRAFT_FAILED;
  return Object.values(files).some(Boolean) ? `${DRAFT_SAVED} (${DRAFT_FILES_NOTE})` : DRAFT_SAVED;
}

export function readDraft<T>(key: string): T | undefined {
  if (!memory.has(key)) {
    let stored: unknown;
    try {
      stored = JSON.parse(sessionStorage.getItem(prefix + key) ?? "null") ?? undefined;
    } catch { /* A missing or invalid draft leaves the form defaults. */ }
    memory.set(key, stored);
  }
  return memory.get(key) as T | undefined;
}

export function writeDraft(key: string, value: unknown) {
  memory.set(key, value);
  listeners.forEach((notify) => notify());
  try {
    sessionStorage.setItem(prefix + key, JSON.stringify(value, (_, item) => item instanceof File ? undefined : item));
    return true;
  } catch {
    return false;
  }
}

/** ลบข้อมูล E-Service ทั้งหมดของแท็บนี้ ใช้ตอนออกจากระบบ เพื่อไม่ให้ผู้ใช้คนถัดไปเห็น */
export function clearDrafts() {
  memory.clear();
  listeners.forEach((notify) => notify());
  try {
    Object.keys(sessionStorage).filter((key) => /^e-?service[:-]/.test(key)).forEach((key) => sessionStorage.removeItem(key));
  } catch { /* Storage is unavailable, so nothing was kept. */ }
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

export function useDraft<T>(key: string): T | undefined {
  return useSyncExternalStore(subscribe, () => readDraft<T>(key), () => undefined);
}

/** state ของฟอร์มที่เริ่มจากแบบร่างที่บันทึกไว้ และเขียนกลับเมื่อเรียก save */
export function useDraftForm<T extends object>(key: string, initial: T) {
  const stored = useDraft<Partial<T>>(key);
  const [edits, setEdits] = useState<T | null>(null);
  const base = { ...initial, ...stored };
  const value = edits ?? base;
  const setValue = (update: (current: T) => T) => setEdits((current) => update(current ?? base));
  return [value, setValue, () => writeDraft(key, value)] as const;
}
