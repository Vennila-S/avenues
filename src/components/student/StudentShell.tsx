"use client";

import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@/lib/router";
import {
  Bell,
  CheckCircle2,
  ChevronDown,
  Clock,
  LogOut,
  Menu,
  RotateCcw,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";
import { StudentProvider, useStudent } from "@/components/student/StudentProvider";
import { useAuth } from "@/lib/AuthContext";
import { WORKSPACE_NAV } from "@/lib/workspaces";
import { STUDENT_DEMO_SCENARIOS, buildDemoUser, resetAllDemoData, writeDemoSession } from "@/lib/demoAuth";
import { cn } from "@/lib/utils";

const NAV = WORKSPACE_NAV.student.groups;

function initialsOf(name?: string) {
  return String(name || "ST")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function SidebarBody({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const { student, refresh } = useStudent();
  const { logout } = useAuth();
  const verified = student?.registration_status === "verified";

  return (
    <div className="flex h-full flex-col">
      <div className="px-1">
        <Link to="/student" onClick={onNavigate} className="inline-flex text-foreground">
          <Logo size={28} />
        </Link>
        <p className="mt-2 pl-[38px] text-[9px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Student workspace
        </p>
      </div>

      <div className="mt-4 rounded-lg border border-border bg-secondary/40 px-3 py-2.5">
        <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-primary">
          {student?.student_ref || "EKH-2026"}
        </p>
        <p className="mt-0.5 truncate text-[11.5px] font-medium leading-snug">
          {student?.full_name || "Student profile"}
        </p>
        <div className="mt-1.5 flex items-center gap-1.5">
          {verified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
              <CheckCircle2 className="h-3 w-3" /> Programme Base · Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-800">
              <Clock className="h-3 w-3" /> Registration Base · Pending M&E
            </span>
          )}
        </div>
      </div>

      <nav className="mt-4 flex-1 space-y-5 overflow-y-auto">
        {NAV.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/70">
              {group.label}
            </p>
            <div className="mt-1.5 space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = item.exact ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    className={cn(
                      "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] transition-colors",
                      active
                        ? "bg-primary/10 font-medium text-primary"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                    )}
                  >
                    {active && <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-primary" />}
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-4 space-y-1 border-t border-border pt-3">
        <button
          type="button"
          onClick={() => {
            resetAllDemoData();
            refresh();
            toast.success("Demo dataset reset to initial sample state");
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[11.5px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset demo data
        </button>
        <button
          type="button"
          onClick={() => logout()}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" /> Switch role / Sign out
        </button>
      </div>
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const { student, sessions, followUps, notifications, programmeSettings, search, setSearch, refresh } = useStudent();
  const { logout, refresh: refreshAuth } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [mobileNav, setMobileNav] = useState(false);
  const [panel, setPanel] = useState<"alerts" | "profile" | null>(null);

  async function switchScenario(email: string, name: string) {
    const nextUser = buildDemoUser({ role: "student", email, fullName: name });
    writeDemoSession(nextUser);
    await refreshAuth();
    refresh();
    setPanel(null);
    toast.success(`Switched to ${name}`);
  }

  const upcomingSessions = sessions.filter((s) => s.status === "scheduled");
  const openFollowUps = followUps.filter((f) => f.status !== "closed");
  const unreadAlerts = notifications.filter((n: any) => !n.read);
  const notificationsOn = programmeSettings?.notificationsEnabled !== false;
  const verified = student?.registration_status === "verified";

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[262px] flex-col overflow-y-auto border-r border-border bg-card px-4 py-5 print:hidden lg:flex">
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
          <div className="absolute inset-y-0 left-0 w-[282px] overflow-y-auto border-r border-border bg-card px-4 py-5">
            <button
              type="button"
              onClick={() => setMobileNav(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            <SidebarBody pathname={pathname} onNavigate={() => setMobileNav(false)} />
          </div>
        </div>
      )}

      <div className="print:pl-0 lg:pl-[262px]">
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur print:hidden">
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
              onClick={() => setMobileNav(true)}
              aria-label="Open navigation"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="hidden min-w-0 items-center gap-2 md:flex">
              <span className="rounded-md border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-primary">
                Avenues
              </span>
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[11px] font-semibold">EKH-IYEP · Student</p>
                <p className="truncate text-[9.5px] text-muted-foreground">
                  {student?.school || "East Khasi Hills District"}
                </p>
              </div>
            </div>

            <div className="order-last w-full sm:order-none sm:ml-4 sm:w-auto sm:max-w-sm sm:flex-1">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter current page…"
                  aria-label="Filter current page"
                  className="h-8 w-full rounded-md border border-input bg-card pl-8 pr-2 text-[11.5px] focus:outline-none focus:ring-2 focus:ring-ring/30"
                />
              </div>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <Link
                to="/student/profile"
                className={cn(
                  "hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-medium sm:inline-flex",
                  verified
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-800",
                )}
              >
                {verified ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                {verified ? "Verified · Programme Base" : "Pending M&E Verification"}
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPanel(panel === "alerts" ? null : "alerts")}
                  aria-label="Notifications"
                  className="relative flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground"
                >
                  <Bell className="h-3.5 w-3.5" />
                  {notificationsOn && (unreadAlerts.length > 0 || upcomingSessions.length > 0 || openFollowUps.length > 0) && (
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
                  )}
                </button>
                {panel === "alerts" && (
                  <div className="absolute right-0 z-50 mt-2 w-[310px] rounded-xl border border-border bg-card p-3 shadow-lg">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                        Notifications ({unreadAlerts.length} unread)
                      </p>
                      <Link
                        to="/student/notifications"
                        onClick={() => setPanel(null)}
                        className="text-[11px] font-medium text-primary hover:underline"
                      >
                        Open all →
                      </Link>
                    </div>
                    {!notificationsOn ? (
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        Notifications are paused in Super Admin Programme Settings.
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-1.5 text-[11.5px]">
                        {notifications.slice(0, 3).map((item: any) => (
                          <li key={item.id} className="rounded-md bg-secondary/50 px-2.5 py-1.5">
                            <p className="font-medium">{item.title}</p>
                            <p className="truncate text-[10.5px] text-muted-foreground">{item.message}</p>
                          </li>
                        ))}
                        <li className="rounded-md bg-secondary/50 px-2.5 py-1.5">
                          Registration: <span className="font-medium">{verified ? "Verified (Programme Base)" : student?.registration_status?.replaceAll("_", " ")}</span> · {upcomingSessions.length} upcoming · {openFollowUps.length} open follow-up(s)
                        </li>
                      </ul>
                    )}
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
                    {initialsOf(student?.full_name)}
                  </span>
                  <span className="hidden text-left leading-tight sm:block">
                    <span className="block max-w-[120px] truncate text-[11px] font-medium">
                      {student?.full_name || "Student"}
                    </span>
                    <span className="block text-[9.5px] text-muted-foreground">{student?.grade || "Student"}</span>
                  </span>
                  <ChevronDown className="h-3 w-3 text-muted-foreground" />
                </button>
                {panel === "profile" && (
                  <div className="absolute right-0 z-50 mt-2 w-[290px] rounded-xl border border-border bg-card p-3 shadow-lg">
                    <p className="text-[12px] font-medium">{student?.full_name}</p>
                    <p className="truncate text-[10.5px] text-muted-foreground">{student?.email}</p>
                    <div className="mt-2.5 border-t border-border pt-2">
                      <p className="mb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                        Switch student situation
                      </p>
                      <div className="space-y-1">
                        {STUDENT_DEMO_SCENARIOS.map((sc) => {
                          const active = String(student?.email || "").toLowerCase() === sc.email.toLowerCase();
                          return (
                            <button
                              key={sc.key}
                              type="button"
                              onClick={() => switchScenario(sc.email, sc.name)}
                              className={cn(
                                "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[11px] transition-colors",
                                active ? "bg-primary/10 font-semibold text-primary" : "hover:bg-secondary",
                              )}
                            >
                              <span className="truncate">{sc.name}</span>
                              <span className="shrink-0 text-[9.5px] text-muted-foreground">{sc.badge}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <Link
                      to="/student/profile"
                      onClick={() => setPanel(null)}
                      className="mt-2.5 flex items-center gap-2 rounded-md border border-border px-2 py-1.5 text-[11.5px] text-muted-foreground hover:text-foreground"
                    >
                      <UserRound className="h-3.5 w-3.5" /> My profile & status
                    </Link>
                    <button
                      type="button"
                      onClick={() => logout()}
                      className="mt-1.5 flex w-full items-center gap-2 rounded-md border border-border px-2 py-1.5 text-[11.5px] text-muted-foreground hover:text-foreground"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Switch role / Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1180px] px-4 py-6 print:px-0 print:py-0 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function StudentShell({ children }: { children: ReactNode }) {
  return (
    <StudentProvider>
      <Frame>{children}</Frame>
    </StudentProvider>
  );
}
