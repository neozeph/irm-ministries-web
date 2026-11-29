export interface ExportSheet {
  title: string;
  subtitle?: string;
  filename: string;
  headers: string[];
  rows: (string | number)[][];
  summary?: string[];
  tableTitle?: string;
  charts?: {
    title: string;
    data: { label: string; value: number }[];
    money?: boolean;
  }[];
}
export function csvText(sheet: ExportSheet) {
  const cell = (value: string | number) => {
    let s = String(value);
    if (/^[\s]*[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  return (
    "\uFEFF" +
    [sheet.headers, ...sheet.rows]
      .map((row) => row.map(cell).join(","))
      .join("\r\n") +
    "\r\n"
  );
}
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
let font: Promise<string> | undefined;
async function localFont() {
  if (!font)
    font = fetch("/fonts/google-sans-flex-medium-pdf.ttf")
      .then((r) => {
        if (!r.ok) throw new Error("PDF font unavailable");
        return r.arrayBuffer();
      })
      .then((buffer) => {
        let binary = "";
        for (const b of new Uint8Array(buffer))
          binary += String.fromCharCode(b);
        return btoa(binary);
      })
      .catch((e) => {
        font = undefined;
        throw e;
      });
  return font;
}
export async function makePdf(sheet: ExportSheet, fontData?: string) {
  const [{ jsPDF }, data] = await Promise.all([
    import("jspdf"),
    fontData ? Promise.resolve(fontData) : localFont(),
  ]);
  const doc = new jsPDF({
    orientation: sheet.headers.length > 5 ? "landscape" : "portrait",
    compress: true,
  });
  doc.addFileToVFS("GoogleSansFlex.ttf", data);
  doc.addFont("GoogleSansFlex.ttf", "GoogleSansFlex", "normal");
  doc.setFont("GoogleSansFlex");
  const width = doc.internal.pageSize.getWidth(),
    height = doc.internal.pageSize.getHeight();
  let y = 20;
  const line = (text: string, size = 10) => {
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(text.replace(/₱/g, "PHP "), width - 32);
    for (const l of lines) {
      if (y > height - 16) {
        doc.addPage();
        y = 18;
      }
      doc.text(l, 16, y);
      y += size * 0.45 + 2;
    }
  };
  doc.setTextColor(35, 65, 47);
  line(sheet.title, 18);
  doc.setTextColor(40, 45, 40);
  if (sheet.subtitle) line(sheet.subtitle);
  for (const s of sheet.summary ?? []) line(s);
  y += 5;
  for (const chart of sheet.charts ?? []) {
    if (y > height - 55) {
      doc.addPage();
      y = 18;
    }
    line(chart.title, 12);
    const max = Math.max(1, ...chart.data.map((d) => d.value));
    for (const d of chart.data) {
      if (y > height - 20) {
        doc.addPage();
        y = 18;
      }
      doc.setFontSize(9);
      doc.text(d.label, 16, y);
      doc.setFillColor(58, 100, 72);
      doc.rect(70, y - 3, Math.max(0, ((width - 135) * d.value) / max), 3, "F");
      doc.text(
        chart.money ? `PHP ${d.value.toFixed(2)}` : String(d.value),
        width - 52,
        y,
      );
      y += 7;
    }
    y += 6;
  }
  if (sheet.headers.length) {
  const col = (width - 32) / sheet.headers.length;
  if (sheet.tableTitle) line(sheet.tableTitle, 12);
  const header = () => {
    if (y > height - 25) {
      doc.addPage();
      y = 18;
    }
    doc.setFontSize(9);
    doc.setFillColor(235, 239, 231);
    doc.rect(16, y - 5, width - 32, 10, "F");
    sheet.headers.forEach((s, i) =>
      doc.text(doc.splitTextToSize(s, col - 4), 18 + i * col, y),
    );
    y += 12;
  };
  header();
  for (const row of sheet.rows) {
    doc.setFontSize(9);
    const cells = row.map(
      (v) =>
        doc.splitTextToSize(
          String(v).replace(/₱/g, "PHP "),
          col - 4,
        ) as string[],
    );
    let maxLines = Math.max(1, ...cells.map((c) => c.length));
    let offset = 0;
    while (offset < maxLines) {
      const available = Math.floor((height - 20 - y) / 4.5);
      if (available < 1) {
        doc.addPage();
        y = 18;
        header();
        continue;
      }
      const count = Math.min(available, maxLines - offset);
      cells.forEach((lines, i) =>
        doc.text(lines.slice(offset, offset + count), 18 + i * col, y),
      );
      y += count * 4.5 + 5;
      offset += count;
    }
  }
  }
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.text(`${p} / ${pages}`, width - 25, height - 8);
  }
  return doc.output("blob");
}
export async function exportSheet(
  sheet: ExportSheet,
  format: "csv" | "pdf",
  allowed: () => boolean = () => true,
) {
  if (!allowed()) return;
  const blob =
    format === "csv"
      ? new Blob([csvText(sheet)], { type: "text/csv;charset=utf-8" })
      : await makePdf(sheet);
  if (allowed()) downloadBlob(blob, `${sheet.filename}.${format}`);
}
