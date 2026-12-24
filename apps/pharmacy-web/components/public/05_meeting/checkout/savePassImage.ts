type PassImage = {
  title: string;
  date: string;
  location?: string | null;
  participant: string;
  tickets: string[];
  code: string;
  instruction: string;
};

// Render locally. Use the unobstructed QR, never a screenshot of the page.
export async function savePassImage(svg: SVGSVGElement, pass: PassImage) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("width", "615");
  clone.setAttribute("height", "615");
  const qr = new Image();
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
  try {
    qr.src = url;
    await Promise.all([qr.decode(), document.fonts.ready]);
  } finally {
    URL.revokeObjectURL(url);
  }
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw Error("Canvas unavailable");
  const ctx = context;
  const family = getComputedStyle(svg).fontFamily;
  const ink = "#14253c",
    muted = "#536278",
    olive = "#606604";
  const font = (size: number, weight: number) => `${weight} ${size}px ${family}`;
  // Measure Thai text before sizing the canvas so long names can grow the ticket.
  const words = new Intl.Segmenter("th", { granularity: "word" });
  const chars = new Intl.Segmenter("th", { granularity: "grapheme" });
  function lines(value: string, width: number, size: number, weight: number) {
    ctx.font = font(size, weight);
    const rows: string[] = [];
    let line = "";
    function append(part: string) {
      if (line && ctx.measureText(line + part).width > width) {
        rows.push(line.trim());
        line = "";
      }
      line += line ? part : part.trimStart();
    }
    for (const { segment } of words.segment(value)) {
      if (ctx.measureText(segment).width <= width) append(segment);
      else for (const char of chars.segment(segment)) append(char.segment);
    }
    if (line) rows.push(line.trim());
    return rows;
  }
  const title = lines(pass.title, 876, 52, 700);
  const info = [pass.date, pass.location].flatMap((v) => (v ? lines(v, 812, 38, 400) : []));
  const facts = [["ผู้เข้าร่วม", pass.participant], ...pass.tickets.map((t) => ["บัตรหลัก", t])].map(
    ([label, value]) => ({ label, rows: lines(value, 650, 40, 600) }),
  );
  const codes = lines(pass.code, 926, 36, 600);
  const seam = Math.max(
    815,
    330 +
      title.length * 70 +
      info.length * 56 +
      facts.reduce((h, f) => h + f.rows.length * 56 + 22, 0) +
      (pass.tickets.length ? 52 : 0),
  );
  canvas.width = 1080;
  canvas.height = seam + 1000 + Math.max(0, codes.length - 1) * 50;
  const bottom = canvas.height - 50;
  ctx.fillStyle = "#f3f3eb";
  ctx.fillRect(0, 0, 1080, canvas.height);
  ctx.beginPath();
  ctx.roundRect(50, 50, 980, bottom - 50, 60);
  ctx.clip();
  ctx.fillStyle = "white";
  ctx.fillRect(50, 50, 980, seam - 50);
  ctx.fillStyle = "#fafbef";
  ctx.fillRect(50, seam, 980, bottom - seam);
  ctx.fillStyle = "#f3f3eb";
  for (const x of [50, 1030]) {
    ctx.beginPath();
    ctx.moveTo(x, seam - 35);
    ctx.lineTo(x === 50 ? 85 : 995, seam);
    ctx.lineTo(x, seam + 35);
    ctx.fill();
  }
  ctx.strokeStyle = "#a4a779";
  ctx.lineWidth = 4;
  ctx.setLineDash([20, 14]);
  ctx.beginPath();
  ctx.moveTo(85, seam);
  ctx.lineTo(995, seam);
  ctx.stroke();
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    weight = 400,
    color = ink,
    align: CanvasTextAlign = "left",
  ) {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.font = font(size, weight);
    ctx.textBaseline = "middle";
    ctx.fillText(value, x, y);
  }
  text("ลงทะเบียนสำเร็จ", 102, 130, 36, 600, "#007250");
  text("บัตรเข้างาน", 978, 130, 36, 600, olive, "right");
  let y = 216;
  for (const row of title) {
    text(row, 102, y, 52, 700);
    y += 70;
  }
  y += 14;
  for (const row of info) {
    text(row, 102, y, 38, 400, muted);
    y += 56;
  }
  ctx.fillStyle = "#dfe3de";
  ctx.fillRect(102, y + 8, 876, 2);
  y += 72;
  for (const { label, rows } of facts) {
    text(label, 102, y, 36, 400, muted);
    for (const row of rows) {
      text(row, 320, y, 40, 600);
      y += 56;
    }
    y += 22;
  }
  if (pass.tickets.length) text("เข้าร่วมได้ทุกวัน", 320, y - 22, 36, 400, muted);
  ctx.drawImage(qr, 233, seam + 50, 615, 615);
  text("รหัสลงทะเบียน (Reg Code)", 540, seam + 718, 34, 400, muted, "center");
  codes.forEach((row, i) => text(row, 540, seam + 780 + i * 50, 36, 600, ink, "center"));
  text(pass.instruction, 540, bottom - 72, 34, 400, olive, "center");
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw Error("PNG unavailable");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "conference-ticket.png";
  document.body.append(a);
  try {
    a.click();
  } finally {
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
}
