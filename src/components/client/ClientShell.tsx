"use client";

import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "@/lib/router";
import {
  Bell,
  Building2,
  ClipboardCheck,
  FileDown,
  Globe2,
  HeartHandshake,
  LayoutDashboard,
  MapPinned,
  Menu,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import { Emblem } from "@/components/brand/Emblem";
import { Logo } from "@/components/brand/Logo";
import { ShellAccount } from "@/components/brand/ShellAccount";
import { canView } from "@/lib/client-permissions";
import { useAuth } from "@/lib/AuthContext";
import { useClient } from "@/components/client/ClientProvider";
import { FilterBar } from "@/components/client/FilterBar";
import { Chip, LoadingBlock, RestrictedBlock } from "@/components/client/ui";
import { prettyDateTime } from "@/lib/client-model";
import { cn } from "@/lib/utils";
import {
  shellAside,
  shellHeader,
  shellMain,
  shellMobileDrawer,
  shellNavGroupLabel,
  shellNavLink,
  shellSidebarCard,
  shellSidebarMuted,
} from "@/lib/shellStyles";

// Nav limited to AVENUES PDF Client role (§6): live dashboards, Reg/Prog Base,
// participation, assessments, counselling aggregates, impact, filters, reports.
const NAV = [
  { to: "/client", label: "Programme overview", icon: LayoutDashboard, exact: true, view: "overview" },
  { to: "/client/registration", label: "Registration & programme base", icon: ClipboardCheck, view: "participation" },
  { to: "/client/coverage", label: "Coverage & participation", icon: MapPinned, view: "participation" },
  { to: "/client/demographics", label: "Geography & demographics", icon: Globe2, view: "participation" },
  { to: "/client/assessments", label: "Assessment progress", icon: Sparkles, view: "assessment" },
  { to: "/client/impact", label: "Programme impact", icon: TrendingUp, view: "impact" },
  { to: "/client/counselling", label: "Counselling & engagement", icon: HeartHandshake, view: "counselling" },
  { to: "/client/reports", label: "Reports & downloads", icon: FileDown },
];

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
      <div className="flex justify-center px-1">
        <Link to="/client" onClick={onNavigate} className="inline-flex">
          <Logo height={56} />
        </Link>
      </div>

      <div className={cn("mt-4", shellSidebarCard)}>
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-sidebar-foreground">Client portal</p>
        <p className="mt-1 text-[13px] font-medium leading-snug text-sidebar-foreground">
          {(model.scope.districts || []).join(", ") || "East Khasi Hills District"}
        </p>
        <div className="mt-2 flex items-center gap-1.5">
          <Chip tone="positive">Read-only access</Chip>
        </div>
      </div>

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
  );
}

function SearchBox() {
  const { model, update } = useClient();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (term.length < 2) return [];
    const rows = [];
    model.options.institutions
      .filter((name) => name.toLowerCase().includes(term))
      .slice(0, 5)
      .forEach((name) => rows.push({ kind: "Institution", value: name, filter: { institution: name } }));
    model.options.blocks
      .filter((name) => name.toLowerCase().includes(term))
      .slice(0, 3)
      .forEach((name) => rows.push({ kind: "Block", value: name, filter: { block: name } }));
    model.options.districts
      .filter((name) => name.toLowerCase().includes(term))
      .slice(0, 2)
      .forEach((name) => rows.push({ kind: "District", value: name, filter: { district: name } }));
    return rows.slice(0, 7);
  }, [query, model]);

  const pick = (row) => {
    update(row.filter);
    setQuery("");
    setOpen(false);
    navigate({ to: "/client/coverage" });
  };

  return (
    <div className="relative w-full max-w-[300px]">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Search permitted records…"
        aria-label="Search permitted programme records"
        className="h-9 w-full rounded-xl border border-border bg-card pl-8 pr-2 text-sm font-normal text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30"
      />
      {open && results.length > 0 && (
        <div className="absolute left-0 right-0 top-9 z-50 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-lg border border-border bg-card shadow-xl">
          {results.map((row) => (
            <button
              key={`${row.kind}-${row.value}`}
              type="button"
              onMouseDown={() => pick(row)}
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[11.5px] hover:bg-secondary"
            >
              <span className="min-w-0 truncate">{row.value}</span>
              <span className="shrink-0 text-[9px] uppercase tracking-[0.12em] text-muted-foreground">{row.kind}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function TopBar({ pathname, onMenu }) {
  const { model, refresh, status } = useClient();
  const [panel, setPanel] = useState(null);

  const page = PAGES[pathname] || { title: "Client portal", crumb: "Programme" };
  const districtLabel = (model.scope.districts || []).join(", ") || "East Khasi Hills District";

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
          <p className="flex items-center gap-1.5 text-[9.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            <Building2 className="h-3 w-3" aria-hidden="true" />
            {districtLabel}
            <span className="text-border">|</span>
            <span className="text-primary">{page.crumb}</span>
          </p>
          <h1 className="mt-0.5 truncate font-heading text-[15px] font-medium tracking-tight">{page.title}</h1>
        </div>

        <div className="hidden md:block">
          <SearchBox />
        </div>

        <div className="hidden items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 xl:flex">
          <span className={cn("h-1.5 w-1.5 rounded-full", status === "refreshing" ? "animate-pulse bg-amber-500" : "bg-emerald-500")} />
          <span className="text-[10px] text-muted-foreground">
            Data last updated <span className="font-medium text-foreground">{prettyDateTime(model.meta.generatedAt)}</span>
          </span>
          <button
            type="button"
            onClick={refresh}
            className="ml-1 rounded p-0.5 text-muted-foreground hover:text-primary"
            aria-label="Refresh programme data"
            title="Refresh programme data"
          >
            <RefreshCw className={cn("h-3 w-3", status === "refreshing" && "animate-spin")} aria-hidden="true" />
          </button>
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
      <aside className={cn("fixed inset-y-0 left-0 z-20 hidden w-[264px] overflow-y-auto print:hidden lg:block", shellAside, "px-4 py-5")}>
        <SidebarBody pathname={location.pathname} />
      </aside>

      {mobileNav && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close navigation" onClick={() => setMobileNav(false)} className="absolute inset-0 bg-ink/40" />
          <div className={cn(shellMobileDrawer, "w-[min(18rem,88vw)]", "px-4 py-5")}>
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

      <div className="print:pl-0 lg:pl-[264px]">
        <TopBar pathname={location.pathname} onMenu={() => setMobileNav(true)} />
        <FilterBar />
        <main className="avenues-page mx-auto w-full max-w-[1320px] px-3 py-4 print:px-0 print:py-0 sm:px-6 sm:py-6 lg:px-8">{children}</main>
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