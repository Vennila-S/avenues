import {
  Building2,
  CalendarClock,
  ClipboardCheck,
  Compass,
  Crown,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import type { WorkspaceKey } from "@/types/avenues";

export type WorkspaceDef = {
  key: WorkspaceKey;
  label: string;
  path: string;
  icon: LucideIcon;
  blurb: string;
};

export const WORKSPACES: WorkspaceDef[] = [
  { key: "student", label: "Student", path: "/student", icon: GraduationCap, blurb: "Your pathway" },
  { key: "me", label: "M&E", path: "/me", icon: ClipboardCheck, blurb: "Verification & uploads" },
  { key: "counsellor", label: "Counsellor", path: "/counsellor", icon: HeartHandshake, blurb: "Caseload & sessions" },
  { key: "admin", label: "Admin", path: "/admin", icon: ShieldCheck, blurb: "Students & programmes" },
  { key: "super_admin", label: "Super Admin", path: "/super-admin", icon: Crown, blurb: "Access & catalogue" },
  { key: "client", label: "Client", path: "/client", icon: Building2, blurb: "Programme monitoring" },
];

export const WORKSPACE_BY_KEY: Record<string, WorkspaceDef> = Object.fromEntries(WORKSPACES.map((w) => [w.key, w]));

// The role chosen on the sign-in screen, remembered on this device so the
// session opens that workspace even before the account's profile write lands.
const ROLE_STORAGE_KEY = "avenues.workspace";

export function storedWorkspace() {
  if (typeof window === "undefined") return null;
  try {
    const key = window.localStorage.getItem(ROLE_STORAGE_KEY);
    return key && WORKSPACE_BY_KEY[key] ? key : null;
  } catch {
    return null;
  }
}

export function setStoredWorkspace(key) {
  if (typeof window === "undefined" || !WORKSPACE_BY_KEY[key]) return;
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, key);
  } catch {
    // Private browsing with storage disabled: the account's own workspace applies.
  }
}

// The workspace an account opens: the role chosen at sign-in, else the one
// assigned to the account, else Student for everyone, Admin for app admins.
export function workspaceOf(user) {
  const stored = storedWorkspace();
  if (stored) return stored;
  const key = user?.workspace ?? user?.data?.workspace;
  if (key && WORKSPACE_BY_KEY[key]) return key;
  return user?.role === "admin" ? "admin" : "student";
}

export function homePathFor(user) {
  return WORKSPACE_BY_KEY[workspaceOf(user)]?.path || "/student";
}

// App admins can move between every workspace; everyone else sees their own.
export function navFor(user) {
  if (user?.role === "admin") return WORKSPACES;
  const mine = workspaceOf(user);
  return WORKSPACES.filter((workspace) => workspace.key === mine);
}

// Sidebar contents per workspace: a subtitle under the brand and labelled groups.
// Items with `to` are routes; items with `anchor` jump to a section of the workspace page.
export const WORKSPACE_NAV = {
  student: {
    subtitle: "Student workspace",
    groups: [
      {
        label: "Pathway",
        items: [
          { label: "Dashboard", icon: LayoutDashboard, anchor: "dashboard" },
          { label: "My assessments", icon: Sparkles, anchor: "assessments" },
          { label: "My sessions", icon: CalendarClock, anchor: "sessions" },
          { label: "Pathways", icon: Compass, anchor: "pathways" },
        ],
      },
    ],
  },
  me: {
    subtitle: "Monitoring & evaluation",
    groups: [
      {
        label: "Registration & verification",
        items: [
          { label: "Overview", icon: LayoutDashboard, to: "/me" },
          { label: "Verification queue", icon: ClipboardCheck, to: "/me/verification" },
        ],
      },
    ],
  },
  counsellor: {
    subtitle: "Counsellor workspace",
    groups: [{ label: "Counselling", items: [{ label: "Dashboard", icon: HeartHandshake, to: "/counsellor" }] }],
  },
  admin: {
    subtitle: "Admin workspace",
    groups: [{ label: "Administration", items: [{ label: "Dashboard", icon: ShieldCheck, to: "/admin" }] }],
  },
  super_admin: {
    subtitle: "Super admin",
    groups: [{ label: "Governance", items: [{ label: "Dashboard", icon: Crown, to: "/super-admin" }] }],
  },
  client: {
    subtitle: "Client workspace",
    groups: [{ label: "Programme", items: [{ label: "Outcomes", icon: Building2, to: "/client" }] }],
  },
};

export function workspaceSubtitle(user) {
  return WORKSPACE_NAV[workspaceOf(user)]?.subtitle || "Workspace";
}

export function navGroupsFor(user) {
  const mine = workspaceOf(user);
  const groups = (WORKSPACE_NAV[mine]?.groups || []).map((group) => ({ ...group, items: [...group.items] }));
  if (user?.role === "admin") {
    const others = WORKSPACES.filter((workspace) => workspace.key !== mine);
    if (others.length) {
      groups.push({
        label: "Workspaces",
        items: others.map((workspace) => ({ label: workspace.label, icon: workspace.icon, to: workspace.path })),
      });
    }
  }
  return groups;
}