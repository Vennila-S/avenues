"use client";

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@/lib/router";
import { CalendarPlus, CheckCircle2, ChevronRight, ClipboardList, FileWarning, Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { Metric, Panel, Segmented, Chip, EmptyRow, inputCls, selectCls } from "@/components/counsellor/ui";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { COHORTS, cohortShort, fmtDate, fmtTime, labelFor, pct, toneFor } from "@/lib/counsellor";
import { cn } from "@/lib/utils";

const FILTER_KEYS = ["all", "planned", "completed", "draft"] as const;

function matchesGroupFilter(group: any, filter: string) {
  if (filter === "all") return true;
  if (filter === "planned") return ["planned", "scheduled"].includes(group.status);
  return group.status === filter;
}

function CounsellorGroupsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const search = useSearch<{ tab?: string }>();
  const initialFilter = FILTER_KEYS.includes((search.tab || "") as (typeof FILTER_KEYS)[number])
    ? (search.tab as string)
    : "all";
  const [filter, setFilter] = useState(initialFilter);
  const [cohort, setCohort] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (FILTER_KEYS.includes((search.tab || "") as (typeof FILTER_KEYS)[number])) {
      setFilter(search.tab as string);
    }
  }, [search.tab]);

  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);

  const groups = useMemo(() => {
    const isAdmin = user?.role === "admin" || user?.workspace === "super_admin";
    return groupsQ.items.filter((group) => isAdmin || !group.counsellor_email || group.counsellor_email === user?.email);
  }, [groupsQ.items, user]);

  const filterCounts = useMemo(
    () => ({
      all: groups.length,
      planned: groups.filter((group) => matchesGroupFilter(group, "planned")).length,
      completed: groups.filter((group) => matchesGroupFilter(group, "completed")).length,
      draft: groups.filter((group) => matchesGroupFilter(group, "draft")).length,
    }),
    [groups],
  );

  const tabOptions = useMemo(
    () => [
      { key: "all", label: "All groups", count: filterCounts.all },
      { key: "planned", label: "Planned", count: filterCounts.planned },
      { key: "completed", label: "Completed", count: filterCounts.completed },
      { key: "draft", label: "Drafts", count: filterCounts.draft },
    ],
    [filterCounts],
  );

  const counts = useMemo(
    () => ({
      total: groups.length,
      planned: filterCounts.planned,
      completed: filterCounts.completed,
      invited: groups.reduce((sum, group) => sum + (group.member_count || (group.member_refs || []).length), 0),
      needingDocs: groups.filter((group) => group.status === "completed" && group.documentation_status !== "submitted").length,
      needingFollowUp: groups.filter((group) => group.status === "completed" && group.next_steps).length,
    }),
    [groups, filterCounts],
  );

  const attendanceAverage = useMemo(() => {
    const done = groups.filter((group) => group.status === "completed");
    if (!done.length) return 0;
    return Math.round(done.reduce((sum, group) => sum + (group.attendance_rate || 0), 0) / done.length);
  }, [groups]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return groups.filter((group) => {
      if (!matchesGroupFilter(group, filter)) return false;
      if (cohort && group.cohort !== cohort) return false;
      if (term) {
        const haystack = `${group.name} ${group.group_ref} ${group.institution} ${group.profile_theme}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [groups, filter, cohort, query]);

  function setFilterAndUrl(next: string) {
    setFilter(next);
    navigate({ to: "/counsellor/groups", search: { tab: next } });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Counsellor workspace"
        title="Group counselling"
        actions={
          <Link
            to="/counsellor/groups/new"
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-medium text-primary-foreground hover:bg-primary/90"
          >
            <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Create group
          </Link>
        }
      />

      <OfflineNotice />

      <div className="avenues-grid-kpi">
        <Metric label="Groups formed" value={counts.total} hint={`${counts.planned} planned`} icon={Users} tone="ember" />
        <Metric label="Sessions completed" value={counts.completed} hint="Attendance and outcomes recorded" icon={CheckCircle2} tone="positive" />
        <Metric label="Students invited" value={counts.invited} hint={`Attendance ${attendanceAverage}% on average`} icon={ClipboardList} tone="info" />
        <Metric label="Awaiting documentation" value={counts.needingDocs} hint={`${counts.needingFollowUp} with follow-up actions`} icon={FileWarning} tone="caution" />
      </div>
      <PageRoleSummary>
        Group counselling board — form groups, track institution and cohort coverage, complete sessions, and finish documentation and follow-ups.
      </PageRoleSummary>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Panel eyebrow="Institution progress" title="Coverage by institution">
          <InstitutionProgress groups={groups} />
        </Panel>
        <Panel eyebrow="Cohort progress" title="Sessions by cohort">
          <ul className="space-y-2">
            {COHORTS.map((item) => {
              const list = groups.filter((group) => group.cohort === item.key);
              const done = list.filter((group) => group.status === "completed").length;
              return (
                <li key={item.key}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11.5px]">{item.label}</span>
                    <span className="text-[10.5px] tabular-nums text-muted-foreground">
                      {done}/{list.length} completed
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct(done, Math.max(list.length, 1))}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[10px] leading-snug text-muted-foreground">
            Cohort {cohortShort("ix_x")} sessions explore streams and subjects; {cohortShort("xi_xii")} and College sessions
            explore pathways and progression.
          </p>
        </Panel>
      </div>

      <Panel
        eyebrow="Group register"
        title="Groups"
        bodyClassName="px-0 py-0"
        action={
          <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search groups"
              aria-label="Search groups"
              className={`${inputCls} h-9 w-full min-w-[140px] sm:w-[160px]`}
            />
            <select
              value={cohort}
              onChange={(event) => setCohort(event.target.value)}
              aria-label="Cohort"
              className={`${selectCls} h-9 w-full sm:w-[150px]`}
            >
              <option value="">All cohorts</option>
              {COHORTS.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto border-b border-border px-3 py-2.5 sm:px-4">
          <Segmented className="w-full min-w-max sm:w-auto" options={tabOptions} value={filter} onChange={setFilterAndUrl} />
        </div>

        {visible.length === 0 ? (
          <div className="p-4">
            <EmptyRow
              title="No group sessions in this view"
              action={
                <Link to="/counsellor/groups/new" className="text-[11.5px] font-medium text-primary hover:underline">
                  Create the first group
                </Link>
              }
            />
          </div>
        ) : (
          <ul className="space-y-2 p-3 sm:p-4">
            {visible.map((group) => {
              const open = () =>
                navigate({
                  to: "/counsellor/groups/$groupId",
                  params: { groupId: group.group_ref || group.id },
                });
              const memberCount = group.member_count || (group.member_refs || []).length;
              return (
                <li key={group.id}>
                  <button
                    type="button"
                    onClick={open}
                    className={cn(
                      "flex w-full flex-col gap-3 rounded-xl border border-border bg-card p-3 text-left shadow-sm transition-colors",
                      "hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                      "sm:flex-row sm:items-center sm:gap-4 sm:p-3.5",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-primary">{group.name}</p>
                      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                        {group.group_ref} · {group.profile_theme || "—"}
                      </p>
                      <p className="mt-1 truncate text-[11px] text-muted-foreground sm:hidden">
                        {group.institution || "—"} · {cohortShort(group.cohort)} · {memberCount} students
                      </p>
                    </div>

                    <div className="hidden min-w-0 flex-[1.1] sm:block">
                      <p className="truncate text-[12px]">{group.institution || "—"}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {cohortShort(group.cohort)} · {memberCount} students
                        {group.cross_institution ? " · Cross-institution" : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 sm:gap-3">
                      <div className="min-w-[5.5rem]">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Scheduled</p>
                        <p className="mt-0.5 whitespace-nowrap text-[12px]">
                          {fmtDate(group.scheduled_date)}
                          <span className="text-muted-foreground"> · {fmtTime(group.start_time)}</span>
                        </p>
                      </div>
                      <div className="min-w-[4.5rem]">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Attend.</p>
                        <p className="mt-0.5 text-[12px] tabular-nums">
                          {group.status === "completed" ? `${group.attendance_rate || 0}%` : "—"}
                        </p>
                      </div>
                      <Chip tone={toneFor(group.status)} dot>
                        {labelFor(group.status)}
                      </Chip>
                      <span className="inline-flex h-10 min-w-[5.5rem] items-center justify-center gap-1 rounded-lg bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground">
                        Open
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <p className="text-[10px] leading-relaxed text-muted-foreground">
        Group participant lists never show another student's private assessment responses or confidential counselling notes.
      </p>
    </div>
  );
}

function InstitutionProgress({ groups }) {
  const rows = useMemo(() => {
    const map = groups.reduce((acc, group) => {
      const key = group.institution || "Institution not recorded";
      acc[key] = acc[key] || { name: key, total: 0, completed: 0 };
      acc[key].total += 1;
      if (group.status === "completed") acc[key].completed += 1;
      return acc;
    }, {});
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [groups]);

  if (!rows.length) return <p className="text-[11.5px] text-muted-foreground">No groups formed yet.</p>;

  return (
    <ul className="space-y-2">
      {rows.slice(0, 5).map((row) => (
        <li key={row.name}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[11.5px]">{row.name}</span>
            <span className="shrink-0 text-[10.5px] tabular-nums text-muted-foreground">
              {row.completed}/{row.total} sessions
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct(row.completed, row.total)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default CounsellorGroupsPage;
