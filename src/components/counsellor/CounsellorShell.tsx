"use client";

import { useMemo, useState } from "react";
import { Link, useRouterState } from "@/lib/router";
import {
  Bell,
  BookMarked,
  BookOpen,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  CloudOff,
  Compass,
  FileCheck,
  Globe,
  GraduationCap,
  Layers3,
  LayoutDashboard,
  Library,
  LogOut,
  Map,
  Menu,
  RefreshCw,
  ShieldAlert,
  Users,
  Wifi,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { base44 } from "@/api/base44Client";
import { fmtDateTime, initialsOf, isBeforeToday, scopedStudents } from "@/lib/counsellor";
import { SyncProvider, useSync } from "@/components/counsellor/SyncStatus";
import { StudentSearch } from "@/components/counsellor/StudentSearch";
import { RestrictedBlock } from "@/components/client/ui";
import { homePathFor, workspaceOf } from "@/lib/workspaces";
import { hasRbacPermission } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import {
  shellAside,
  shellAsidePad,
  shellHeader,
  shellMain,
  shellMobileDrawer,
  shellNavGroupLabel,
  shellNavLink,
  shellSidebarAction,
  shellSidebarCard,
  shellSidebarMuted,
  shellWorkspaceLabel,
} from "@/lib/shellStyles";

const NAV = [
  {
    label: "Workspace",
    items: [
      { label: "Overview", to: "/counsellor", icon: LayoutDashboard, exact: true },
      { label: "Assigned students", to: "/counsellor/students", icon: Users, rbacKey: "student_records_view" },
      { label: "Profiling", to: "/counsellor/profiling", icon: Layers3, rbacKey: "assessments_manage" },
      { label: "Sessions", to: "/counsellor/sessions", icon: CalendarClock, rbacKey: "counselling_notes" },
      { label: "Group counselling", to: "/counsellor/groups", icon: Users, rbacKey: "counselling_notes" },
      { label: "Individual counselling", to: "/counsellor/counselling", icon: ClipboardList, rbacKey: "counselling_notes" },
      { label: "Pathway & stream guidance", to: "/counsellor/guidance", icon: Compass, rbacKey: "counselling_notes" },
      { label: "Follow-ups & mentorship", to: "/counsellor/followups", icon: CalendarDays, rbacKey: "counselling_notes" },
      { label: "Edit report", to: "/counsellor/edit-report", icon: Map, rbacKey: "assessments_manage" },
    ],
  },
  {
    label: "Libraries",
    items: [
      { label: "Exam Corner", to: "/counsellor/exam-corner", icon: FileCheck, rbacKey: "content_library" },
      { label: "Scholarships", to: "/counsellor/scholarships", icon: GraduationCap, rbacKey: "content_library" },
      { label: "Career Library", to: "/counsellor/career-library", icon: Library, rbacKey: "content_library" },
      { label: "College Library", to: "/counsellor/college-library", icon: Building2, rbacKey: "content_library" },
      { label: "Overseas College Library", to: "/counsellor/overseas-library", icon: Globe, rbacKey: "content_library" },
      { label: "Resources", to: "/counsellor/resources", icon: BookMarked, rbacKey: "content_library" },
    ],
  },
  { label: "Programme", items: [{ label: "Reports & monitoring", to: "/counsellor/reports", icon: BookOpen, rbacKey: "programme_settings" }] },
];

const SYNC_COPY = {
  synced: { label: "Synced", tone: "text-emerald-700", ring: "bg-emerald-500" },
  pending: { label: "Pending sync", tone: "text-amber-800", ring: "bg-amber-500" },
  offline: { label: "Offline", tone: "text-rose-700", ring: "bg-rose-500" },
  failed: { label: "Sync failed", tone: "text-rose-700", ring: "bg-rose-500" },
  syncing: { label: "Syncing…", tone: "text-sky-700", ring: "bg-sky-500" },
};

function SyncIndicator() {
  const { status, drafts, syncNow, syncing, online, lastSync } = useSync();
  const [open, setOpen] = useState(false);
  const copy = SYNC_COPY[status];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1.5 text-[10.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        {online ? <Wifi className="h-3.5 w-3.5" aria-hidden="true" /> : <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />}
        <span className={cn("h-1.5 w-1.5 rounded-full", copy.ring)} aria-hidden="true" />
        <span className={cn("hidden sm:inline", copy.tone)}>{copy.label}</span>
        {drafts.length > 0 && (
          <span className="rounded-full bg-secondary px-1.5 text-[10px] tabular-nums">{drafts.length}</span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[290px] rounded-xl border border-border bg-card p-3 shadow-lg">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Connection & sync
          </p>
          <p className="mt-1.5 text-[12px] font-medium">
            {online ? "Connected to the programme network" : "Working offline on this device"}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            {online
              ? "Saved records go straight to the student file. Drafts saved here are waiting to be submitted."
              : "Records you save are held on this device and join the sync queue. Nothing is lost."}
          </p>

          <div className="mt-3 space-y-1.5">
            {drafts.length === 0 ? (
              <p className="flex items-center gap-1.5 text-[11.5px] text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> No drafts waiting
              </p>
            ) : (
              drafts.map((draft) => (
                <div key={draft.key} className="rounded-md border border-border/80 bg-secondary/40 px-2 py-1.5">
                  <p className="truncate text-[11.5px] font-medium">{draft.label}</p>
                  <p className="text-[10px] text-muted-foreground">
                    Saved on this device · {new Date(draft.savedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              ))
            )}
          </div>

          {lastSync && (
            <p className="mt-2 text-[10px] text-muted-foreground">Last confirmed sync {fmtDateTime(lastSync)}</p>
          )}

          <button
            type="button"
            disabled={!online || syncing || !drafts.length}
            onClick={syncNow}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-md border border-border px-2 py-1.5 text-[11.5px] font-medium transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-50"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", syncing && "animate-spin")} aria-hidden="true" />
            {syncing ? "Syncing…" : "Retry sync"}
          </button>
          <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground">
            A draft reopens for submission if this device is reloaded before it syncs.
          </p>
        </div>
      )}
    </div>
  );
}

function NavItem({ item, active }) {
  const Icon = item.icon;
  return (
    <Link to={item.to} className={shellNavLink(active)}>
      {active && <span className="shell-nav-active-bar" />}
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function SidebarBody({ pathname, user, logout, onNavigate }) {
  const { drafts } = useSync();
  return (
    <div className="flex h-full flex-col">
      <div className="px-1">
        <Link to="/counsellor" onClick={onNavigate} className="inline-flex text-sidebar-foreground">
          <Logo size={28} />
        </Link>
        <p className={shellWorkspaceLabel}>Counsellor portal</p>
      </div>

      <div className={cn("mt-4", shellSidebarCard)}>
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-sidebar-foreground">EKH-IYEP</p>
        <p className="mt-0.5 text-[13px] font-medium leading-snug text-sidebar-foreground">
          Integrated Youth Empowerment Programme
        </p>
        <p className={cn("mt-0.5 text-[12px] font-normal leading-snug", shellSidebarMuted)}>
          Overall counsellor · multi-district
        </p>
      </div>

      <nav className="avenues-scroll mt-5 flex-1 space-y-5 overflow-y-auto">
        {NAV.map((group) => {
          const role = workspaceOf(user);
          const visibleItems = group.items.filter(
            (item: any) => !item.rbacKey || hasRbacPermission(role, item.rbacKey, "view"),
          );
          if (!visibleItems.length) return null;
          return (
          <div key={group.label}>
            <p className={shellNavGroupLabel}>{group.label}</p>
            <div className="mt-2 space-y-1">
              {visibleItems.map((item) => {
                const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
                return <NavItem key={item.label} item={item} active={active} />;
              })}
            </div>
          </div>
          );
        })}
      </nav>

      <div className="mt-4 border-t border-white/25 pt-3">
        <div className="flex items-center gap-2.5 px-1">
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/20 text-[10.5px] font-medium text-sidebar-foreground">
            {initialsOf(user?.full_name || user?.email)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12px] font-medium text-sidebar-foreground">
              {user?.full_name || "Career counsellor"}
            </p>
            <p className={cn("truncate text-[11px] font-normal", shellSidebarMuted)}>
              {user?.data?.institution || "District Career Cell"}
            </p>
          </div>
        </div>
        <button type="button" onClick={() => logout()} className={cn("mt-2", shellSidebarAction)}>
          <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
        </button>
        <p className={cn("mt-2 px-1 text-[11px] font-normal leading-snug", shellSidebarMuted)}>
          {drafts.length
            ? `${drafts.length} draft${drafts.length > 1 ? "s" : ""} held on this device`
            : "Illustrative demonstration records"}
        </p>
      </div>
    </div>
  );
}

function TopBar({ user, logout, onMenu }) {
  const { items: requests } = useCollection(
    () => base44.entities.CounsellingRequest.list({ sort: "-request_date", limit: 200 }),
    [],
  );
  const urgent = requests.filter(
    (request) =>
      (request.priority === "urgent" || request.escalation_flag) &&
      !["closed", "completed"].includes(request.status),
  );
  const unacknowledged = requests.filter((request) => request.status === "requested");
  const [panel, setPanel] = useState(null);

  return (
    <header className={cn(shellHeader, "backdrop-blur print:hidden")}>
      {panel && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setPanel(null)}
          className="fixed inset-0 z-40 cursor-default"
        />
      )}
      <div className="relative z-50 flex flex-wrap items-center gap-2.5 px-4 py-2.5 sm:px-6">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open navigation"
          className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="hidden min-w-0 items-center gap-2 md:flex">
          <span className="rounded-md border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.16em] text-primary">
            Avenue
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[11px] font-medium">EKH-IYEP · Counsellor</p>
            <p className="truncate text-[9.5px] text-muted-foreground">
              East Khasi Hills District · Career guidance & counselling
            </p>
          </div>
        </div>

        <div className="order-last w-full sm:order-none sm:ml-4 sm:w-auto sm:flex-1">
          <StudentSearch />
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <SyncIndicator />

          <Link
            to="/counsellor/counselling"
            className={cn(
              "relative flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10.5px] font-medium transition-colors",
              urgent.length
                ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
            title="Urgent referrals and safeguarding alerts"
          >
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Urgent</span>
            <span className="tabular-nums">{urgent.length}</span>
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setPanel(panel === "alerts" ? null : "alerts")}
              aria-label="Notifications"
              className="relative flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground"
            >
              <Bell className="h-3.5 w-3.5" />
              {unacknowledged.length > 0 && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
              )}
            </button>
            {panel === "alerts" && (
              <div className="absolute right-0 z-50 mt-2 w-[300px] rounded-xl border border-border bg-card p-3 shadow-lg">
                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                  Notifications
                </p>
                <ul className="mt-2 space-y-2">
                  <li className="rounded-md bg-secondary/50 px-2 py-1.5 text-[11.5px]">
                    {unacknowledged.length} counselling request{unacknowledged.length === 1 ? "" : "s"} awaiting
                    acknowledgement.
                  </li>
                  <li className="rounded-md bg-secondary/50 px-2 py-1.5 text-[11.5px]">
                    {urgent.length} case{urgent.length === 1 ? "" : "s"} marked urgent or escalated.
                  </li>
                  <li className="rounded-md bg-secondary/50 px-2 py-1.5 text-[11.5px]">
                    Pathway plans awaiting supervisor review are listed in Pathway &amp; stream guidance.
                  </li>
                </ul>
                <p className="mt-2 text-[10px] leading-snug text-muted-foreground">
                  Confidential case detail is never shown in notifications.
                </p>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setPanel(panel === "profile" ? null : "profile")}
              className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-2"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-medium text-primary">
                {initialsOf(user?.full_name || user?.email)}
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block max-w-[120px] truncate text-[11px] font-medium">
                  {user?.full_name || "Counsellor"}
                </span>
                <span className="block text-[9.5px] text-muted-foreground">Career counsellor</span>
              </span>
              <ChevronDown className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
            </button>
            {panel === "profile" && (
              <div className="absolute right-0 z-50 mt-2 w-[268px] rounded-xl border border-border bg-card p-3 shadow-lg">
                <p className="text-[12px] font-medium">{user?.full_name || "Career counsellor"}</p>
                <p className="text-[10.5px] text-muted-foreground">{user?.email}</p>
                <dl className="mt-2 space-y-1 border-t border-border pt-2 text-[11px]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Role</dt>
                    <dd className="font-medium">Career counsellor</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Institution</dt>
                    <dd className="text-right font-medium">{user?.data?.institution || "District Career Cell"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Scope</dt>
                    <dd className="text-right font-medium">East Khasi Hills</dd>
                  </div>
                </dl>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="mt-2.5 flex w-full items-center gap-2 rounded-md border border-border px-2 py-1.5 text-[11.5px] text-muted-foreground hover:text-foreground"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export function CounsellorShell({ children }) {
  return (
    <SyncProvider>
      <Frame>{children}</Frame>
    </SyncProvider>
  );
}

function Frame({ children }) {
  const { user, logout } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [mobileNav, setMobileNav] = useState(false);

  if (user && !["counsellor", "admin", "super_admin"].includes(workspaceOf(user))) {
    return (
      <div className={cn(shellMain, "flex items-center justify-center px-4 py-12")}>
        <div className="w-full max-w-lg space-y-4">
          <RestrictedBlock
            title="This workspace is restricted to Career Counsellors."
            message="Counselling case records and session management are not accessible from your current role."
          />
          <div className="flex justify-center">
            <Link to={homePathFor(user)} className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:border-primary/50">
              Return to your workspace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={shellMain}>
      <aside className={cn("fixed inset-y-0 left-0 z-20 hidden w-[262px] flex-col overflow-y-auto print:hidden lg:flex", shellAside, shellAsidePad)}>
        <SidebarBody pathname={pathname} user={user} logout={logout} />
      </aside>

      {mobileNav && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNav(false)}
            className="absolute inset-0 bg-foreground/30"
          />
          <div className={cn(shellMobileDrawer, "w-[280px]", shellAsidePad)}>
            <button
              type="button"
              onClick={() => setMobileNav(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border border-white/30 text-sidebar-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            <SidebarBody
              pathname={pathname}
              user={user}
              logout={logout}
              onNavigate={() => setMobileNav(false)}
            />
          </div>
        </div>
      )}

      <div className="print:pl-0 lg:pl-[262px]">
        <TopBar user={user} logout={logout} onMenu={() => setMobileNav(true)} />
        <main className="avenues-page mx-auto w-full max-w-[1180px] px-4 py-6 print:px-0 print:py-0 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function useStudentScope(students, user) {
  return useMemo(() => scopedStudents(students || [], user), [students, user]);
}

export function OverdueDot({ date }) {
  if (!isBeforeToday(date)) return null;
  return <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />;
}