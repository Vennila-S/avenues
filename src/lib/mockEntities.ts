import { getMockStore, persistMockStore } from "@/lib/mockData";
import { hasDemoSession } from "@/lib/demoAuth";

function sortItems(items, sort) {
  if (!sort) return items;
  const desc = String(sort).startsWith("-");
  const key = desc ? String(sort).slice(1) : String(sort);
  return [...items].sort((a, b) => {
    const left = a?.[key] ?? "";
    const right = b?.[key] ?? "";
    const cmp = String(left).localeCompare(String(right), undefined, { numeric: true });
    return desc ? -cmp : cmp;
  });
}

function matchesFilter(row, filter = {}) {
  return Object.entries(filter).every(([key, value]) => {
    if (value === undefined || value === null || value === "") return true;
    return String(row?.[key] ?? "") === String(value);
  });
}

function ensureCollection(store, name) {
  if (!store[name]) store[name] = [];
  return store[name];
}

function createEntityApi(name) {
  return {
    async list(opts = {}) {
      const store = getMockStore();
      const rows = ensureCollection(store, name);
      const sorted = sortItems(rows, opts.sort);
      const limit = opts.limit || sorted.length;
      return sorted.slice(0, limit);
    },

    async filter(filter = {}, opts = {}) {
      const store = getMockStore();
      const rows = ensureCollection(store, name).filter((row) => matchesFilter(row, filter));
      const sorted = sortItems(rows, opts.sort);
      const limit = opts.limit || sorted.length;
      return sorted.slice(0, limit);
    },

    async get(id) {
      const store = getMockStore();
      const rows = ensureCollection(store, name);
      const found = rows.find((row) => row.id === id || row.student_ref === id || row.request_ref === id || row.group_ref === id);
      if (!found) throw Object.assign(new Error(`${name} not found`), { status: 404 });
      return found;
    },

    async count(filter = {}) {
      const store = getMockStore();
      return ensureCollection(store, name).filter((row) => matchesFilter(row, filter)).length;
    },

    async create(payload = {}) {
      const store = getMockStore();
      const rows = ensureCollection(store, name);
      const record = {
        id: `${name.toLowerCase()}-${Date.now().toString(36)}`,
        created_date: new Date().toISOString(),
        updated_date: new Date().toISOString(),
        ...payload,
      };
      rows.unshift(record);
      persistMockStore(store);
      return record;
    },

    async update(id, patch = {}) {
      const store = getMockStore();
      const rows = ensureCollection(store, name);
      const index = rows.findIndex((row) => row.id === id);
      if (index < 0) throw Object.assign(new Error(`${name} not found`), { status: 404 });
      rows[index] = { ...rows[index], ...patch, updated_date: new Date().toISOString() };
      persistMockStore(store);
      return rows[index];
    },

    async bulkCreate(items = []) {
      const created = [];
      for (const item of items) created.push(await this.create(item));
      return created;
    },
  };
}

const ENTITY_NAMES = [
  "Student",
  "Assessment",
  "CounsellingGroup",
  "ProfilingGroup",
  "CounsellingRequest",
  "GuidanceRecord",
  "FollowUp",
  "MentorshipEvent",
  "GroupParticipant",
  "SupportTicket",
  "Session",
  "Pathway",
  "Programme",
  "User",
  "ClientReportLog",
  "StudentCorrection",
  "BulkUploadBatch",
  "AdminTask",
  "AdminReportLog",
];

export const mockEntities = Object.fromEntries(ENTITY_NAMES.map((name) => [name, createEntityApi(name)]));

/** Prefer mock entities for demo login or when no Base44 token is present. */
export function shouldUseMockData(base44Client) {
  if (typeof window === "undefined") return true;
  if (hasDemoSession()) return true;
  try {
    return !base44Client?.auth?.hasToken?.();
  } catch {
    return true;
  }
}
