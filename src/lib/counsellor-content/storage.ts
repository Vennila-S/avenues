import { getSeedMockRows } from "./mockData";
import type { ContentRow, CounsellorContentKind } from "./types";

const PREFIX = "avenues_counsellor_content_v3:";

function key(kind: CounsellorContentKind) {
  return `${PREFIX}${kind}`;
}

function readUploaded(kind: CounsellorContentKind): ContentRow[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key(kind));
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function getContentRows(kind: CounsellorContentKind): ContentRow[] {
  const uploaded = readUploaded(kind);
  // Strict single-source-of-truth: once Super Admin / Admin uploads or edits a catalogue,
  // ONLY those uploaded/saved records (even if cleared to []) are shown across Student & Counsellor.
  if (uploaded !== null) return uploaded;
  return getSeedMockRows(kind);
}

export function hasUploadedContent(kind: CounsellorContentKind) {
  return readUploaded(kind) !== null;
}

export function saveUploadedContent(kind: CounsellorContentKind, rows: ContentRow[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key(kind), JSON.stringify(rows));
}

export function upsertContentRow(kind: CounsellorContentKind, row: ContentRow) {
  const current = [...getContentRows(kind)];
  const id = row.id || makeRowId(kind, current.length + 1);
  const nextRow = { ...row, id };
  const idx = current.findIndex((r) => r.id === id);
  if (idx >= 0) {
    current[idx] = nextRow;
  } else {
    current.unshift(nextRow);
  }
  saveUploadedContent(kind, current);
  return current;
}

export function deleteContentRow(kind: CounsellorContentKind, id: string) {
  const current = getContentRows(kind).filter((r) => r.id !== id);
  saveUploadedContent(kind, current);
  return current;
}

export function clearUploadedContent(kind: CounsellorContentKind) {
  if (typeof window === "undefined") return;
  localStorage.removeItem(key(kind));
}

export function makeRowId(kind: CounsellorContentKind, index: number) {
  return `${kind}-${Date.now()}-${index}`;
}
