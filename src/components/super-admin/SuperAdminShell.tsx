"use client";

import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@/lib/router";
import {
  Bell,
  ChevronDown,
  Crown,
  LogOut,
  Menu,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";
import { SuperAdminProvider, useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { RestrictedBlock, btn } from "@/components/client/ui";
import { useAuth } from "@/lib/AuthContext";
import { WORKSPACE_NAV, homePathFor } from "@/lib/workspaces";
import { resetAllDemoData } from "@/lib/demoAuth";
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
  shellSidebarCardStrong,
  shellSidebarMuted,
  shellWorkspaceLabel,
} from "@/lib/shellStyles";

const NAV = WORKSPACE_NAV.super_admin.groups;

function SidebarBody({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const { sa, students, refresh } = useSuperAdmin();
  const { logout } = useAuth();
  const activeAccounts = (sa.accounts || []).filter((a: any) => a.active).length;

  return (
    <div className="flex h-full flex-col">
      <div className="px-1">
        <Link to="/super-admin" onClick={onNavigate} className="inline-flex text-sidebar-foreground">
          <Logo size={28} />
        </Link>
        <p className={shellWorkspaceLabel}>Super admin</p>
      </div>

      <div className={cn("mt-4", shellSidebarCardStrong)}>
        <p className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.14em] text-primary">
          <Crown className="h-3 w-3" /> Highest authority
        </p>
        <p className="mt-1 text-[12.5px] font-medium leading-snug text-sidebar-foreground">
          {activeAccounts} active accounts · {students.length} student records
        </p>
        <p className={cn("mt-1 text-[11px] font-normal leading-snug", shellSidebarMuted)}>
          Includes all Admin operations + exclusive governance
        </p>
      </div>

      <nav className="avenues-scroll mt-5 flex-1 space-y-5 overflow-y-auto">
        {NAV.map((group) => (
          <div key={group.label}>
            <p className={shellNavGroupLabel}>{group.label}</p>
            <div className="mt-2 space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = item.exact ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    className={shellNavLink(active)}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-4 space-y-1 border-t border-sidebar-border pt-3">
        <button
          type="button"
          onClick={() => {
            resetAllDemoData();
            refresh();
            toast.success("Demo dataset reset");
          }}
          className={shellSidebarAction}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset demo data
        </button>
        <button type="button" onClick={() => logout()} className={shellSidebarAction}>
          <LogOut className="h-4 w-4" aria-hidden="true" /> Switch role / Sign out
        </button>
      </div>
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const { allowed, actorName, sa, search, setSearch } = useSuperAdmin();
  const { user, logout } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [mobileNav, setMobileNav] = useState(false);
  const [panel, setPanel] = useState<"alerts" | "profile" | null>(null);

  if (!allowed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4">
        <RestrictedBlock
          title="Super Admin privileges required"
          message="Role hierarchy check: Regular Admin accounts and other roles cannot access Super Admin-only governance functions (accounts, RBAC permissions, master data, programme settings, or full audit controls)."
        />
        <div className="flex flex-wrap gap-2">
          <Link to={homePathFor(user)} className={btn.primary}>
            Return to my workspace
          </Link>
          <button type="button" onClick={() => logout()} className={btn.outline}>
            Switch role on sign-in
          </button>
        </div>
      </div>
    );
  }

  const pendingApprovals = (sa.sensitiveApprovals || []).filter((a: any) => a.status === "pending").length;

  return (
    <div className={shellMain}>
      <aside className={cn("fixed inset-y-0 left-0 z-20 hidden w-[268px] flex-col overflow-y-auto print:hidden lg:flex", shellAside, shellAsidePad)}>
        <SidebarBody pathname={pathname} />
      </aside>

      {mobileNav && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNav(false)}
            className="absolute inset-0 bg-foreground/30"
          />
          <div className={cn(shellMobileDrawer, "w-[286px]", shellAsidePad)}>
            <button
              type="button"
              onClick={() => setMobileNav(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border border-sidebar-border text-sidebar-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            <SidebarBody pathname={pathname} onNavigate={() => setMobileNav(false)} />
          </div>
        </div>
      )}

      <div className="print:pl-0 lg:pl-[268px]">
        <header className={shellHeader}>
          {panel && (
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setPanel(null)}
              className="fixed inset-0 z-40 cursor-default"
            />
          )}
          <div className="relative z-50 flex flex-wrap items-center gap-2 px-4 py-2.5 sm:px-6">
            <button
              type="button"
              onClick={() => setMobileNav(true)}
              aria-label="Open navigation"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-foreground lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="hidden min-w-0 items-center gap-2 md:flex">
              <span className="rounded-md border border-primary/20 bg-primary/8 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-primary">
                Avenues
              </span>
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[13px] font-medium text-foreground">EKH-IYEP · Super Admin</p>
                <p className="truncate text-[11px] font-normal text-muted-foreground">Unrestricted governance + all Admin operations</p>
              </div>
            </div>

            <div className="order-last w-full sm:order-none sm:ml-4 sm:w-auto sm:max-w-sm sm:flex-1">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter accounts, audit logs or master data…"
                  aria-label="Search Super Admin workspace"
                  className="h-9 w-full rounded-lg border border-input bg-card pl-8 pr-2.5 text-[13px] font-normal text-foreground focus:outline-none focus:ring-2 focus:ring-ring/25"
                />
              </div>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <Link
                to="/super-admin/settings"
                className={cn(
                  "hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium sm:inline-flex",
                  pendingApprovals
                    ? "border-amber-300 bg-amber-50 text-foreground"
                    : "border-border bg-card text-foreground",
                )}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Sensitive approvals: {pendingApprovals}
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPanel(panel === "alerts" ? null : "alerts")}
                  aria-label="Platform alerts"
                  className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-secondary"
                >
                  <Bell className="h-4 w-4" />
                  {pendingApprovals > 0 && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />}
                </button>
                {panel === "alerts" && (
                  <div className="absolute right-0 z-50 mt-2 w-[300px] rounded-2xl border border-border bg-card p-3.5 shadow-lg">
                    <p className="type-label">
                      Governance queue
                    </p>
                    <ul className="mt-2 space-y-1.5 text-sm font-normal text-foreground">
                      <li className="rounded-xl bg-secondary px-3 py-2">
                        {pendingApprovals} sensitive data/role change approval(s) pending
                      </li>
                      <li className="rounded-xl bg-secondary px-3 py-2">
                        {(sa.auditTrail || []).length} events logged in platform audit trail
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPanel(panel === "profile" ? null : "profile")}
                  className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-2.5"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[11px] font-medium text-primary-foreground">
                    SA
                  </span>
                  <span className="hidden text-left leading-tight sm:block">
                    <span className="block max-w-[140px] truncate text-sm font-medium text-foreground">{actorName}</span>
                    <span className="block text-xs font-normal text-muted-foreground">Super Admin</span>
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
                {panel === "profile" && (
                  <div className="absolute right-0 z-50 mt-2 w-[260px] rounded-2xl border border-border bg-card p-3.5 shadow-lg">
                    <p className="text-sm font-medium text-foreground">{actorName}</p>
                    <p className="truncate text-xs font-normal text-muted-foreground">{(user as { email?: string })?.email}</p>
                    <button
                      type="button"
                      onClick={() => logout()}
                      className="mt-3 flex w-full items-center gap-2 rounded-xl border border-border px-2.5 py-2 text-sm font-normal text-foreground hover:bg-secondary"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Switch role / Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="avenues-page mx-auto w-full max-w-[1240px] px-4 py-7 print:px-0 print:py-0 sm:px-6 lg:px-8 lg:py-9">
          {children}
        </main>
      </div>
    </div>
  );
}

export function SuperAdminShell({ children }: { children: ReactNode }) {
  return (
    <SuperAdminProvider>
      <Frame>{children}</Frame>
    </SuperAdminProvider>
  );
}
