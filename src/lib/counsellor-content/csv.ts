import { CONTENT_KIND_META } from "./fields";
import { getSeedMockRows } from "./mockData";
import { makeRowId } from "./storage";
import type { ContentRow, CounsellorContentKind } from "./types";

function escapeCsv(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadContentTemplate(kind: CounsellorContentKind) {
  const meta = CONTENT_KIND_META[kind];
  const headers = meta.fields.map((f) => f.excelHeader);
  const sample = getSeedMockRows(kind)[0];
  const row = meta.fields.map((f) => escapeCsv(sample?.[f.key] ?? ""));
  downloadText(`${meta.fileStem}-template.csv`, `${headers.join(",")}\n${row.join(",")}\n`);
}

export function exportCurrentContent(kind: CounsellorContentKind, rows: ContentRow[]) {
  const meta = CONTENT_KIND_META[kind];
  const headers = meta.fields.map((f) => f.excelHeader);
  const body = rows
    .map((row) => meta.fields.map((f) => escapeCsv(row[f.key] ?? "")).join(","))
    .join("\n");
  downloadText(`${meta.fileStem}-export.csv`, `${headers.join(",")}\n${body}\n`);
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export async function parseContentCsv(kind: CounsellorContentKind, file: File): Promise<ContentRow[]> {
  const meta = CONTENT_KIND_META[kind];
  const text = await file.text();
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const rows: ContentRow[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cells = parseCsvLine(lines[i]);
    const row: ContentRow = { id: makeRowId(kind, i) };
    let hasTitle = false;
    meta.fields.forEach((field) => {
      const idx = headers.findIndex(
        (h) =>
          h === field.excelHeader.toLowerCase() ||
          h === field.key.toLowerCase() ||
          h === field.label.toLowerCase(),
      );
      const value = idx >= 0 ? String(cells[idx] ?? "").trim() : "";
      row[field.key] = value;
      if (field.key === meta.titleKey && value) hasTitle = true;
    });
    if (hasTitle) rows.push(row);
  }
  return rows;
}
