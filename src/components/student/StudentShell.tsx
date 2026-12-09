"use client";

import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@/lib/router";
import {
  Bell,
  CheckCircle2,
  Clock,
  Menu,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Emblem } from "@/components/brand/Emblem";
import { Logo } from "@/components/brand/Logo";
import { ShellAccount } from "@/components/brand/ShellAccount";
import { StudentMobileNav } from "@/components/student/StudentMobileNav";
import { StudentProvider, useStudent } from "@/components/student/StudentProvider";
import { RestrictedBlock, btn } from "@/components/client/ui";
import { useAuth } from "@/lib/AuthContext";
import { WORKSPACE_NAV, homePathFor } from "@/lib/workspaces";
import { hasRbacPermission } from "@/lib/rbac";
import { STUDENT_DEMO_SCENARIOS, buildDemoUser, resetAllDemoData, writeDemoSession } from "@/lib/demoAuth";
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
} from "@/lib/shellStyles";

const NAV = WORKSPACE_NAV.student.groups;

function SidebarBody({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const { student, refresh } = useStudent();
  const { user, logout } = useAuth();
  const verified = student?.registration_status === "verified";

  return (
    <div className="flex h-full flex-col">
      <div className="flex justify-center px-1">
        <Link to="/student" onClick={onNavigate} className="inline-flex">
          <Logo height={56} />
        </Link>
      </div>

      <div className={cn("mt-4", shellSidebarCard)}>
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-sidebar-foreground/80">
          {student?.student_ref || "EKH-2026"}
        </p>
        <p className="mt-0.5 truncate text-[13px] font-medium leading-snug text-sidebar-foreground">
          {student?.full_name || "Student profile"}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {verified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-normal text-sidebar-foreground">
              <CheckCircle2 className="h-3 w-3" /> Programme Base · Verified
            </span>
          ) : (
            <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-normal text-sidebar-foreground">
              <Clock className="h-3 w-3 shrink-0" /> Registration Base · Pending M&E
            </span>
          )}
        </div>
      </div>

      <nav className="avenues-scroll mt-4 flex-1 space-y-5 overflow-y-auto">
        {NAV.map((group) => (
          <div key={group.label}>
            <p className={shellNavGroupLabel}>{group.label}</p>
            <div className="mt-2 space-y-1">
              {group.items
                .filter((item: any) => !item.rbacKey || hasRbacPermission("student", item.rbacKey, "view"))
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
        <button
          type="button"
          onClick={() => {
            resetAllDemoData();
            refresh();
            toast.success("Demo dataset reset to initial sample state");
          }}
          className={shellSidebarAction}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset demo data
        </button>
        <ShellAccount
          name={student?.full_name || user?.full_name}
          email={student?.email || user?.email}
          roleLabel="Student"
          detail={student?.grade || student?.school}
          onSignOut={() => logout()}
          signOutLabel="Switch role / Sign out"
          className="mt-0 border-t-0 pt-2"
        />
      </div>
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const { allowed, student, sessions, followUps, notifications, programmeSettings, search, setSearch } = useStudent();
  const { user } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [mobileNav, setMobileNav] = useState(false);
  const [panel, setPanel] = useState<"alerts" | null>(null);

  if (!allowed) {
    return (
      <div className={cn(shellMain, "flex items-center justify-center px-4 py-12")}>
        <div className="w-full max-w-lg space-y-4">
          <RestrictedBlock
            title="This workspace is restricted to Student accounts."
            message="Use your own workspace navigation or switch roles at Sign In to preview a Student journey."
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

  const upcomingSessions = sessions.filter((s) => s.status === "scheduled");
  const openFollowUps = followUps.filter((f) => f.status !== "closed");
  const unreadAlerts = notifications.filter((n: any) => !n.read);
  const notificationsOn = programmeSettings?.notificationsEnabled !== false;
  const verified = student?.registration_status === "verified";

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
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-white/30 text-sidebar-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            <SidebarBody pathname={pathname} onNavigate={() => setMobileNav(false)} />
          </div>
        </div>
      )}

      <div className="print:pl-0 lg:pl-[262px]">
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
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0 flex-1 leading-tight lg:hidden">
              <p className="truncate text-[12px] font-medium">EKH-IYEP · Student</p>
              <p className="truncate text-[10px] text-muted-foreground">{student?.school || "East Khasi Hills"}</p>
            </div>

            <div className="hidden min-w-0 leading-tight md:block">
              <p className="truncate text-[11px] font-medium">EKH-IYEP · Student</p>
              <p className="truncate text-[9.5px] text-muted-foreground">
                {student?.school || "East Khasi Hills District"}
              </p>
            </div>

            <div className="order-last w-full min-w-0 sm:order-none sm:ml-4 sm:w-auto sm:max-w-sm sm:flex-1">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter this page…"
                  aria-label="Filter current page"
                  className="h-10 w-full rounded-xl border border-input bg-card pl-8 pr-2 text-sm font-normal text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 sm:h-9"
                />
              </div>
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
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
                {verified ? "Verified" : "Pending M&E"}
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPanel(panel === "alerts" ? null : "alerts")}
                  aria-label="Notifications"
                  className="relative flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground sm:h-8 sm:w-8"
                >
                  <Bell className="h-3.5 w-3.5" />
                  {notificationsOn && (unreadAlerts.length > 0 || upcomingSessions.length > 0 || openFollowUps.length > 0) && (
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
                  )}
                </button>
                {panel === "alerts" && (
                  <div className="shell-dropdown">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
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

              <Emblem height={58} />
            </div>
          </div>
        </header>

        <main className="avenues-page student-mobile-pad mx-auto w-full max-w-[1180px] px-3 py-4 print:px-0 print:py-0 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      <StudentMobileNav />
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
