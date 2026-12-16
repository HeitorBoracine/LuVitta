import type { DocModel } from "./docmodel";
import { isShort, layoutRows, toText } from "./docmodel";

export type ExportFormat = "pdf" | "docx" | "txt" | "xlsx";

export const FORMATS: { id: ExportFormat; nome: string; ext: string; mime: string }[] = [
  { id: "pdf", nome: "PDF", ext: "pdf", mime: "application/pdf" },
  { id: "docx", nome: "Word", ext: "docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  { id: "xlsx", nome: "Excel", ext: "xlsx", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
  { id: "txt", nome: "TXT", ext: "txt", mime: "text/plain" },
];

// jsPDF usa fontes padrão (WinAnsi): troca o que ficaria quebrado.
const pdfSafe = (s: string) => s.replace(/≤/g, "<=").replace(/≥/g, ">=").replace(/≈/g, "~").replace(/→/g, "->").replace(/←/g, "<-").replace(/₂/g, "2").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\u0000-\u00FF–—•…€™]/g, "?");

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const b = atob(dataUrl.split(",")[1]);
  const out = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}

function accentRGB(): [number, number, number] {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--accent-ink").trim().split(/\s+/).map(Number);
  return v.length === 3 && v.every((n) => !isNaN(n)) ? (v as [number, number, number]) : [190, 62, 100];
}

async function makePDF(docs: DocModel[]): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, H = 297, M = 16, CW = W - 2 * M;
  const accent = accentRGB();
  let y = M;

  const ensure = (h: number) => {
    if (y + h > H - M) { pdf.addPage(); y = M; }
  };
  const lines = (text: string, size: number, width: number, bold = false) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    return pdf.splitTextToSize(pdfSafe(text), width) as string[];
  };
  const lh = (size: number) => size * 0.3528 * 1.35;

  docs.forEach((d, i) => {
    if (i > 0) { pdf.addPage(); y = M; }
    // Cabeçalho
    const photoW = d.photo ? 26 : 0;
    const textW = CW - (photoW ? photoW + 4 : 0);
    const top = y;
    d.header.forEach((h, idx) => {
      const size = idx === 0 ? 13 : 9;
      pdf.setTextColor(idx === 0 ? 30 : 100);
      lines(h, size, textW, idx === 0).forEach((l) => { pdf.text(l, M, y + 4); y += lh(size); });
    });
    if (d.photo) {
      try { pdf.addImage(d.photo, "JPEG", W - M - photoW, top, photoW, photoW * 1.25); } catch {}
      y = Math.max(y, top + photoW * 1.25);
    }
    y += 2;
    pdf.setDrawColor(...accent); pdf.setLineWidth(0.8); pdf.line(M, y, W - M, y);
    y += 7;
    // Título
    pdf.setTextColor(30);
    lines(d.title, 14, CW, true).forEach((l) => { pdf.text(l, W / 2, y, { align: "center" }); y += lh(14); });
    pdf.setTextColor(110);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(9);
    pdf.text(pdfSafe(d.dateLine), W / 2, y, { align: "center" });
    y += 8;

    const block = (title: string, rows: { label: string; value: string }[]) => {
      ensure(14);
      pdf.setFillColor(...accent);
      pdf.setTextColor(255);
      pdf.rect(M, y - 4.2, CW, 6.2, "F");
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(9.5);
      pdf.text(pdfSafe(title.toUpperCase()), M + 2, y);
      y += 6;
      layoutRows(rows).forEach((grp) => {
        if (grp.length > 1 || (grp.length === 1 && isShort(grp[0]))) {
          // linha com até 3 campos curtos lado a lado
          const colW = CW / 3;
          ensure(lh(8.5) + lh(10) + 3);
          grp.forEach((r, i) => {
            const x = M + i * colW;
            pdf.setTextColor(110); pdf.setFont("helvetica", "bold"); pdf.setFontSize(8.5);
            pdf.text(pdfSafe(r.label), x, y);
            pdf.setTextColor(30); pdf.setFont("helvetica", "normal"); pdf.setFontSize(10);
            pdf.text(pdfSafe(r.value), x + 2, y + lh(8.5));
          });
          y += lh(8.5) + lh(10) + 1.6;
          return;
        }
        const r = grp[0];
        const lab = lines(r.label, 8.5, CW, true);
        const val = lines(r.value, 10, CW - 2);
        ensure(lab.length * lh(8.5) + val.length * lh(10) + 2);
        pdf.setTextColor(110); pdf.setFont("helvetica", "bold"); pdf.setFontSize(8.5);
        lab.forEach((l) => { pdf.text(l, M, y); y += lh(8.5); });
        pdf.setTextColor(30); pdf.setFont("helvetica", "normal"); pdf.setFontSize(10);
        val.forEach((l) => {
          ensure(lh(10));
          pdf.text(l, M + 2, y); y += lh(10);
        });
        y += 1.6;
      });
      y += 3;
    };

    if (d.patientRows.length) block("Identificação", d.patientRows);
    d.sections.forEach((s) => block(s.title, s.rows));

    if (d.signature) {
      // assinatura: folga normal de 14 mm; se o espaço da página estiver curto, usa menos para não ir sozinha à página seguinte
      let room = H - M - y;
      if (room < 19) { pdf.addPage(); y = M; room = H - 2 * M; }
      y += room >= 27 ? 14 : 7;
      pdf.setDrawColor(60); pdf.setLineWidth(0.3);
      pdf.line(W / 2 - 40, y, W / 2 + 40, y);
      y += 4.5;
      pdf.setTextColor(30); pdf.setFont("helvetica", "normal"); pdf.setFontSize(10);
      pdf.text(pdfSafe(d.signature.nome || "Fisioterapeuta"), W / 2, y, { align: "center" });
      if (d.signature.registro) {
        y += 4.5; pdf.setFontSize(9); pdf.setTextColor(100);
        pdf.text(pdfSafe(`CREFITO: ${d.signature.registro}`), W / 2, y, { align: "center" });
      }
    }
  });
  return pdf.output("blob");
}

async function makeDOCX(docs: DocModel[]): Promise<Blob> {
  const D = await import("docx");
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, ImageRun, BorderStyle, ShadingType } = D;
  const [r, g, b] = accentRGB();
  const hex = [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("");
  const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const noBorders = { top: none, bottom: none, left: none, right: none };

  const sections = docs.map((d) => {
    const children: (InstanceType<typeof Paragraph> | InstanceType<typeof Table>)[] = [];
    const headerParas = d.header.map((h, i) =>
      new Paragraph({ children: [new TextRun({ text: h, bold: i === 0, size: i === 0 ? 28 : 18, color: i === 0 ? "1E1E1E" : "666666" })] })
    );
    if (d.photo) {
      children.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: { ...noBorders, insideHorizontal: none, insideVertical: none },
        rows: [new TableRow({ children: [
          new TableCell({ width: { size: 80, type: WidthType.PERCENTAGE }, borders: noBorders, children: headerParas.length ? headerParas : [new Paragraph("")] }),
          new TableCell({ width: { size: 20, type: WidthType.PERCENTAGE }, borders: noBorders, children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new ImageRun({ type: "jpg", data: dataUrlToBytes(d.photo), transformation: { width: 76, height: 95 } })] })] }),
        ] })],
      }));
    } else children.push(...headerParas);

    children.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: hex, space: 4 } }, children: [] }));
    children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 240 }, children: [new TextRun({ text: d.title, bold: true, size: 28 })] }));
    children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: d.dateLine, size: 18, color: "666666" })] }));

    const block = (title: string, rows: { label: string; value: string }[]) => {
      children.push(new Paragraph({
        spacing: { before: 200, after: 80 },
        shading: { type: ShadingType.CLEAR, fill: hex, color: "auto" },
        children: [new TextRun({ text: " " + title.toUpperCase(), bold: true, size: 20, color: "FFFFFF" })],
      }));
      layoutRows(rows).forEach((grp) => {
        if (isShort(grp[0])) {
          // até 3 campos curtos lado a lado (tabela sem bordas)
          children.push(new Table({
            width: { size: 100, type: WidthType.PERCENTAGE }, columnWidths: [3000, 3000, 3000],
            borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none },
            rows: [new TableRow({ children: [0, 1, 2].map((i) => {
              const r = grp[i];
              return new TableCell({
                width: { size: 33, type: WidthType.PERCENTAGE }, borders: noBorders,
                margins: { left: 0, right: 60 },
                children: r ? [
                  new Paragraph({ spacing: { before: 60 }, children: [new TextRun({ text: r.label, bold: true, size: 17, color: "666666" })] }),
                  new Paragraph({ indent: { left: 120 }, children: [new TextRun({ text: r.value, size: 21 })] }),
                ] : [new Paragraph({ children: [] })],
              });
            }) })],
          }));
          return;
        }
        const row = grp[0];
        children.push(new Paragraph({ spacing: { before: 60 }, children: [new TextRun({ text: row.label, bold: true, size: 17, color: "666666" })] }));
        row.value.split("\n").forEach((ln) =>
          children.push(new Paragraph({ indent: { left: 120 }, children: [new TextRun({ text: ln, size: 21 })] }))
        );
      });
    };
    if (d.patientRows.length) block("Identificação", d.patientRows);
    d.sections.forEach((s) => block(s.title, s.rows));
    if (d.signature) {
      children.push(new Paragraph({ spacing: { before: 700 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: "______________________________" })] }));
      children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: d.signature.nome || "Fisioterapeuta", size: 21 })] }));
      if (d.signature.registro)
        children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `CREFITO: ${d.signature.registro}`, size: 18, color: "666666" })] }));
    }
    return { properties: { page: { margin: { top: 900, bottom: 900, left: 1000, right: 1000 } } }, children };
  });
  return Packer.toBlob(new Document({ styles: { default: { document: { run: { font: "Arial" } } } }, sections }));
}

async function makeXLSX(docs: DocModel[]): Promise<Blob> {
  const writeXlsxFile = (await import("write-excel-file")).default;
  const used = new Set<string>();
  const names = docs.map((d) => {
    let n = d.sheetName, k = 2;
    while (used.has(n)) n = `${d.sheetName.slice(0, 28)} ${k++}`;
    used.add(n);
    return n;
  });
  const hdr = { fontWeight: "bold" as const };
  const sheets = docs.map((d) => {
    const rows: any[][] = [];
    d.header.forEach((h, i) => rows.push([{ value: h, fontWeight: i === 0 ? "bold" : undefined }, null]));
    rows.push([{ value: d.title, fontWeight: "bold" }, { value: d.dateLine }], []);
    const block = (t: string, rs: { label: string; value: string }[]) => {
      rows.push([{ value: t.toUpperCase(), ...hdr }, null]);
      rs.forEach((r) => rows.push([{ value: r.label, ...hdr }, { value: r.value, wrap: true }]));
      rows.push([]);
    };
    if (d.patientRows.length) block("Identificação", d.patientRows);
    d.sections.forEach((s) => block(s.title, s.rows));
    if (d.signature) rows.push([{ value: "Fisioterapeuta", ...hdr }, { value: [d.signature.nome, d.signature.registro && `CREFITO ${d.signature.registro}`].filter(Boolean).join(" – ") }]);
    return rows;
  });
  const blob: unknown = await (writeXlsxFile as any)(sheets, {
    sheets: names,
    columns: docs.map(() => [{ width: 32 }, { width: 80 }]),
  } as any);
  return blob as Blob;
}

/** Recorta a foto ao centro na proporção largura/altura pedida (evita esticar fotos de câmera/galeria). */
async function cropPhoto(dataUrl: string, ratio: number): Promise<string> {
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = dataUrl; });
    let sw = img.width, sh = img.height;
    if (sw / sh > ratio) sw = Math.round(sh * ratio); else sh = Math.round(sw / ratio);
    const c = document.createElement("canvas");
    c.width = sw; c.height = sh;
    c.getContext("2d")!.drawImage(img, Math.round((img.width - sw) / 2), Math.round((img.height - sh) / 2), sw, sh, 0, 0, sw, sh);
    return c.toDataURL("image/jpeg", 0.85);
  } catch { return dataUrl; }
}

export async function buildFile(format: ExportFormat, input: DocModel[]): Promise<Blob> {
  const docs = format === "pdf" || format === "docx"
    ? await Promise.all(input.map(async (d) => (d.photo ? { ...d, photo: await cropPhoto(d.photo, 4 / 5) } : d)))
    : input;
  switch (format) {
    case "pdf": return makePDF(docs);
    case "docx": return makeDOCX(docs);
    case "xlsx": return makeXLSX(docs);
    default: return new Blob(["\uFEFF" + toText(docs)], { type: "text/plain;charset=utf-8" });
  }
}

const blobToBase64 = (blob: Blob) =>
  new Promise<string>((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res((fr.result as string).split(",")[1]);
    fr.onerror = rej;
    fr.readAsDataURL(blob);
  });

export const safeFileName = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 100) || "documento";

/** Salva/compartilha o arquivo: no Android abre o menu "Compartilhar" (WhatsApp, e-mail, Drive…). */
export async function deliver(blob: Blob, fileName: string, title: string): Promise<void> {
  const { Capacitor } = await import("@capacitor/core");
  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory } = await import("@capacitor/filesystem");
    const { Share } = await import("@capacitor/share");
    const written = await Filesystem.writeFile({ path: fileName, data: await blobToBase64(blob), directory: Directory.Cache });
    await Share.share({ title, files: [written.uri], dialogTitle: "Enviar para…" });
    return;
  }
  const file = new File([blob], fileName, { type: blob.type });
  if ((navigator as any).canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return; } catch (e: any) { if (e?.name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
