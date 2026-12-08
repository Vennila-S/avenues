import { WORKSPACE_BY_KEY } from "@/lib/workspaces";
import { getMockStore, persistMockStore, resetMockStore } from "@/lib/mockData";
import type { DemoUser, WorkspaceKey } from "@/types/avenues";

const DEMO_SESSION_KEY = "avenues.demo_session";

export type StudentScenario = {
  key: string;
  badge: string;
  name: string;
  ref: string;
  email: string;
  summary: string;
};

export const STUDENT_DEMO_SCENARIOS: StudentScenario[] = [
  {
    key: "just_registered",
    badge: "Just registered",
    name: "Banri Khongwir",
    ref: "EKH-2026-001",
    email: "student@demo.avenues.local",
    summary: "Submitted into Registration Base · Pending M&E ID verification (tests & counselling locked)",
  },
  {
    key: "review_rejected",
    badge: "Returned by M&E",
    name: "Badashisha Wahlang",
    ref: "EKH-2026-009",
    email: "badashisha.wahlang@student.demo",
    summary: "Review returned for DOB correction · Tests & counselling locked until verified",
  },
  {
    key: "verified_ready_for_test",
    badge: "Verified · Test ready",
    name: "Phiralin Lyngkhoi",
    ref: "EKH-2026-011",
    email: "phiralin.lyngkhoi@student.demo",
    summary: "M&E verified into Programme Base · Assessment unlocked, counselling locked until test",
  },
  {
    key: "verified_test_taken",
    badge: "Verified + Test taken",
    name: "Larisa Nongrum",
    ref: "EKH-2026-004",
    email: "larisa.nongrum@student.demo",
    summary: "Assessment completed & PDF report ready · Ready to book 1-on-1 counselling",
  },
  {
    key: "full_journey",
    badge: "Full journey (1-on-1 + Group)",
    name: "Daphisha Lyngdoh",
    ref: "EKH-2026-002",
    email: "daphisha.lyngdoh@student.demo",
    summary: "Verified + Assessment + Group & 1-on-1 sessions attended + Shared Career Action Plan",
  },
];

type BuildDemoUserInput = {
  role: string;
  email?: string;
  fullName?: string;
  password?: string;
};

/** Build a local demo user for role-based workspace access (no Base44 token required). */
export function buildDemoUser({ role, email, fullName, password }: BuildDemoUserInput): DemoUser {
  const workspace = (WORKSPACE_BY_KEY[role] ? role : "student") as WorkspaceKey;
  const label = WORKSPACE_BY_KEY[workspace]?.label || "Student";
  const defaultEmail =
    workspace === "counsellor"
      ? "counsellor@demo.avenues.local"
      : `${workspace}@demo.avenues.local`;
  const trimmedEmail = String(email || "").trim() || defaultEmail;

  const defaultName =
    workspace === "student"
      ? "Banri Khongwir"
      : workspace === "me"
        ? "M&E Coordinator"
        : workspace === "counsellor"
          ? "Dr. Ibadahun Lyngdoh"
          : workspace === "admin"
            ? "Programme Administrator"
            : workspace === "super_admin"
              ? "Avenues Platform Lead"
              : "District Education Officer";

  return {
    id: `demo-${workspace}`,
    email: trimmedEmail,
    full_name: String(fullName || "").trim() || (email ? `${label} user` : defaultName),
    role: workspace === "admin" || workspace === "super_admin" ? "admin" : workspace,
    workspace,
    data: {
      workspace,
      demo: true,
      password_hint: password ? "provided" : "empty",
    },
  };
}

/**
 * Hydrate the persistent mock store without wiping cross-role demo progress.
 * Maps the active student/counsellor email only when signing in with a custom email
 * that does not already exist in the store.
 */
export function prepareDemoDataForUser(user: DemoUser | null | undefined) {
  const store = getMockStore();
  if (!user?.workspace) return user;

  if (user.workspace === "student" && user.email) {
    const emailLower = user.email.toLowerCase();
    const match = (store.Student || []).find(
      (row: { email?: string }) => String(row.email || "").toLowerCase() === emailLower,
    );
    if (!match && store.Student?.[0]) {
      const prevEmail = store.Student[0].email;
      store.Student[0].email = user.email;
      if (user.full_name && user.full_name !== "Student user") {
        store.Student[0].full_name = user.full_name;
      }
      (store.Assessment || []).forEach((item: { student_email?: string; student_id?: string }) => {
        if (item.student_id === store.Student[0].id || item.student_email === prevEmail) {
          item.student_email = user.email;
        }
      });
      (store.Session || []).forEach((item: { student_email?: string; student_id?: string }) => {
        if (item.student_id === store.Student[0].id || item.student_email === prevEmail) {
          item.student_email = user.email;
        }
      });
      (store.CounsellingRequest || []).forEach((item: { student_email?: string; student_id?: string }) => {
        if (item.student_id === store.Student[0].id || item.student_email === prevEmail) {
          item.student_email = user.email;
        }
      });
      (store.GuidanceRecord || []).forEach((item: { student_email?: string; student_ref?: string }) => {
        if (item.student_ref === store.Student[0].student_ref || item.student_email === prevEmail) {
          item.student_email = user.email;
        }
      });
      (store.FollowUp || []).forEach((item: { student_email?: string; student_ref?: string }) => {
        if (item.student_ref === store.Student[0].student_ref || item.student_email === prevEmail) {
          item.student_email = user.email;
        }
      });
      persistMockStore(store);
    }
  }

  return user;
}

export function resetAllDemoData() {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem("avenues.demo.verification");
    } catch {
      // ignore
    }
  }
  return resetMockStore();
}

export function readDemoSession(): DemoUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const user = JSON.parse(raw) as DemoUser;
    if (!user?.workspace || !WORKSPACE_BY_KEY[user.workspace]) return null;
    return user;
  } catch {
    return null;
  }
}

export function writeDemoSession(user: DemoUser) {
  if (typeof window === "undefined" || !user?.workspace) return;
  try {
    window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(user));
  } catch {
    // Private browsing: session only lasts for this page navigation.
  }
}

export function clearDemoSession() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function hasDemoSession() {
  return Boolean(readDemoSession());
}
