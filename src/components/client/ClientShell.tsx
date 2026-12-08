"use client";

import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "@/lib/router";
import {
  Bell,
  Building2,
  ChevronDown,
  ClipboardCheck,
  Compass,
  FileDown,
  Gauge,
  Globe2,
  Handshake,
  HeartHandshake,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPinned,
  Menu,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserRound,
  X,
} from "lucide-react";
import { canView } from "@/lib/client-permissions";
import { useAuth } from "@/lib/AuthContext";
import { useClient } from "@/components/client/ClientProvider";
import { FilterBar } from "@/components/client/FilterBar";
import { Chip, LoadingBlock, RestrictedBlock } from "@/components/client/ui";
import { prettyDateTime } from "@/lib/client-model";
import { cn } from "@/lib/utils";

const NAV = [
  {
    label: "1 · Executive overview",
    items: [{ to: "/client", label: "Programme overview", icon: LayoutDashboard, exact: true, view: "overview" }],
  },
  {
    label: "2 · Participation & cohorts",
    items: [
      { to: "/client/registration", label: "Registration & programme base", icon: ClipboardCheck, view: "participation" },
      { to: "/client/coverage", label: "Coverage & participation", icon: MapPinned, view: "participation" },
      { to: "/client/demographics", label: "Geography & demographics", icon: Globe2, view: "participation" },
      { to: "/client/equity", label: "Equity, language & access", icon: Scale, view: "participation" },
    ],
  },
  {
    label: "3 · Assessments & outcomes",
    items: [
      { to: "/client/assessments", label: "Assessment progress", icon: Sparkles, view: "assessment" },
      { to: "/client/profiles", label: "Profile & career insights", icon: Compass, view: "assessment" },
      { to: "/client/impact", label: "Programme impact", icon: TrendingUp, view: "impact" },
    ],
  },
  {
    label: "4 · Counselling & mentorship",
    items: [
      { to: "/client/counselling", label: "Counselling & engagement", icon: HeartHandshake, view: "counselling" },
      { to: "/client/helpdesk", label: "Career cell & helpdesk", icon: LifeBuoy, view: "counselling" },
      { to: "/client/staffing", label: "Counsellor staffing", icon: Gauge, view: "counselling" },
      { to: "/client/mentorship", label: "Mentorship & exposure", icon: Handshake, view: "counselling" },
    ],
  },
  {
    label: "5 · Deliverables & governance",
    items: [{ to: "/client/governance", label: "Quality & governance", icon: ShieldCheck, view: "governance" }],
  },
  {
    label: "Evidence",
    items: [{ to: "/client/reports", label: "Reports & downloads", icon: FileDown }],
  },
];

const PAGES = {
  "/client": { title: "Programme Overview", crumb: "Executive overview" },
  "/client/registration": { title: "Registration & Programme Base", crumb: "Participation & cohorts" },
  "/client/coverage": { title: "Student Coverage & Participation", crumb: "Participation & cohorts" },
  "/client/demographics": { title: "Geography & Demographics", crumb: "Participation & cohorts" },
  "/client/equity": { title: "Equity, Language & Access", crumb: "Participation & cohorts" },
  "/client/assessments": { title: "Assessment Progress", crumb: "Assessments & outcomes" },
  "/client/profiles": { title: "Profile & Career Insights", crumb: "Assessments & outcomes" },
  "/client/impact": { title: "Programme Impact", crumb: "Assessments & outcomes" },
  "/client/counselling": { title: "Counselling & Student Engagement", crumb: "Counselling & mentorship" },
  "/client/helpdesk": { title: "Career Cell & Helpdesk", crumb: "Counselling & mentorship" },
  "/client/staffing": { title: "Counsellor Staffing & Utilisation", crumb: "Counselling & mentorship" },
  "/client/mentorship": { title: "Mentorship & Career Exposure", crumb: "Counselling & mentorship" },
  "/client/governance": { title: "Deliverables, Quality & Governance", crumb: "Deliverables & governance" },
  "/client/reports": { title: "Reports & Downloads", crumb: "Reports & downloads" },
  "/client/report-preview": { title: "Report Preview", crumb: "Report preview" },
  "/client/profile": { title: "Client Profile & Access", crumb: "Profile & access" },
};

function Mark({ size = 30 }) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[9px]"
      style={{ width: size, height: size }}
    >
      <span className="absolute inset-0 bg-gradient-to-br from-primary to-ink" />
      <span className="relative h-[40%] w-[40%] rotate-45 rounded-[3px] border border-white/80" />
    </span>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <Mark />
      <div className="min-w-0">
        <p className="font-heading text-[14px] font-semibold leading-none tracking-tight">Avenues</p>
        <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">EKH-IYEP</p>
      </div>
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
      <div className="px-4 pb-4 pt-5">
        <Brand />
      </div>

      <div className="mx-3 rounded-lg border border-border bg-secondary/40 px-3 py-2.5">
        <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Client portal</p>
        <p className="mt-1 text-[11.5px] font-medium leading-snug">
          {(model.scope.districts || []).join(", ") || "East Khasi Hills District"}
        </p>
        <div className="mt-2 flex items-center gap-1.5">
          <Chip tone="positive">Read-only access</Chip>
        </div>
      </div>

      <nav className="mt-4 flex-1 overflow-y-auto px-2 pb-4">
        {NAV.map((group) => ({ ...group, items: group.items.filter((item) => !item.view || canView(model.permissions, item.view)) }))
          .filter((group) => group.items.length > 0)
          .map((group) => (
          <div key={group.label} className="mb-4">
            <p className="px-2 pb-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/80">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item);
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      onClick={onNavigate}
                      className={cn(
                        "group flex items-start gap-2.5 rounded-md px-2 py-2 text-[12px] leading-snug transition-colors",
                        active
                          ? "bg-card font-semibold text-foreground shadow-[0_1px_2px_hsl(var(--foreground)/0.05)]"
                          : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
                      )}
                    >
                      <Icon
                        className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", active ? "text-primary" : "text-muted-foreground/70")}
                        aria-hidden="true"
                      />
                      <span className="min-w-0">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>


      <div className="border-t border-border px-3 py-3">
        <Link
          to="/client/profile"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-md px-1 py-1 hover:bg-card"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-[11px] font-semibold">
            {(user?.full_name || "CP").slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[11.5px] font-medium">{user?.full_name || "Programme representative"}</span>
            <span className="block truncate text-[10px] text-muted-foreground">
              {user?.data?.designation || user?.data?.organisation || "Avenues · Client"}
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => logout()}
          className="mt-2 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-card hover:text-foreground"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign out
        </button>
      </div>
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
        className="h-8 w-full rounded-md border border-border bg-card pl-8 pr-2 text-[11.5px] placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30"
      />
      {open && results.length > 0 && (
        <div className="absolute left-0 right-0 top-9 z-50 overflow-hidden rounded-lg border border-border bg-card shadow-xl">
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
  const { user, logout } = useAuth();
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
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur print:hidden">
      {panel && (
        <button type="button" aria-label="Close menu" onClick={() => setPanel(null)} className="fixed inset-0 z-40 cursor-default" />
      )}
      <div className="relative z-50 mx-auto flex w-full max-w-[1320px] flex-wrap items-center gap-2.5 px-4 py-2.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onMenu}
          className="rounded-md border border-border p-1.5 text-muted-foreground lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <Building2 className="h-3 w-3" aria-hidden="true" />
            {districtLabel}
            <span className="text-border">|</span>
            <span className="text-primary">{page.crumb}</span>
          </p>
          <h1 className="mt-0.5 truncate font-heading text-[15px] font-semibold tracking-tight">{page.title}</h1>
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

        <button
          type="button"
          onClick={() => setPanel(panel === "alerts" ? null : "alerts")}
          className="relative rounded-md border border-border bg-card p-1.5 text-muted-foreground hover:text-foreground"
          aria-label="Programme alerts"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {alerts.length > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
              {alerts.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setPanel(panel === "profile" ? null : "profile")}
          className="flex items-center gap-1.5 rounded-md border border-border bg-card px-1.5 py-1 hover:border-primary/40"
          aria-label="Client profile"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-secondary text-[9px] font-semibold">
            {(user?.full_name || "CP").slice(0, 2).toUpperCase()}
          </span>
          <ChevronDown className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
        </button>

        {panel === "alerts" && (
          <div className="absolute right-4 top-[52px] w-[330px] overflow-hidden rounded-xl border border-border bg-card shadow-xl sm:right-6 lg:right-8">
            <div className="border-b border-border px-3.5 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Programme alerts</p>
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

        {panel === "profile" && (
          <div className="absolute right-4 top-[52px] w-[250px] overflow-hidden rounded-xl border border-border bg-card shadow-xl sm:right-6 lg:right-8">
            <div className="border-b border-border px-3.5 py-3">
              <p className="text-[12px] font-semibold">{user?.full_name || "Programme representative"}</p>
              <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">{user?.email || "—"}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                <Chip tone="positive">Read-only</Chip>
                <Chip tone="neutral">Client</Chip>
              </div>
            </div>
            <Link
              to="/client/profile"
              onClick={() => setPanel(null)}
              className="flex items-center gap-2 px-3.5 py-2.5 text-[11.5px] hover:bg-secondary/60"
            >
              <UserRound className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              Profile & access information
            </Link>
            <Link
              to="/client/reports"
              onClick={() => setPanel(null)}
              className="flex items-center gap-2 px-3.5 py-2.5 text-[11.5px] hover:bg-secondary/60"
            >
              <FileDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              Reports & downloads
            </Link>
            <button
              type="button"
              onClick={() => logout()}
              className="flex w-full items-center gap-2 border-t border-border px-3.5 py-2.5 text-left text-[11.5px] text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

function BootScreen({ label }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background px-6">
      <Brand />
      <LoadingBlock label={label} />
    </div>
  );
}

function StateScreen({ children }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-6">
      <Brand />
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
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[264px] border-r border-border bg-card print:hidden lg:block">
        <SidebarBody pathname={location.pathname} />
      </aside>

      {mobileNav && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close navigation" onClick={() => setMobileNav(false)} className="absolute inset-0 bg-ink/40" />
          <div className="absolute inset-y-0 left-0 w-[272px] border-r border-border bg-card">
            <div className="flex items-center justify-between px-3 pt-3">
              <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Navigation</span>
              <button type="button" onClick={() => setMobileNav(false)} className="rounded p-1 text-muted-foreground">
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
        <main className="mx-auto w-full max-w-[1320px] px-4 py-6 print:px-0 print:py-0 sm:px-6 lg:px-8">{children}</main>
        <footer className="mx-auto w-full max-w-[1320px] px-4 pb-8 text-[10.5px] leading-relaxed text-muted-foreground sm:px-6 lg:px-8">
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