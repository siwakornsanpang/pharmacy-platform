"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Upload } from "lucide-react";
import shell from "./EServiceShell.module.css";
import styles from "./PhotoCropEditor.module.css";

const width = 690;
const height = 810;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const frameMarks = [
  [-1, -1, "ซ้ายบน"], [0, -1, "บน"], [1, -1, "ขวาบน"],
  [-1, 0, "ซ้าย"], [1, 0, "ขวา"],
  [-1, 1, "ซ้ายล่าง"], [0, 1, "ล่าง"], [1, 1, "ขวาล่าง"],
] as const;

export default function PhotoCropEditor({ initialFile, allowWebp = false, onSave }: {
  initialFile: File | string;
  allowWebp?: boolean;
  onSave: (file: File) => Promise<void> | void;
}) {
  const [file, setFile] = useState(initialFile);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    const url = typeof file === "string" ? file : URL.createObjectURL(file);
    const next = new Image();
    next.onload = () => setImage(next);
    next.onerror = () => setError("ไม่สามารถเปิดรูปภาพนี้ได้ กรุณาเลือกไฟล์ใหม่");
    next.src = url;
    return () => {
      next.onload = next.onerror = null;
      if (typeof file !== "string") URL.revokeObjectURL(url);
    };
  }, [file]);

  const scale = image ? Math.max(width / image.naturalWidth, height / image.naturalHeight) * zoom : 1;
  const drawnWidth = (image?.naturalWidth ?? 0) * scale;
  const drawnHeight = (image?.naturalHeight ?? 0) * scale;
  const maxX = Math.max(0, (drawnWidth - width) / 2);
  const maxY = Math.max(0, (drawnHeight - height) / 2);
  const x = clamp(offset.x, -maxX, maxX);
  const y = clamp(offset.y, -maxY, maxY);

  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, width, height);
    if (image) ctx.drawImage(image, (width - drawnWidth) / 2 + x, (height - drawnHeight) / 2 + y, drawnWidth, drawnHeight);
  }, [image, drawnWidth, drawnHeight, x, y]);

  function move(dx: number, dy: number) {
    setOffset((prev) => ({
      x: clamp(clamp(prev.x, -maxX, maxX) + dx, -maxX, maxX),
      y: clamp(clamp(prev.y, -maxY, maxY) + dy, -maxY, maxY),
    }));
  }

  function pan(event: PointerEvent<HTMLCanvasElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    move((event.clientX - start.x) * width / rect.width, (event.clientY - start.y) * height / rect.height);
    drag.current = { id: start.id, x: event.clientX, y: event.clientY };
  }

  function replace(next?: File) {
    if (!next) return;
    const valid = /\.(jpe?g|png)$/i.test(next.name) || (allowWebp && /\.webp$/i.test(next.name));
    if (!valid || next.size > 10 * 1024 * 1024) {
      setError(allowWebp ? "กรุณาเลือกรูป JPG, PNG หรือ WebP ขนาดไม่เกิน 10 MB" : "กรุณาเลือกรูป JPG หรือ PNG ขนาดไม่เกิน 10 MB");
      return;
    }
    setImage(null);
    setError("");
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setFile(next);
  }

  function save() {
    if (!image || !canvas.current || saving) return;
    setSaving(true);
    canvas.current.toBlob(async (blob) => {
      if (!mounted.current) return;
      try {
        if (!blob) throw new Error("JPEG export failed");
        const name = typeof file === "string" ? "portrait.jpg" : file.name.replace(/\.[^.]+$/, ".jpg");
        await onSave(new File([blob], name, { type: "image/jpeg" }));
      } catch {
        if (!mounted.current) return;
        setError("ไม่สามารถบันทึกรูปภาพได้ กรุณาลองอีกครั้ง");
        setSaving(false);
      }
    }, "image/jpeg", 0.94);
  }

  return <>
    <p className={styles.cropHint}>กรุณาปรับรูปให้พอดีกับกรอบ</p>
    <div className={styles.editor}>
      <div className={styles.cropViewport}>
        <canvas ref={canvas} width={width} height={height} className={styles.cropCanvas} tabIndex={0}
          aria-label="ตำแหน่งรูปถ่าย ลากหรือใช้ปุ่มลูกศรเพื่อเลื่อนรูป"
          onPointerDown={(event) => {
            if (!image || !event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
          }}
          onPointerMove={pan} onLostPointerCapture={() => { drag.current = null; }}
          onKeyDown={(event) => {
            const delta: Record<string, [number, number]> = { ArrowLeft: [-9, 0], ArrowRight: [9, 0], ArrowUp: [0, -9], ArrowDown: [0, 9] };
            if (delta[event.key]) { event.preventDefault(); move(...delta[event.key]); }
          }} />
        <div className={styles.selection} aria-hidden="true">
          {frameMarks.map(([hx, hy, label]) => <span key={label} className={styles.mark} data-x={hx} data-y={hy}
            style={{ left: `${(hx + 1) * 50}%`, top: `${(hy + 1) * 50}%` }} />)}
        </div>
      </div>
      <label className={styles.replacePhoto}><Upload size={16} /> เปลี่ยนรูป
        <input type="file" accept={allowWebp ? ".jpg,.jpeg,.png,.webp" : ".jpg,.jpeg,.png"} disabled={saving} onChange={(event) => {
          replace(event.target.files?.[0]); event.target.value = "";
        }} />
      </label>
      <label className={styles.zoomControl} style={{ "--fill": `${(zoom - 1) * 50}%` } as CSSProperties}>Zoom Out
        <input type="range" aria-label="ปรับขนาดรูปภาพ" min="1" max="3" step=".05" value={zoom}
          onChange={(event) => { setOffset({ x, y }); setZoom(Number(event.target.value)); }} />
        Zoom In
      </label>
    </div>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <button type="button" className={`${shell.btnPrimary} ${styles.dialogAction}`} disabled={!image || saving} onClick={save}>บันทึก</button>
  </>;
}
