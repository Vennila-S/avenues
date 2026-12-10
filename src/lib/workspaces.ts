import {
  BookMarked,
  Building2,
  CalendarClock,
  CalendarDays,
  Banknote,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  Compass,
  Crown,
  Database,
  FileCheck,
  FileClock,
  FileDown,
  FileText,
  FileUp,
  FolderOpen,
  Globe,
  Globe2,
  GraduationCap,
  HeartHandshake,
  Layers3,
  LayoutDashboard,
  Landmark,
  Library,
  ListChecks,
  MapPinned,
  Settings2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UploadCloud,
  UserPlus,
  UserRound,
  Users,
  UsersRound,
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
  const mine = workspaceOf(user);
  return WORKSPACES.filter((workspace) => workspace.key === mine);
}

/** Shared Admin operations — same labels in Admin and Super Admin (path prefix differs). */
export type AdminOpsNavItem = {
  key:
    | "dashboard"
    | "students"
    | "uploads"
    | "registration"
    | "records"
    | "reports"
    | "content_library"
    | "macro_mentorship";
  label: string;
  icon: LucideIcon;
  /** Path segment after workspace root (`/admin` or `/super-admin/ops`). Empty = workspace root. */
  segment: string;
  exact?: boolean;
  /** RBAC resource that must allow at least view for the item to appear for Admin. */
  rbacKey?: string;
  /** When true, only the Admin workspace shows this item (not Super Admin ops). */
  adminOnly?: boolean;
};

export type RbacNavItem = {
  label: string;
  icon: LucideIcon;
  to: string;
  exact?: boolean;
  rbacKey?: string;
  minMode?: "view" | "create" | "edit" | "delete" | "upload" | "approve" | "import" | "export";
};

export const ADMIN_DELEGATED_NAV: RbacNavItem[] = [
  { label: "Verification queue", icon: ClipboardCheck, to: "/admin/verify", rbacKey: "me_verification", minMode: "approve" },
  { label: "Retake approvals", icon: Sparkles, to: "/admin/retakes", rbacKey: "retake_manage", minMode: "approve" },
  { label: "User accounts", icon: Users, to: "/admin/accounts", rbacKey: "accounts_roles", minMode: "view" },
  { label: "Roles & permissions", icon: ShieldCheck, to: "/admin/permissions", rbacKey: "accounts_roles", minMode: "approve" },
  { label: "Counsellor & modules", icon: GraduationCap, to: "/admin/assignments", rbacKey: "counsellor_assign", minMode: "view" },
  { label: "Master data", icon: Database, to: "/admin/master", rbacKey: "master_data", minMode: "edit" },
  { label: "Programme settings", icon: Settings2, to: "/admin/settings", rbacKey: "programme_settings", minMode: "approve" },
  { label: "Audit trail", icon: FileClock, to: "/admin/audit", rbacKey: "programme_settings", minMode: "export" },
];

export const ADMIN_OPS_NAV: AdminOpsNavItem[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, segment: "", exact: true },
  { key: "students", label: "Student records", icon: Users, segment: "students", rbacKey: "student_records_view" },
  { key: "uploads", label: "Bulk uploads", icon: UploadCloud, segment: "uploads", rbacKey: "bulk_import" },
  { key: "registration", label: "Verification progress", icon: ClipboardCheck, segment: "registration", rbacKey: "me_verification" },
  { key: "records", label: "Permitted records", icon: FolderOpen, segment: "records", rbacKey: "student_records_view" },
  {
    key: "macro_mentorship",
    label: "Macro Mentorship",
    icon: UsersRound,
    segment: "macro-mentorship",
    adminOnly: true,
  },
  { key: "reports", label: "Reports & downloads", icon: FileText, segment: "reports", rbacKey: "programme_settings" },
  {
    key: "content_library",
    label: "Content library uploads",
    icon: BookOpen,
    segment: "content-library",
    rbacKey: "content_library",
  },
];

function adminOpsItems(basePath: string, { includeAdminOnly = false }: { includeAdminOnly?: boolean } = {}) {
  return ADMIN_OPS_NAV.filter((item) => includeAdminOnly || !item.adminOnly).map((item) => ({
    label: item.label,
    icon: item.icon,
    to: item.segment ? `${basePath}/${item.segment}` : basePath,
    exact: item.exact,
    rbacKey: item.rbacKey,
    key: item.key,
  }));
}

export const WORKSPACE_NAV = {
  student: {
    subtitle: "Student workspace",
    groups: [
      {
        label: "My journey",
        items: [
          { label: "Dashboard", icon: LayoutDashboard, to: "/student", exact: true },
          { label: "My profile & settings", icon: UserRound, to: "/student/profile", rbacKey: "student_records_view" },
          { label: "Assessments", icon: Sparkles, to: "/student/assessments", rbacKey: "assessments_manage" },
          { label: "My reports", icon: FileText, to: "/student/reports", rbacKey: "assessments_manage" },
          { label: "Counselling", icon: CalendarClock, to: "/student/counselling", rbacKey: "counselling_booking" },
          { label: "Notifications", icon: ShieldCheck, to: "/student/notifications" },
        ],
      },
      {
        label: "Explore & simulate",
        items: [
          { label: "Career library", icon: Compass, to: "/student/careers", rbacKey: "content_library" },
          { label: "Career simulation", icon: Sparkles, to: "/student/simulation", rbacKey: "content_library" },
          { label: "College library", icon: Landmark, to: "/student/colleges", rbacKey: "content_library" },
          { label: "Entrance exams", icon: ListChecks, to: "/student/exams", rbacKey: "content_library" },
          { label: "Scholarships", icon: Banknote, to: "/student/scholarships", rbacKey: "content_library" },
          { label: "Skills & resources", icon: BookOpen, to: "/student/resources", rbacKey: "content_library" },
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
          { label: "Registration queue", icon: ClipboardCheck, to: "/me/queue", rbacKey: "me_verification" },
          { label: "Bulk student registration", icon: UserPlus, to: "/me/bulk-registration", rbacKey: "bulk_import", minMode: "import" as const },
          { label: "Bulk ID docs & quality", icon: FileUp, to: "/me/uploads", rbacKey: "me_verification", minMode: "upload" as const },
          { label: "Retake approvals", icon: Sparkles, to: "/me/retakes", rbacKey: "retake_manage" },
          { label: "Coverage & reports", icon: Database, to: "/me/coverage", rbacKey: "programme_settings" },
          { label: "Review history", icon: FileClock, to: "/me/activity", rbacKey: "me_verification" },
        ],
      },
      {
        label: "Assessment",
        items: [
          {
            label: "Student Assessment",
            icon: ListChecks,
            to: "/me/assessments",
            rbacKey: "assessments_manage",
          },
        ],
      },
    ],
  },
  counsellor: {
    subtitle: "Counsellor workspace",
    groups: [
      {
        label: "Workspace",
        items: [
          { label: "Overview", icon: LayoutDashboard, to: "/counsellor", exact: true },
          { label: "Assigned students", icon: Users, to: "/counsellor/students", rbacKey: "student_records_view" },
          { label: "Profiling", icon: Layers3, to: "/counsellor/profiling", rbacKey: "assessments_manage" },
          { label: "Macro Mentorship", icon: UsersRound, to: "/counsellor/macro-mentorship", rbacKey: "counselling_notes" },
          { label: "Sessions", icon: CalendarClock, to: "/counsellor/sessions", rbacKey: "counselling_notes" },
          { label: "Group counselling", icon: Users, to: "/counsellor/groups", rbacKey: "counselling_notes" },
          { label: "Individual counselling", icon: ClipboardList, to: "/counsellor/counselling", rbacKey: "counselling_notes" },
          { label: "Follow-ups & mentorship", icon: CalendarDays, to: "/counsellor/followups", rbacKey: "counselling_notes" },
        ],
      },
      {
        label: "Libraries",
        items: [
          { label: "Exam Corner", icon: FileCheck, to: "/counsellor/exam-corner", rbacKey: "content_library" },
          { label: "Scholarships", icon: GraduationCap, to: "/counsellor/scholarships", rbacKey: "content_library" },
          { label: "Career Library", icon: Library, to: "/counsellor/career-library", rbacKey: "content_library" },
          { label: "College Library", icon: Building2, to: "/counsellor/college-library", rbacKey: "content_library" },
          { label: "Overseas College Library", icon: Globe, to: "/counsellor/overseas-library", rbacKey: "content_library" },
          { label: "Resources", icon: BookMarked, to: "/counsellor/resources", rbacKey: "content_library" },
        ],
      },
      {
        label: "Programme",
        items: [{ label: "Reports & monitoring", icon: BookOpen, to: "/counsellor/reports", rbacKey: "programme_settings" }],
      },
    ],
  },
  admin: {
    subtitle: "Admin workspace",
    groups: [
      {
        label: "Admin operations",
        items: adminOpsItems("/admin", { includeAdminOnly: true }),
      },
    ],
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
        // Same labels as Admin; Super Admin already has its own Dashboard under Governance.
        items: adminOpsItems("/super-admin/ops").filter((item) => item.key !== "dashboard"),
      },
    ],
  },
  client: {
    subtitle: "Client workspace",
    groups: [
      {
        label: "Programme",
        items: [
          { label: "Programme overview", icon: LayoutDashboard, to: "/client", exact: true },
          { label: "Registration & programme base", icon: ClipboardCheck, to: "/client/registration", rbacKey: "student_records_view" },
          { label: "Coverage & participation", icon: MapPinned, to: "/client/coverage", rbacKey: "student_records_view" },
          { label: "Geography & demographics", icon: Globe2, to: "/client/demographics", rbacKey: "student_records_view" },
          { label: "Assessment progress", icon: Sparkles, to: "/client/assessments", rbacKey: "assessments_manage" },
          { label: "Programme impact", icon: TrendingUp, to: "/client/impact", rbacKey: "programme_settings" },
          { label: "Counselling & engagement", icon: HeartHandshake, to: "/client/counselling", rbacKey: "counselling_notes" },
          { label: "Reports & downloads", icon: FileDown, to: "/client/reports", rbacKey: "programme_settings" },
        ],
      },
    ],
  },
};

export function workspaceSubtitle(user: any) {
  return WORKSPACE_NAV[workspaceOf(user)]?.subtitle || "Workspace";
}

export function navGroupsFor(user: any) {
  const mine = workspaceOf(user);
  return (WORKSPACE_NAV[mine]?.groups || []).map((group) => ({ ...group, items: [...group.items] }));
}

/** Whether a sidebar nav item matches the current pathname (same rules as shells). */
export function isNavItemActive(pathname: string, item: { to?: string; exact?: boolean }) {
  if (!item?.to) return false;
  if (item.exact) return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

type NavGroupLike = { items?: Array<{ label: string; to?: string; exact?: boolean }> };

/**
 * Resolve the active sidebar label for the current path.
 * Pass a workspace key (`"student"`) or the same nav groups the sidebar renders.
 * Prefers the longest matching path so nested routes pick the specific item.
 */
export function activeNavLabel(
  pathname: string,
  workspaceOrGroups: WorkspaceKey | string | NavGroupLike[],
  fallback = "Workspace",
) {
  const groups: NavGroupLike[] = Array.isArray(workspaceOrGroups)
    ? workspaceOrGroups
    : WORKSPACE_NAV[workspaceOrGroups as WorkspaceKey]?.groups || [];
  let best: { label: string; to: string } | null = null;
  for (const group of groups) {
    for (const item of group.items || []) {
      if (!item?.to || !isNavItemActive(pathname, item)) continue;
      if (!best || item.to.length > best.to.length) {
        best = { label: item.label, to: item.to };
      }
    }
  }
  return best?.label || fallback;
}
