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
  ClipboardList,
  Compass,
  FileCheck,
  Globe,
  GraduationCap,
  Layers3,
  LayoutDashboard,
  Library,
  Map,
  Menu,
  Users,
  X,
} from "lucide-react";
import { Emblem } from "@/components/brand/Emblem";
import { Logo } from "@/components/brand/Logo";
import { ShellAccount } from "@/components/brand/ShellAccount";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { base44 } from "@/api/base44Client";
import { isBeforeToday, scopedStudents } from "@/lib/counsellor";
import { SyncProvider, useSync } from "@/components/counsellor/SyncStatus";
import { StudentSearch } from "@/components/counsellor/StudentSearch";
import { RestrictedBlock } from "@/components/client/ui";
import { WORKSPACE_NAV, activeNavLabel, homePathFor, workspaceOf } from "@/lib/workspaces";
import { hasRbacPermission } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import {
  shellAside,
  shellAsidePad,
  shellHeader,
  shellContent,
  shellMain,
  shellPage,
  shellMobileDrawer,
  shellAsideInner,
  shellSidebarLogo,
  shellNavGroupLabel,
  shellNavLink,
  shellSidebarCard,
  shellSidebarMuted,
} from "@/lib/shellStyles";

const NAV = WORKSPACE_NAV.counsellor.groups;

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
      <div className={shellSidebarLogo}>
        <Link to="/counsellor" onClick={onNavigate} className="block w-full">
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

        <ShellAccount
          name={user?.full_name}
          email={user?.email}
          roleLabel="Career counsellor"
          detail={user?.data?.institution || "District Career Cell"}
          onSignOut={() => logout()}
          footnote={
            drafts.length
              ? `${drafts.length} draft${drafts.length > 1 ? "s" : ""} held on this device`
              : "Illustrative demonstration records"
          }
        />
      </div>
    </div>
  );
}

function TopBar({ onMenu, pageLabel }) {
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
            <p className="truncate text-[9.5px] text-muted-foreground">
              East Khasi Hills District · Career guidance & counselling
            </p>
          </div>
        </div>

        <div className="order-last w-full sm:order-none sm:ml-4 sm:w-auto sm:flex-1">
          <StudentSearch />
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => setPanel(panel === "alerts" ? null : "alerts")}
              aria-label="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground sm:h-8 sm:w-8"
            >
              <Bell className="h-3.5 w-3.5" />
              {unacknowledged.length > 0 && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
              )}
            </button>
            {panel === "alerts" && (
              <div className="shell-dropdown">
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

          <Emblem height={58} />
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
  const pageLabel = activeNavLabel(pathname, "counsellor", "Counsellor");
  const [mobileNav, setMobileNav] = useState(false);

  if (user && workspaceOf(user) !== "counsellor") {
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
              user={user}
              logout={logout}
              onNavigate={() => setMobileNav(false)}
            />
          </div>
        </div>
      )}

      <div className={cn(shellContent, "lg:pl-[262px]")}>
        <TopBar onMenu={() => setMobileNav(true)} pageLabel={pageLabel} />
        <main className={shellPage}>{children}</main>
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