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
  UserPlus,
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

/** Shared Admin operations — same labels in Admin and Super Admin (path prefix differs). */
export type AdminOpsNavItem = {
  key: "dashboard" | "students" | "uploads" | "registration" | "records" | "reports" | "content_library";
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
  { label: "Audit trail", icon: FileClock, to: "/admin/audit", rbacKey: "programme_settings", minMode: "approve" },
];

export const ADMIN_OPS_NAV: AdminOpsNavItem[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, segment: "", exact: true },
  { key: "students", label: "Student records", icon: Users, segment: "students", rbacKey: "student_records_view" },
  { key: "uploads", label: "Bulk uploads", icon: UploadCloud, segment: "uploads", rbacKey: "bulk_import" },
  { key: "registration", label: "Verification progress", icon: ClipboardCheck, segment: "registration", rbacKey: "me_verification" },
  { key: "records", label: "Permitted records", icon: FolderOpen, segment: "records", rbacKey: "student_records_view" },
  { key: "reports", label: "Reports & downloads", icon: FileText, segment: "reports", rbacKey: "programme_settings" },
  {
    key: "content_library",
    label: "Content library uploads",
    icon: BookOpen,
    segment: "content-library",
    rbacKey: "content_library",
    adminOnly: true,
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
          { label: "Counselling", icon: CalendarClock, to: "/student/counselling", rbacKey: "counselling_notes" },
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
          { label: "Registration queue", icon: ClipboardCheck, to: "/me/queue", rbacKey: "student_records_view" },
          { label: "Bulk student registration", icon: UserPlus, to: "/me/bulk-registration", rbacKey: "bulk_import", minMode: "import" as const },
          { label: "Bulk ID docs & quality", icon: FileUp, to: "/me/uploads", rbacKey: "me_verification", minMode: "upload" as const },
          { label: "Retake approvals", icon: Sparkles, to: "/me/retakes", rbacKey: "retake_manage" },
          { label: "Coverage & reports", icon: Database, to: "/me/coverage", rbacKey: "programme_settings" },
          { label: "Review history", icon: FileClock, to: "/me/activity", rbacKey: "me_verification" },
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
