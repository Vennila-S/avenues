import { WORKSPACE_BY_KEY } from "@/lib/workspaces";
import { resetMockStore } from "@/lib/mockData";

const DEMO_SESSION_KEY = "avenues.demo_session";

/** Build a local demo user for role-based workspace access (no Base44 token required). */
export function buildDemoUser({ role, email, password }) {
  const workspace = WORKSPACE_BY_KEY[role] ? role : "student";
  const label = WORKSPACE_BY_KEY[workspace]?.label || "Student";
  const trimmedEmail = String(email || "").trim() || `${workspace}@demo.avenues.local`;

  return {
    id: `demo-${workspace}`,
    email: trimmedEmail,
    full_name: `${label} user`,
    // App admins can switch workspaces in the shell; keep that for admin roles.
    role: workspace === "admin" || workspace === "super_admin" ? "admin" : workspace,
    workspace,
    data: {
      workspace,
      demo: true,
      // Password is accepted but never verified in demo mode.
      password_hint: password ? "provided" : "empty",
    },
  };
}

/**
 * Rebuild the mock store so counsellor caseloads and student self-views
 * match the email used on the sign-in form.
 */
export function prepareDemoDataForUser(user) {
  if (!user?.workspace) {
    resetMockStore();
    return user;
  }

  if (user.workspace === "counsellor" || user.workspace === "admin" || user.workspace === "super_admin") {
    resetMockStore({ counsellorEmail: user.email });
    return user;
  }

  if (user.workspace === "student") {
    const store = resetMockStore();
    const first = store.Student?.[0];
    if (first) {
      first.email = user.email;
      first.full_name = user.full_name || first.full_name;
    }
    return user;
  }

  resetMockStore();
  return user;
}

export function readDemoSession() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const user = JSON.parse(raw);
    if (!user?.workspace || !WORKSPACE_BY_KEY[user.workspace]) return null;
    return user;
  } catch {
    return null;
  }
}

export function writeDemoSession(user) {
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
