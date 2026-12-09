import {
  Building2,
  CalendarClock,
  Banknote,
  BookOpen,
  ClipboardCheck,
  Compass,
  Crown,
  Database,
  FileClock,
  FileText,
  FileUp,
  FolderOpen,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  Landmark,
  ListChecks,
  Settings2,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  UserRound,
  Users,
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
  { key: "me", label: "M&E", path: "/me", icon: ClipboardCheck, blurb: "Registration & verification" },
  { key: "counsellor", label: "Counsellor", path: "/counsellor", icon: HeartHandshake, blurb: "Caseload & sessions" },
  { key: "admin", label: "Admin", path: "/admin", icon: ShieldCheck, blurb: "Students & programmes" },
  { key: "super_admin", label: "Super Admin", path: "/super-admin", icon: Crown, blurb: "Governance & oversight" },
  { key: "client", label: "Client", path: "/client", icon: Building2, blurb: "Programme monitoring" },
];

export const WORKSPACE_BY_KEY: Record<string, WorkspaceDef> = Object.fromEntries(WORKSPACES.map((w) => [w.key, w]));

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

export function setStoredWorkspace(key: string) {
  if (typeof window === "undefined" || !WORKSPACE_BY_KEY[key]) return;
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, key);
  } catch {
    // Ignore storage errors
  }
}

export function workspaceOf(user: any): WorkspaceKey {
  const key = user?.workspace ?? user?.data?.workspace;
  if (key && WORKSPACE_BY_KEY[key]) return key;
  const stored = storedWorkspace();
  if (stored && WORKSPACE_BY_KEY[stored]) return stored as WorkspaceKey;
  return user?.role === "admin" ? "admin" : "student";
}

export function homePathFor(user: any) {
  return WORKSPACE_BY_KEY[workspaceOf(user)]?.path || "/student";
}

export function navFor(user: any) {
  if (user?.role === "admin") return WORKSPACES;
  const mine = workspaceOf(user);
  return WORKSPACES.filter((workspace) => workspace.key === mine);
}

export const WORKSPACE_NAV = {
  student: {
    subtitle: "Student workspace",
    groups: [
      {
        label: "My journey",
        items: [
          { label: "Dashboard", icon: LayoutDashboard, to: "/student", exact: true },
          { label: "My profile & settings", icon: UserRound, to: "/student/profile" },
          { label: "Assessments", icon: Sparkles, to: "/student/assessments" },
          { label: "My reports", icon: FileText, to: "/student/reports" },
          { label: "Counselling", icon: CalendarClock, to: "/student/counselling" },
          { label: "Notifications", icon: ShieldCheck, to: "/student/notifications" },
        ],
      },
      {
        label: "Explore & simulate",
        items: [
          { label: "Career library", icon: Compass, to: "/student/careers" },
          { label: "Career simulation", icon: Sparkles, to: "/student/simulation" },
          { label: "College library", icon: Landmark, to: "/student/colleges" },
          { label: "Entrance exams", icon: ListChecks, to: "/student/exams" },
          { label: "Scholarships", icon: Banknote, to: "/student/scholarships" },
          { label: "Skills & resources", icon: BookOpen, to: "/student/resources" },
        ],
      },
    ],
  },
  me: {
    subtitle: "Monitoring & evaluation",
    groups: [
      {
        label: "Verification",
        items: [
          { label: "Dashboard", icon: LayoutDashboard, to: "/me", exact: true },
          { label: "Registration queue", icon: ClipboardCheck, to: "/me/queue" },
          { label: "Retake approvals", icon: Sparkles, to: "/me/retakes" },
          { label: "Bulk upload & quality", icon: FileUp, to: "/me/uploads" },
          { label: "Coverage & reports", icon: Database, to: "/me/coverage" },
          { label: "Review history", icon: FileClock, to: "/me/activity" },
        ],
      },
    ],
  },
  counsellor: {
    subtitle: "Counsellor workspace",
    groups: [{ label: "Counselling", items: [{ label: "Dashboard", icon: HeartHandshake, to: "/counsellor", exact: true }] }],
  },
  admin: {
    subtitle: "Admin workspace",
    groups: [{ label: "Administration", items: [{ label: "Dashboard", icon: ShieldCheck, to: "/admin", exact: true }] }],
  },
  super_admin: {
    subtitle: "Super admin",
    groups: [
      {
        label: "Governance & control",
        items: [
          { label: "Dashboard", icon: LayoutDashboard, to: "/super-admin", exact: true },
          { label: "User accounts", icon: Users, to: "/super-admin/accounts" },
          { label: "Roles & permissions", icon: ShieldCheck, to: "/super-admin/permissions" },
          { label: "Assignments & modules", icon: GraduationCap, to: "/super-admin/assignments" },
          { label: "Content & questions", icon: BookOpen, to: "/super-admin/content" },
          { label: "Master data", icon: Database, to: "/super-admin/master" },
          { label: "Programme settings", icon: Settings2, to: "/super-admin/settings" },
          { label: "Audit trail", icon: FileClock, to: "/super-admin/audit" },
        ],
      },
      {
        label: "Admin operations (inherited)",
        items: [
          { label: "Student records", icon: Users, to: "/super-admin/ops/students" },
          { label: "Bulk uploads", icon: UploadCloud, to: "/super-admin/ops/uploads" },
          { label: "Verification progress", icon: ClipboardCheck, to: "/super-admin/ops/registration" },
          { label: "Permitted records", icon: FolderOpen, to: "/super-admin/ops/records" },
          { label: "Reports & downloads", icon: FileText, to: "/super-admin/ops/reports" },
        ],
      },
    ],
  },
  client: {
    subtitle: "Client workspace",
    groups: [{ label: "Programme", items: [{ label: "Outcomes", icon: Building2, to: "/client", exact: true }] }],
  },
};

export function workspaceSubtitle(user: any) {
  return WORKSPACE_NAV[workspaceOf(user)]?.subtitle || "Workspace";
}

export function navGroupsFor(user: any) {
  const mine = workspaceOf(user);
  const groups = (WORKSPACE_NAV[mine]?.groups || []).map((group) => ({ ...group, items: [...group.items] }));
  if (user?.role === "admin" && mine === "admin") {
    const others = WORKSPACES.filter((workspace) => workspace.key !== mine && workspace.key !== "super_admin");
    if (others.length) {
      groups.push({
        label: "Workspaces",
        items: others.map((workspace) => ({ label: workspace.label, icon: workspace.icon, to: workspace.path })),
      });
    }
  }
  return groups;
}
