"use client";

import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@/lib/router";
import {
  Bell,
  CheckCircle2,
  Menu,
  RotateCcw,
  Search,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Emblem } from "@/components/brand/Emblem";
import { Logo } from "@/components/brand/Logo";
import { ShellAccount } from "@/components/brand/ShellAccount";
import { MeProvider, useMe } from "@/components/me/MeProvider";
import { RestrictedBlock, btn } from "@/components/client/ui";
import { useAuth } from "@/lib/AuthContext";
import { WORKSPACE_NAV, activeNavLabel, homePathFor } from "@/lib/workspaces";
import { hasRbacPermission } from "@/lib/rbac";
import { resetAllDemoData } from "@/lib/demoAuth";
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
  shellSidebarAction,
  shellAsideInner,
  shellSidebarCard,
  shellSidebarLogo,
  shellSidebarMuted,
} from "@/lib/shellStyles";

const NAV = WORKSPACE_NAV.me.groups;

function SidebarBody({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const { counts, refresh } = useMe();
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full flex-col">
      <div className={shellSidebarLogo}>
        <Link to="/me" onClick={onNavigate} className="block w-full">
          <Logo fullWidth height={52} />
        </Link>
      </div>

      <div className={cn("flex min-h-0 flex-1 flex-col", shellAsideInner)}>
        <div className={cn("mt-4", shellSidebarCard)}>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-sidebar-foreground">Live base counts</p>
          <div className="mt-1.5 grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-lg border border-white/25 bg-white/15 px-2 py-1.5">
              <p className={cn("text-[10px] font-normal", shellSidebarMuted)}>Reg. Base</p>
              <p className="font-heading text-base font-medium tabular-nums text-sidebar-foreground">{counts.registrationBase}</p>
            </div>
            <div className="rounded-lg border border-white/25 bg-white/15 px-2 py-1.5">
              <p className={cn("text-[10px] font-normal", shellSidebarMuted)}>Prog. Base</p>
              <p className="font-heading text-base font-medium text-emerald-100 tabular-nums">{counts.programmeBase}</p>
            </div>
          </div>
        </div>

        <nav className="avenues-scroll mt-5 flex-1 space-y-5 overflow-y-auto">
          {NAV.map((group) => (
            <div key={group.label}>
              <p className={shellNavGroupLabel}>{group.label}</p>
              <div className="mt-2 space-y-1">
                {group.items
                  .filter((item: any) => !item.rbacKey || hasRbacPermission("me", item.rbacKey, item.minMode || "view"))
                  .map((item) => {
                  const Icon = item.icon;
                  const active = item.exact ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={onNavigate}
                      className={shellNavLink(active)}
                    >
                      {active && <span className="shell-nav-active-bar" />}
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-4 space-y-1 border-t border-white/25 pt-3">
          <p className={cn("px-1 pb-1 text-[11px] font-normal leading-snug", shellSidebarMuted)}>
            Only M&amp;E uploads student ID proofs and promotes records into the Programme Base.
          </p>
          {/* <button
            type="button"
            onClick={() => {
              resetAllDemoData();
              refresh();
              toast.success("Demo dataset reset");
            }}
            className={shellSidebarAction}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset demo data
          </button> */}
          <ShellAccount
            name={(user as { full_name?: string })?.full_name}
            email={(user as { email?: string })?.email}
            roleLabel="M&E Coordinator"
            detail="Verification Lead"
            onSignOut={() => logout()}
            signOutLabel="Switch role / Sign out"
            className="mt-0 border-t-0 pt-2"
          />
        </div>
      </div>
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const { allowed, counts, search, setSearch } = useMe();
  const { user, logout } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const pageLabel = activeNavLabel(pathname, "me", "M&E");
  const [mobileNav, setMobileNav] = useState(false);
  const [panel, setPanel] = useState<"alerts" | null>(null);

  if (!allowed) {
    return (
      <div className={cn(shellMain, "flex items-center justify-center px-4 py-12")}>
        <div className="w-full max-w-lg space-y-4">
          <RestrictedBlock
            title="This workspace is restricted to M&E officers."
            message="Student document verification, retake approvals, and Programme Base clearance are exclusively available to M&E accounts."
          />
          <div className="flex justify-center">
            <Link to={homePathFor(user)} className={btn.outline}>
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
          <div className={cn(shellMobileDrawer, "w-[min(18rem,88vw)]", shellAsidePad)}>
            <button
              type="button"
              onClick={() => setMobileNav(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border border-white/30 text-sidebar-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            <SidebarBody pathname={pathname} onNavigate={() => setMobileNav(false)} />
          </div>
        </div>
      )}

      <div className={cn(shellContent, "lg:pl-[262px]")}>
        <header className={cn(shellHeader, "backdrop-blur print:hidden")}>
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
              onClick={() => setMobileNav(true)}
              aria-label="Open navigation"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground sm:h-8 sm:w-8 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="hidden min-w-0 items-center gap-2 md:flex">
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[11px] font-medium">{pageLabel}</p>
                <p className="truncate text-[9.5px] text-muted-foreground">Registration Base &amp; Verification Authority</p>
              </div>
            </div>

            <div className="order-last w-full sm:order-none sm:ml-4 sm:w-auto sm:max-w-sm sm:flex-1">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student, ref or institution…"
                  aria-label="Search M&E workspace"
                  className="h-9 w-full rounded-xl border border-input bg-card pl-8 pr-2 text-sm font-normal text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30"
                />
              </div>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <Link
                to="/me/queue"
                className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[10.5px] font-medium sm:inline-flex"
              >
                <Users className="h-3 w-3 text-muted-foreground" />
                Reg Base {counts.registrationBase}
                <span className="text-border">|</span>
                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                Prog Base {counts.programmeBase}
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPanel(panel === "alerts" ? null : "alerts")}
                  aria-label="M&E alerts"
                  className="relative flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground sm:h-8 sm:w-8"
                >
                  <Bell className="h-3.5 w-3.5" />
                  {counts.pending > 0 && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />}
                </button>
                {panel === "alerts" && (
                  <div className="shell-dropdown">
                    <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                      Verification queue
                    </p>
                    <ul className="mt-2 space-y-1.5 text-[11.5px]">
                      <li className="rounded-md bg-secondary/50 px-2.5 py-1.5">
                        {counts.pending} registrations awaiting M&amp;E verification
                      </li>
                      <li className="rounded-md bg-secondary/50 px-2.5 py-1.5">
                        {counts.returned} returned for correction · {counts.exceptions} exceptions
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              <Emblem height={58} />
            </div>
          </div>
        </header>

        <main className={shellPage}>{children}</main>
      </div>
    </div>
  );
}

export function MeShell({ children }: { children: ReactNode }) {
  return (
    <MeProvider>
      <Frame>{children}</Frame>
    </MeProvider>
  );
}
