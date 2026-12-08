"use client";

import { Link, useRouterState } from "@/lib/router";
import { Bell, LogOut, Search } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { useAuth } from "@/lib/AuthContext";
import { WORKSPACES, homePathFor, navGroupsFor, workspaceOf, workspaceSubtitle } from "@/lib/workspaces";
import { WorkspaceSearchProvider, useWorkspaceSearch } from "@/lib/workspaceSearch";
import { cn } from "@/lib/utils";

function initialsOf(user) {
  const source = user?.full_name || user?.email || "Avenues";
  return source
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function rowClasses(active) {
  return cn(
    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] transition-colors",
    active
      ? "bg-primary/10 font-medium text-primary"
      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
  );
}

function NavRow({ item, active }) {
  const Icon = item.icon;
  const body = (
    <>
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="truncate">{item.label}</span>
    </>
  );
  if (item.to) {
    return (
      <Link to={item.to} className={rowClasses(active)}>
        {body}
      </Link>
    );
  }
  return (
    <a href={`#${item.anchor}`} className={rowClasses(active)}>
      {body}
    </a>
  );
}

function NavPill({ item, active }) {
  const Icon = item.icon;
  const classes = cn(
    "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors",
    active ? "border-transparent bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground",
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
  const isActive = (item) => (item.to ? pathname.startsWith(item.to) : item.anchor === "dashboard");

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-[252px] shrink-0 flex-col justify-between overflow-y-auto border-r border-border bg-card px-5 py-6 lg:flex">
        <div>
          <Link to={homePathFor(user)} className="inline-flex text-foreground">
            <Logo size={28} />
          </Link>
          <p className="mt-2 pl-[38px] text-[9px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            {workspaceSubtitle(user)}
          </p>

          {groups.map((group) => (
            <div key={group.label} className="mt-7">
              <p className="px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/70">
                {group.label}
              </p>
              <nav className="mt-2 space-y-0.5">
                {group.items.map((item) => (
                  <NavRow key={item.label} item={item} active={isActive(item)} />
                ))}
              </nav>
            </div>
          ))}

          <div className="mt-7">
            <p className="px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/70">
              Account
            </p>
            <nav className="mt-2">
              <button type="button" onClick={() => logout()} className={cn(rowClasses(false), "w-full")}>
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                Sign out
              </button>
            </nav>
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-4">
          <p className="flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            Demo workspace
          </p>
          <p className="mt-1.5 text-[10.5px] leading-snug text-muted-foreground">
            Illustrative data only. Not connected to a production account.
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-8">
            <Link to={homePathFor(user)} className="text-foreground lg:hidden">
              <Logo size={26} wordmark={false} />
            </Link>

            <div className="relative hidden max-w-sm min-w-0 flex-1 sm:block">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search this workspace"
                aria-label="Search this workspace"
                className="h-9 w-full rounded-full border border-border bg-card pl-9 pr-3 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
            </div>

            <div className="ml-auto flex items-center gap-3">
              <span
                aria-hidden="true"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-[9px] top-[9px] h-1.5 w-1.5 rounded-full bg-primary" />
              </span>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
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
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:text-foreground lg:hidden"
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

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8 lg:px-10 lg:py-9">{children}</main>
      </div>
    </div>
  );
}