"use client";

import { useMemo, useState } from "react";
import { Link, useNavigate, useRouterState } from "@/lib/router";
import {
  Bell,
  ClipboardCheck,
  Loader2,
  Menu,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { Emblem } from "@/components/brand/Emblem";
import { Logo } from "@/components/brand/Logo";
import { ShellAccount } from "@/components/brand/ShellAccount";
import { RestrictedBlock } from "@/components/client/ui";
import { AdminProvider, useAdmin } from "@/components/admin/AdminProvider";
import { useAuth } from "@/lib/AuthContext";
import { hasRbacPermission } from "@/lib/rbac";
import { ADMIN_DELEGATED_NAV, WORKSPACE_NAV, activeNavLabel, workspaceOf } from "@/lib/workspaces";
import { cn } from "@/lib/utils";
import {
  shellAside,
  shellAsidePad,
  shellHeader,
  shellContent,
  shellMain,
  shellPage,
  shellMobileDrawer,
  shellNavGroupLabel,
  shellNavLink,
  shellAsideInner,
  shellSidebarCard,
  shellSidebarLogo,
  shellSidebarMuted,
} from "@/lib/shellStyles";

function NavItem({ item, active, onNavigate }) {
  const Icon = item.icon;
  return (
    <Link to={item.to} onClick={onNavigate} className={shellNavLink(active)}>
      {active && <span className="shell-nav-active-bar" />}
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function adminNavGroups(workspace) {
  const ops = (WORKSPACE_NAV.admin.groups || [])
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (!item.rbacKey) return true;
        return hasRbacPermission(workspace, item.rbacKey, "view");
      }),
    }))
    .filter((group) => group.items.length > 0);

  const delegated = ADMIN_DELEGATED_NAV.filter(
    (item) => !item.rbacKey || hasRbacPermission(workspace, item.rbacKey, item.minMode || "view"),
  );
  ops.push({
    label: "Super Admin powers (Delegated)",
    items: delegated,
    emptyHint: "No delegated powers yet — ask Super Admin.",
  });
  return ops;
}

function SidebarBody({ pathname, dataset, user, logout, onNavigate, navGroups }) {
  return (
    <div className="flex h-full flex-col">
      <div className={shellSidebarLogo}>
        <Link to="/admin" onClick={onNavigate} className="block w-full">
          <Logo fullWidth height={52} />
        </Link>
      </div>

      <div className={cn("flex min-h-0 flex-1 flex-col", shellAsideInner)}>
        <div className={cn("mt-4", shellSidebarCard)}>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-sidebar-foreground">EKH-IYEP</p>
          <p className="mt-0.5 text-[13px] font-medium leading-snug text-sidebar-foreground">
            Integrated Youth Empowerment Programme
          </p>
          <p className={cn("mt-0.5 text-[12px] font-normal leading-snug", shellSidebarMuted)}>
            {(dataset?.scope.districts || []).length > 1
              ? "Overall admin · multi-district"
              : dataset?.scope.label || "East Khasi Hills District"}
          </p>
        </div>

        <nav className="avenues-scroll mt-4 flex-1 space-y-4 overflow-y-auto">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className={shellNavGroupLabel}>{group.label}</p>
              <div className="mt-2 space-y-1">
                {group.items.length === 0 ? (
                  <p className={cn("px-2 py-1.5 text-[11px] leading-snug", shellSidebarMuted)}>
                    {group.emptyHint || "No items in this section."}
                  </p>
                ) : (
                  group.items.map((item) => (
                    <NavItem
                      key={item.to}
                      item={item}
                      active={item.exact ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`)}
                      onNavigate={onNavigate}
                    />
                  ))
                )}
              </div>
            </div>
          ))}
        </nav>

        <ShellAccount
          name={dataset?.admin.name || user?.full_name}
          email={dataset?.admin.email || user?.email}
          roleLabel="Admin"
          detail={dataset?.scope.label}
          onSignOut={() => logout()}
          footnote="Operational access only. User accounts, master data and programme settings stay with the Super Admin."
        />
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
        className="h-9 w-full rounded-xl border border-input bg-card pl-8 pr-2 text-sm font-normal text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30"
      />
    </form>
  );
}

function TopBar({ dataset, queue, summary, onMenu, pageLabel }) {
  const [panel, setPanel] = useState(null);
  const pending = queue.filter((item) => item.key !== "tasks").slice(0, 4);

  return (
    <header className={cn(shellHeader, "backdrop-blur")}>
      {panel && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setPanel(null)}
          className="fixed inset-0 z-40 cursor-default"
        />
      )}
      <div className="shell-header-row">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open navigation"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground sm:h-8 sm:w-8 lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="hidden min-w-0 items-center gap-2 md:flex">
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[11px] font-medium">{pageLabel}</p>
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
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground sm:h-8 sm:w-8"
            >
              <Bell className="h-3.5 w-3.5" />
              {pending.length > 0 && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />}
            </button>
            {panel === "alerts" && (
              <div className="shell-dropdown">
                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Notifications</p>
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

          <Emblem height={58} />
        </div>
      </div>
    </header>
  );
}

function GuardedFrame({ children }) {
  const { status, error, dataset, queue, summary, refresh } = useAdmin();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user, logout } = useAuth();
  const [mobileNav, setMobileNav] = useState(false);
  const workspace = workspaceOf(user);
  const navGroups = adminNavGroups(workspace);
  const pageLabel = activeNavLabel(pathname, navGroups, "Admin");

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
    <div className={shellMain}>
      <aside className={cn("fixed inset-y-0 left-0 z-20 hidden w-[264px] flex-col overflow-y-auto lg:flex", shellAside, shellAsidePad)}>
        <SidebarBody pathname={pathname} dataset={dataset} user={user} logout={logout} navGroups={navGroups} />
      </aside>

      {mobileNav && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close navigation" onClick={() => setMobileNav(false)} className="absolute inset-0 bg-foreground/30" />
          <div className={cn(shellMobileDrawer, "w-[min(18rem,88vw)]", shellAsidePad)}>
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
              dataset={dataset}
              user={user}
              logout={logout}
              navGroups={navGroups}
              onNavigate={() => setMobileNav(false)}
            />
          </div>
        </div>
      )}

      <div className={cn(shellContent, "lg:pl-[264px]")}>
        <TopBar dataset={dataset} queue={queue} summary={summary} onMenu={() => setMobileNav(true)} pageLabel={pageLabel} />
        <main className={shellPage}>{children}</main>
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
