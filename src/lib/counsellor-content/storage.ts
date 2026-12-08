import { getSeedMockRows } from "./mockData";
import type { ContentRow, CounsellorContentKind } from "./types";

const PREFIX = "avenues_counsellor_content_v1:";

function key(kind: CounsellorContentKind) {
  return `${PREFIX}${kind}`;
}

function readUploaded(kind: CounsellorContentKind): ContentRow[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key(kind));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function getContentRows(kind: CounsellorContentKind): ContentRow[] {
  const uploaded = readUploaded(kind);
  if (uploaded?.length) return uploaded;
  return getSeedMockRows(kind);
}

export function hasUploadedContent(kind: CounsellorContentKind) {
  return Boolean(readUploaded(kind)?.length);
}

export function saveUploadedContent(kind: CounsellorContentKind, rows: ContentRow[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key(kind), JSON.stringify(rows));
}

export function clearUploadedContent(kind: CounsellorContentKind) {
  if (typeof window === "undefined") return;
  localStorage.removeItem(key(kind));
}

export function makeRowId(kind: CounsellorContentKind, index: number) {
  return `${kind}-${Date.now()}-${index}`;
}
