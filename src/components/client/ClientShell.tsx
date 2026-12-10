"use client";

import { useMemo, useState } from "react";
import { Link, useLocation } from "@/lib/router";
import {
  Bell,
  Menu,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { Emblem } from "@/components/brand/Emblem";
import { Logo } from "@/components/brand/Logo";
import { ShellAccount } from "@/components/brand/ShellAccount";
import { canView } from "@/lib/client-permissions";
import { useAuth } from "@/lib/AuthContext";
import { useClient } from "@/components/client/ClientProvider";
import { WORKSPACE_NAV, activeNavLabel } from "@/lib/workspaces";
import { FilterBar } from "@/components/client/FilterBar";
import { LoadingBlock, RestrictedBlock } from "@/components/client/ui";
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
  shellSidebarLogo,
} from "@/lib/shellStyles";

// Nav limited to AVENUES PDF Client role (§6): live dashboards, Reg/Prog Base,
// participation, assessments, counselling aggregates, impact, filters, reports.
const CLIENT_VIEW_BY_PATH = {
  "/client": "overview",
  "/client/registration": "participation",
  "/client/coverage": "participation",
  "/client/demographics": "participation",
  "/client/assessments": "assessment",
  "/client/impact": "impact",
  "/client/counselling": "counselling",
};

const NAV = (WORKSPACE_NAV.client.groups || []).flatMap((group) =>
  (group.items || []).map((item) => ({
    ...item,
    view: CLIENT_VIEW_BY_PATH[item.to],
  })),
);

const PAGES = {
  "/client": { title: "Programme Overview", crumb: "Executive overview" },
  "/client/registration": { title: "Registration & Programme Base", crumb: "Participation & cohorts" },
  "/client/coverage": { title: "Student Coverage & Participation", crumb: "Participation & cohorts" },
  "/client/demographics": { title: "Geography & Demographics", crumb: "Participation & cohorts" },
  "/client/assessments": { title: "Assessment Progress", crumb: "Assessments & outcomes" },
  "/client/impact": { title: "Programme Impact", crumb: "Assessments & outcomes" },
  "/client/counselling": { title: "Counselling & Student Engagement", crumb: "Counselling & engagement" },
  "/client/reports": { title: "Reports & Downloads", crumb: "Reports & downloads" },
  "/client/report-preview": { title: "Report Preview", crumb: "Report preview" },
  "/client/profile": { title: "Client Profile & Access", crumb: "Profile & access" },
};

function BootBrand() {
  return (
    <div className="flex flex-col items-center gap-2">
      <Logo height={56} />
      <p className="text-[9px] font-medium uppercase tracking-[0.2em] text-muted-foreground">EKH-IYEP</p>
    </div>
  );
}

function isActive(pathname, item) {
  if (item.exact) return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

function SidebarBody({ pathname, onNavigate }) {
  const { user, logout } = useAuth();
  const { model } = useClient();

  return (
    <div className="flex h-full flex-col">
      <div className={shellSidebarLogo}>
        <Link to="/client" onClick={onNavigate} className="block w-full">
          <Logo fullWidth height={52} />
        </Link>
      </div>

      <div className={cn("flex min-h-0 flex-1 flex-col", shellAsideInner)}>
        <nav className="avenues-scroll mt-4 flex-1 overflow-y-auto px-2 pb-4">
          <ul className="space-y-1">
            {NAV.filter((item) => !item.view || canView(model.permissions, item.view)).map((item) => {
              const active = isActive(pathname, item);
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <Link to={item.to} onClick={onNavigate} className={shellNavLink(active)}>
                    {active && <span className="shell-nav-active-bar" />}
                    <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="min-w-0 leading-snug">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <ShellAccount
          name={user?.full_name}
          email={user?.email}
          roleLabel="Client"
          detail={user?.data?.designation || user?.data?.organisation || "Avenues · Client"}
          onSignOut={() => logout()}
        />
      </div>
    </div>
  );
}

function TopBar({ pathname, onMenu }) {
  const { model } = useClient();
  const [panel, setPanel] = useState(null);

  const navTitle = activeNavLabel(pathname, "client", "");
  const page = PAGES[pathname] || { title: "Client portal", crumb: "Programme" };
  const pageTitle = navTitle || page.title;

  const alerts = useMemo(() => {
    const rows = [
      {
        key: "verify",
        tone: "caution",
        title: `${model.registration.pending} registrations pending verification`,
        detail: "Awaiting M&E review — excluded from the Programme Base",
        to: "/client/registration",
        count: model.registration.pending,
      },
      {
        key: "assess",
        tone: "info",
        title: `${model.assessment.pending} assessments outstanding`,
        detail: "Assigned to eligible students and not yet completed",
        to: "/client/assessments",
        count: model.assessment.pending,
      },
      {
        key: "follow",
        tone: "critical",
        title: `${model.counselling.followUps.overdue} follow-ups overdue`,
        detail: "Operational follow-up queue",
        to: "/client/counselling",
        count: model.counselling.followUps.overdue,
      },
      {
        key: "docs",
        tone: "violet",
        title: `${model.counselling.documentationPending} group sessions awaiting documentation`,
        detail: "Session records pending submission",
        to: "/client/counselling",
        count: model.counselling.documentationPending,
      },
    ];
    return rows.filter((row) => row.count > 0);
  }, [model]);

  return (
    <header className={cn(shellHeader, "backdrop-blur print:hidden")}>
      {panel && (
        <button type="button" aria-label="Close menu" onClick={() => setPanel(null)} className="fixed inset-0 z-40 cursor-default" />
      )}
      <div className="shell-header-row mx-auto w-full max-w-[1320px] lg:px-8">
        <button
          type="button"
          onClick={onMenu}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground sm:h-8 sm:w-8 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1">
          <p className="text-[9.5px] font-medium uppercase tracking-[0.18em] text-primary">{page.crumb}</p>
          <h1 className="mt-0.5 truncate font-heading text-[15px] font-medium tracking-tight">{pageTitle}</h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPanel(panel === "alerts" ? null : "alerts")}
            className="relative flex h-10 w-10 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground sm:h-8 sm:w-8"
            aria-label="Programme alerts"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {alerts.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-medium text-primary-foreground">
                {alerts.length}
              </span>
            )}
          </button>
          <Emblem height={58} />
        </div>

        {panel === "alerts" && (
          <div className="shell-dropdown right-3 top-full mt-1 overflow-hidden p-0 shadow-xl sm:right-6 lg:right-8">
            <div className="border-b border-border px-3.5 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Programme alerts</p>
            </div>
            {alerts.length === 0 ? (
              <p className="px-3.5 py-5 text-[11.5px] text-muted-foreground">No operational alerts in the selected scope.</p>
            ) : (
              <ul className="divide-y divide-border/70">
                {alerts.map((alert) => (
                  <li key={alert.key}>
                    <Link to={alert.to} onClick={() => setPanel(null)} className="block px-3.5 py-2.5 hover:bg-secondary/60">
                      <p className="text-[11.5px] font-medium leading-snug">{alert.title}</p>
                      <p className="mt-0.5 text-[10.5px] text-muted-foreground">{alert.detail}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="border-t border-border px-3.5 py-2 text-[10px] text-muted-foreground">
              Operational events only — no confidential counselling information.
            </p>
          </div>
        )}

      </div>
    </header>
  );
}

function BootScreen({ label }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background px-6">
      <BootBrand />
      <LoadingBlock label={label} />
    </div>
  );
}

function StateScreen({ children }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-6">
      <BootBrand />
      {children}
    </div>
  );
}

export function ClientShell({ children }) {
  const { status, error, refresh } = useClient();
  const location = useLocation();
  const [mobileNav, setMobileNav] = useState(false);

  if (status === "loading") return <BootScreen label="Loading programme overview…" />;

  if (status === "forbidden") {
    return (
      <StateScreen>
        <RestrictedBlock
          title="Client access required"
          message="This portal is available to authorised client representatives only. This information is restricted and is not available under your current programme access permissions."
        />
        <Link to="/" className="text-[11.5px] font-medium text-primary hover:underline">
          Return to your workspace
        </Link>
      </StateScreen>
    );
  }

  if (status === "error") {
    return (
      <StateScreen>
        <div className="max-w-md text-center">
          <p className="font-heading text-[15px] font-semibold">The programme dataset could not be loaded</p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-semibold text-primary-foreground"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </button>
        </div>
      </StateScreen>
    );
  }

  return (
    <div className={shellMain}>
      <aside className={cn("fixed inset-y-0 left-0 z-20 hidden w-[264px] overflow-y-auto print:hidden lg:block", shellAside, shellAsidePad)}>
        <SidebarBody pathname={location.pathname} />
      </aside>

      {mobileNav && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close navigation" onClick={() => setMobileNav(false)} className="absolute inset-0 bg-ink/40" />
          <div className={cn(shellMobileDrawer, "w-[min(18rem,88vw)]", shellAsidePad)}>
            <div className="flex items-center justify-between pb-2">
              <span className={shellNavGroupLabel}>Navigation</span>
              <button
                type="button"
                onClick={() => setMobileNav(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/30 text-sidebar-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <SidebarBody pathname={location.pathname} onNavigate={() => setMobileNav(false)} />
          </div>
        </div>
      )}

      <div className={cn(shellContent, "lg:pl-[264px]")}>
        <TopBar pathname={location.pathname} onMenu={() => setMobileNav(true)} />
        <FilterBar />
        <main className={cn(shellPage, "max-w-[1320px]")}>{children}</main>
        <footer className="mx-auto w-full max-w-[1320px] px-3 pb-8 text-[10.5px] leading-relaxed text-muted-foreground sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <span>
              Avenues · {`EKH-IYEP`} client monitoring · Read-only access
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Aggregate programme data only — no counselling notes, raw responses or personal identifiers
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}