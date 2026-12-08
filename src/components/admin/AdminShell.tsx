"use client";

import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@/lib/router";
import {
  Bell,
  BookMarked,
  ChevronDown,
  ClipboardCheck,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  ShieldCheck,
  UploadCloud,
  Users,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { RestrictedBlock } from "@/components/client/ui";
import { AdminProvider, useAdmin } from "@/components/admin/AdminProvider";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

const NAV = [
  {
    label: "Operations",
    items: [
      { label: "Operations overview", to: "/admin", icon: LayoutDashboard, exact: true },
      { label: "Student records", to: "/admin/students", icon: Users },
      { label: "Bulk uploads", to: "/admin/uploads", icon: UploadCloud },
      { label: "Registration & verification", to: "/admin/registration", icon: ClipboardCheck },
      { label: "Content library uploads", to: "/admin/content-library", icon: BookMarked },
    ],
  },
  {
    label: "Records & reporting",
    items: [
      { label: "Permitted records", to: "/admin/records", icon: FolderOpen },
      { label: "Reports & downloads", to: "/admin/reports", icon: FileText },
    ],
  },
];

const initialsOf = (value) =>
  String(value || "Admin")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

function NavItem({ item, active, onNavigate }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      className={cn(
        "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] transition-colors",
        active ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
      )}
    >
      {active && <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-primary" />}
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function SidebarBody({ pathname, dataset, logout, onNavigate }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-1">
        <Link to="/admin" onClick={onNavigate} className="inline-flex text-foreground">
          <Logo size={28} />
        </Link>
        <p className="mt-2 pl-[38px] text-[9px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Admin workspace
        </p>
      </div>

      <div className="mt-4 rounded-lg border border-border bg-secondary/40 px-3 py-2.5">
        <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-primary">EKH-IYEP</p>
        <p className="mt-0.5 text-[11px] font-medium leading-snug">Integrated Youth Empowerment Programme</p>
        <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
          {(dataset?.scope.districts || []).length > 1
            ? "Overall admin · multi-district"
            : dataset?.scope.label || "East Khasi Hills District"}
        </p>
      </div>

      <div className="mt-3 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2">
        <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-primary">Assigned scope</p>
        <p className="mt-0.5 text-[10.5px] font-medium leading-snug">{dataset?.scope.label}</p>
        <p className="mt-0.5 text-[9.5px] leading-snug text-muted-foreground">
          {dataset?.scope.restricted
            ? "Restricted to assigned locations"
            : (dataset?.scope.districts || []).length > 1
              ? "Overall programme scope — filter by district to export"
              : "Full district scope"}
        </p>
      </div>

      <nav className="mt-4 flex-1 space-y-4 overflow-y-auto">
        {NAV.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/70">
              {group.label}
            </p>
            <div className="mt-1.5 space-y-0.5">
              {group.items.map((item) => (
                <NavItem
                  key={item.label}
                  item={item}
                  active={item.exact ? pathname === item.to : pathname.startsWith(item.to)}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-4 border-t border-border pt-3">
        <p className="px-1 text-[9.5px] leading-snug text-muted-foreground">
          Operational access only. User accounts, master data and programme settings stay with the Super Admin.
        </p>
        <button
          type="button"
          onClick={() => logout()}
          className="mt-2 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
        </button>
      </div>
    </div>
  );
}

function GlobalSearch() {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        navigate({ to: "/admin/students", search: value.trim() ? { q: value.trim() } : {} });
      }}
      className="relative w-full"
      role="search"
    >
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search a student by name or reference"
        aria-label="Global student search"
        className="h-8 w-full rounded-md border border-input bg-card pl-8 pr-2 text-[11.5px] focus:outline-none focus:ring-2 focus:ring-ring/30"
      />
    </form>
  );
}

function TopBar({ dataset, queue, summary, onMenu }) {
  const { user, logout } = useAuth();
  const [panel, setPanel] = useState(null);
  const pending = queue.filter((item) => item.key !== "tasks").slice(0, 4);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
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
          <span className="rounded-md border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-primary">
            Avenue
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[11px] font-semibold">EKH-IYEP · Admin</p>
            <p className="truncate text-[9.5px] text-muted-foreground">Student data management & programme administration</p>
          </div>
        </div>

        <div className="order-last w-full sm:order-none sm:ml-4 sm:w-auto sm:flex-1">
          <GlobalSearch />
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <span
            className="hidden items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1.5 text-[10.5px] font-medium text-muted-foreground lg:inline-flex"
            title="Your authorised operational scope"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Admin – {dataset?.scope.label}
          </span>

          <Link
            to="/admin/records"
            search={{ tab: "tasks" }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10.5px] font-medium transition-colors",
              summary?.openTasks
                ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
            title="Operational tasks assigned to you"
          >
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Tasks</span>
            <span className="tabular-nums">{summary?.openTasks || 0}</span>
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setPanel(panel === "alerts" ? null : "alerts")}
              aria-label="Notifications"
              className="relative flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground"
            >
              <Bell className="h-3.5 w-3.5" />
              {pending.length > 0 && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />}
            </button>
            {panel === "alerts" && (
              <div className="absolute right-0 z-50 mt-2 w-[310px] rounded-xl border border-border bg-card p-3 shadow-lg">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Notifications</p>
                {pending.length === 0 ? (
                  <p className="mt-2 text-[11.5px] text-muted-foreground">Nothing needs your attention right now.</p>
                ) : (
                  <ul className="mt-2 space-y-1.5">
                    {pending.map((item) => (
                      <li key={item.key}>
                        <Link
                          to={item.to}
                          search={item.search || {}}
                          onClick={() => setPanel(null)}
                          className="block rounded-md bg-secondary/50 px-2 py-1.5 text-[11.5px] hover:text-primary"
                        >
                          {item.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-[10px] leading-snug text-muted-foreground">
                  Notifications never contain confidential case detail.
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
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                {initialsOf(user?.full_name || user?.email)}
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block max-w-[130px] truncate text-[11px] font-medium">{user?.full_name || "Administrator"}</span>
                <span className="block text-[9.5px] text-muted-foreground">Admin</span>
              </span>
              <ChevronDown className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
            </button>
            {panel === "profile" && (
              <div className="absolute right-0 z-50 mt-2 w-[280px] rounded-xl border border-border bg-card p-3 shadow-lg">
                <p className="text-[12px] font-medium">{dataset?.admin.name || user?.full_name || "Administrator"}</p>
                <p className="text-[10.5px] text-muted-foreground">{dataset?.admin.email || user?.email}</p>
                <dl className="mt-2 space-y-1 border-t border-border pt-2 text-[11px]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Role</dt>
                    <dd className="font-medium">Admin · operational</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Scope</dt>
                    <dd className="max-w-[150px] text-right font-medium">{dataset?.scope.label}</dd>
                  </div>
                </dl>
                <Link
                  to="/admin/profile"
                  onClick={() => setPanel(null)}
                  className="mt-2.5 flex items-center gap-2 rounded-md border border-border px-2 py-1.5 text-[11.5px] text-muted-foreground hover:text-foreground"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Profile settings & permissions
                </Link>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="mt-1.5 flex w-full items-center gap-2 rounded-md border border-border px-2 py-1.5 text-[11.5px] text-muted-foreground hover:text-foreground"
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

function GuardedFrame({ children }) {
  const { status, error, dataset, queue, summary, refresh } = useAdmin();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { logout } = useAuth();
  const [mobileNav, setMobileNav] = useState(false);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex items-center gap-2.5 text-[12.5px] text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
          Loading student records…
        </div>
      </div>
    );
  }

  if (status === "forbidden") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <RestrictedBlock
          title="This action is not available under your current Admin permissions"
          message="The Admin workspace is limited to accounts provisioned with the Admin role. Contact your Super Admin for the required access."
        />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md rounded-xl border border-border bg-card px-6 py-8 text-center">
          <p className="font-heading text-[15px] font-semibold">Programme data is unavailable</p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">{error}</p>
          <button type="button" onClick={refresh} className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-semibold text-primary-foreground">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[264px] flex-col overflow-y-auto border-r border-border bg-card px-4 py-5 lg:flex">
        <SidebarBody pathname={pathname} dataset={dataset} logout={logout} />
      </aside>

      {mobileNav && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close navigation" onClick={() => setMobileNav(false)} className="absolute inset-0 bg-foreground/30" />
          <div className="absolute inset-y-0 left-0 w-[286px] overflow-y-auto border-r border-border bg-card px-4 py-5">
            <button
              type="button"
              onClick={() => setMobileNav(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            <SidebarBody pathname={pathname} dataset={dataset} logout={logout} onNavigate={() => setMobileNav(false)} />
          </div>
        </div>
      )}

      <div className="lg:pl-[264px]">
        <TopBar dataset={dataset} queue={queue} summary={summary} onMenu={() => setMobileNav(true)} />
        <main className="mx-auto w-full max-w-[1240px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">{children}</main>
      </div>
    </div>
  );
}

export function AdminShell({ children }) {
  return (
    <AdminProvider>
      <GuardedFrame>{children}</GuardedFrame>
    </AdminProvider>
  );
}