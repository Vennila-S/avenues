"use client";

import { Link, useRouterState } from "@/lib/router";
import { Bell, LogOut, Search } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { useAuth } from "@/lib/AuthContext";
import { WORKSPACES, homePathFor, navGroupsFor, workspaceOf } from "@/lib/workspaces";
import { WorkspaceSearchProvider, useWorkspaceSearch } from "@/lib/workspaceSearch";
import { cn } from "@/lib/utils";
import {
  shellAside,
  shellAsidePad,
  shellHeader,
  shellNavGroupLabel,
  shellNavLink,
  shellPage,
  shellSidebarAction,
  shellAsideInner,
  shellSidebarLogo,
  shellSidebarMuted,
} from "@/lib/shellStyles";

function initialsOf(user) {
  const source = user?.full_name || user?.email || "Avenues";
  return source
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function NavRow({ item, active }) {
  const Icon = item.icon;
  const body = (
    <>
      {active && <span className="shell-nav-active-bar" />}
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="truncate">{item.label}</span>
    </>
  );
  const className = shellNavLink(active);
  if (item.to) {
    return (
      <Link to={item.to} className={className}>
        {body}
      </Link>
    );
  }
  return (
    <a href={`#${item.anchor}`} className={className}>
      {body}
    </a>
  );
}

function NavPill({ item, active }) {
  const Icon = item.icon;
  const classes = cn(
    "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-all duration-200",
    active
      ? "border-transparent bg-primary text-primary-foreground shadow-[0_2px_8px_rgba(180,90,40,0.22)]"
      : "border-border/80 bg-card text-muted-foreground hover:border-border hover:text-foreground",
  );
  if (item.to) {
    return (
      <Link to={item.to} className={classes}>
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        {item.label}
      </Link>
    );
  }
  return (
    <a href={`#${item.anchor}`} className={classes}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {item.label}
    </a>
  );
}

export function AppShell({ children }) {
  return (
    <WorkspaceSearchProvider>
      <Shell>{children}</Shell>
    </WorkspaceSearchProvider>
  );
}

function Shell({ children }) {
  const { user, logout } = useAuth();
  const { query, setQuery } = useWorkspaceSearch();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const groups = navGroupsFor(user);
  const mine = WORKSPACES.find((workspace) => workspace.key === workspaceOf(user));
  const isActive = (item) => item.to ? pathname === item.to : false;

  return (
    <div className="flex min-h-screen bg-background">
      <aside className={cn("sticky top-0 hidden h-screen w-[256px] shrink-0 flex-col overflow-y-auto lg:flex", shellAside, shellAsidePad)}>
        <div className={shellSidebarLogo}>
          <Link to={homePathFor(user)} className="block w-full">
            <Logo fullWidth height={52} />
          </Link>
        </div>

        <div className={cn("flex min-h-0 flex-1 flex-col justify-between", shellAsideInner)}>
          <div>
            {groups.map((group) => (
              <div key={group.label} className="mt-7">
                <p className={shellNavGroupLabel}>{group.label}</p>
                <nav className="mt-2 space-y-1">
                  {group.items.map((item) => (
                    <NavRow key={item.label} item={item} active={isActive(item)} />
                  ))}
                </nav>
              </div>
            ))}

            <div className="mt-7">
              <p className={shellNavGroupLabel}>Account</p>
              <nav className="mt-2">
                <button type="button" onClick={() => logout()} className={shellSidebarAction}>
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Sign out
                </button>
              </nav>
            </div>
          </div>

          <div className="mt-8 border-t border-white/25 pt-4">
            <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-sidebar-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-sidebar-foreground" aria-hidden="true" />
              Demo workspace
            </p>
            <p className={cn("mt-1.5 text-[12px] font-normal leading-snug", shellSidebarMuted)}>
              Illustrative data only. Not connected to a production account.
            </p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className={shellHeader}>
          <div className="flex items-center gap-3 px-4 py-3.5 sm:px-8">
            <Link to={homePathFor(user)} className="text-foreground lg:hidden">
              <Logo height={48} />
            </Link>

            <div className="relative hidden max-w-sm min-w-0 flex-1 sm:block">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search this workspace"
                aria-label="Search this workspace"
                className="h-9 w-full rounded-full border border-border/80 bg-card pl-9 pr-3 text-sm font-normal text-foreground shadow-[var(--surface-shadow-sm)] placeholder:text-muted-foreground/80 transition-[border-color,box-shadow] duration-200 focus:outline-none focus:ring-2 focus:ring-ring/25 focus:border-primary/35"
              />
            </div>

            <div className="ml-auto flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border/80 bg-card text-muted-foreground shadow-[var(--surface-shadow-sm)]"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-[9px] top-[9px] h-1.5 w-1.5 rounded-full bg-primary" />
              </span>
              <div className="flex items-center gap-2.5 rounded-full border border-border/70 bg-card py-1 pl-1 pr-3 shadow-[var(--surface-shadow-sm)]">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">
                  {initialsOf(user)}
                </span>
                <div className="hidden leading-tight sm:block">
                  <p className="text-[12.5px] font-medium">{user?.full_name || "Avenues member"}</p>
                  <p className="text-[10.5px] text-muted-foreground">{mine?.label || "Member"}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => logout()}
                aria-label="Sign out"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border/80 bg-card text-muted-foreground shadow-[var(--surface-shadow-sm)] transition-colors hover:text-foreground lg:hidden"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto px-3 pb-3 lg:hidden">
            {groups.flatMap((group) => group.items).map((item) => (
              <NavPill key={item.label} item={item} active={isActive(item)} />
            ))}
          </div>
        </header>

        <main className={cn(shellPage, "flex-1")}>{children}</main>
      </div>
    </div>
  );
}
