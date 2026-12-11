export type ExportColumn = {
  key: string;
  label: string;
};

function triggerDownload(blob: Blob, filename: string) {
  if (typeof window === "undefined") return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function safeFileSlug(value: string) {
  return String(value || "report")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase()
    .slice(0, 64);
}

function csvCell(value: unknown) {
  const text = value == null ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function xmlEscape(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function downloadTableCsv(
  fileBaseName: string,
  columns: ExportColumn[],
  rows: Record<string, unknown>[],
  meta: Array<[string, string]> = [],
) {
  const lines: string[] = [];
  meta.forEach(([k, v]) => lines.push([csvCell(k), csvCell(v)].join(",")));
  if (meta.length) lines.push("");
  lines.push(columns.map((c) => csvCell(c.label)).join(","));
  rows.forEach((row) => {
    lines.push(columns.map((c) => csvCell(row[c.key] ?? "")).join(","));
  });
  const blob = new Blob([`\ufeff${lines.join("\r\n")}`], { type: "text/csv;charset=utf-8;" });
  triggerDownload(blob, `${safeFileSlug(fileBaseName)}.csv`);
}

function buildWorksheetXml(
  sheetName: string,
  columns: ExportColumn[],
  rows: Record<string, unknown>[],
  meta: Array<[string, string]> = [],
) {
  const makeCell = (value: unknown) => {
    const isNum = typeof value === "number" && Number.isFinite(value);
    return `<Cell><Data ss:Type="${isNum ? "Number" : "String"}">${xmlEscape(value ?? "")}</Data></Cell>`;
  };
  const xmlRows: string[] = [];
  meta.forEach(([k, v]) => xmlRows.push(`<Row>${makeCell(k)}${makeCell(v)}</Row>`));
  if (meta.length) xmlRows.push("<Row/>");
  xmlRows.push(
    `<Row>${columns.map((c) => `<Cell><Data ss:Type="String">${xmlEscape(c.label)}</Data></Cell>`).join("")}</Row>`,
  );
  rows.forEach((row) => {
    xmlRows.push(`<Row>${columns.map((c) => makeCell(row[c.key] ?? "")).join("")}</Row>`);
  });

  const cleanSheetName = (sheetName || "Report").replace(/[:\\/?*\[\]]/g, " ").slice(0, 28) || "Report";
  return `<Worksheet ss:Name="${xmlEscape(cleanSheetName)}"><Table>${xmlRows.join("")}</Table></Worksheet>`;
}

export function downloadTableExcel(
  fileBaseName: string,
  sheetName: string,
  columns: ExportColumn[],
  rows: Record<string, unknown>[],
  meta: Array<[string, string]> = [],
) {
  downloadMultiSheetExcel(fileBaseName, [{ sheetName, columns, rows, meta }]);
}

export function downloadMultiSheetExcel(
  fileBaseName: string,
  sheets: Array<{
    sheetName: string;
    columns: ExportColumn[];
    rows: Record<string, unknown>[];
    meta?: Array<[string, string]>;
  }>,
) {
  const worksheets = sheets
    .map((s) => buildWorksheetXml(s.sheetName, s.columns, s.rows, s.meta ?? []))
    .join("");
  const xml = `<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
${worksheets}
</Workbook>`;

  triggerDownload(
    new Blob([xml], { type: "application/vnd.ms-excel;charset=utf-8" }),
    `${safeFileSlug(fileBaseName)}.xls`,
  );
}

export async function downloadTablePdf(
  fileBaseName: string,
  title: string,
  subtitle: string,
  columns: ExportColumn[],
  rows: Record<string, unknown>[],
  meta: Array<[string, string]> = [],
) {
  // Load jsPDF only when a PDF is requested — keeps route chunks small (avoids ChunkLoadError).
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: columns.length > 5 ? "landscape" : "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const usable = pageWidth - margin * 2;
  let y = 16;

  doc.setFillColor(229, 122, 31);
  doc.rect(0, 0, pageWidth, 4, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(28, 25, 23);
  doc.text(title, margin, y);
  y += 5.5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 95, 88);
  const subLines = doc.splitTextToSize(subtitle, usable);
  doc.text(subLines, margin, y);
  y += subLines.length * 4 + 2;

  if (meta.length) {
    meta.forEach(([k, v]) => {
      if (y > pageHeight - 20) {
        doc.addPage();
        y = 14;
      }
      doc.setFont("helvetica", "bold");
      doc.text(`${k}:`, margin, y);
      doc.setFont("helvetica", "normal");
      const valLines = doc.splitTextToSize(String(v || "—"), usable - 38);
      doc.text(valLines, margin + 38, y);
      y += valLines.length * 3.8 + 1;
    });
    y += 3;
  }

  const colCount = Math.max(1, columns.length);
  const colWidth = usable / colCount;

  const drawHeader = () => {
    doc.setFillColor(246, 243, 237);
    doc.rect(margin, y - 4, usable, 7, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(28, 25, 23);
    columns.forEach((col, i) => {
      const label = doc.splitTextToSize(col.label, colWidth - 2)[0] || col.label;
      doc.text(label, margin + i * colWidth + 1, y);
    });
    y += 5;
  };

  drawHeader();

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  rows.forEach((row, idx) => {
    const cellLines = columns.map((c) => {
      const raw = row[c.key] == null || row[c.key] === "" ? "—" : String(row[c.key]);
      return doc.splitTextToSize(raw, colWidth - 2.5).slice(0, 3);
    });
    const maxLines = Math.max(1, ...cellLines.map((l) => l.length));
    const rowH = maxLines * 3.5 + 3;

    if (y + rowH > pageHeight - 14) {
      doc.addPage();
      y = 14;
      drawHeader();
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
    }

    if (idx % 2 === 1) {
      doc.setFillColor(252, 250, 247);
      doc.rect(margin, y - 3.2, usable, rowH, "F");
    }

    doc.setTextColor(40, 36, 33);
    cellLines.forEach((lines, i) => {
      doc.text(lines, margin + i * colWidth + 1, y);
    });
    y += rowH;
  });

  if (rows.length === 0) {
    doc.setTextColor(120, 113, 108);
    doc.text("No records match the currently selected filters.", margin, y + 4);
  }

  doc.save(`${safeFileSlug(fileBaseName)}.pdf`);
}
