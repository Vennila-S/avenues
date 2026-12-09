"use client";

import { useMemo, useState } from "react";
import { Link, useNavigate } from "@/lib/router";
import { CalendarPlus, ChevronRight, Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { Metric, Panel, Segmented, Chip, EmptyRow, inputCls, selectCls } from "@/components/counsellor/ui";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { COHORTS, cohortShort, fmtDate, fmtTime, labelFor, pct, scopedStudents, toneFor } from "@/lib/counsellor";

const FILTERS = [
  { key: "all", label: "All groups" },
  { key: "planned", label: "Planned" },
  { key: "completed", label: "Completed" },
  { key: "draft", label: "Drafts" },
];

function CounsellorGroupsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filter, setFilter] = useState("all");
  const [cohort, setCohort] = useState("");
  const [query, setQuery] = useState("");

  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);
  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);

  const caseload = useMemo(() => scopedStudents(studentsQ.items, user), [studentsQ.items, user]);
  const groups = useMemo(() => {
    const isAdmin = user?.role === "admin" || user?.workspace === "super_admin";
    return groupsQ.items.filter((group) => isAdmin || !group.counsellor_email || group.counsellor_email === user?.email);
  }, [groupsQ.items, user]);

  const counts = useMemo(
    () => ({
      total: groups.length,
      planned: groups.filter((group) => ["planned", "scheduled"].includes(group.status)).length,
      completed: groups.filter((group) => group.status === "completed").length,
      invited: groups.reduce((sum, group) => sum + (group.member_count || (group.member_refs || []).length), 0),
      needingDocs: groups.filter((group) => group.status === "completed" && group.documentation_status !== "submitted").length,
      needingFollowUp: groups.filter((group) => group.status === "completed" && group.next_steps).length,
    }),
    [groups],
  );

  const attendanceAverage = useMemo(() => {
    const done = groups.filter((group) => group.status === "completed");
    if (!done.length) return 0;
    return Math.round(done.reduce((sum, group) => sum + (group.attendance_rate || 0), 0) / done.length);
  }, [groups]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return groups.filter((group) => {
      if (filter !== "all" && group.status !== filter) return false;
      if (cohort && group.cohort !== cohort) return false;
      if (term) {
        const haystack = `${group.name} ${group.group_ref} ${group.institution} ${group.profile_theme}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [groups, filter, cohort, query]);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Profile-based group counselling"
        title="Group counselling"
        description="Form groups from assessment profiles plus district, block and institution. Click any group to open the full session record."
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

      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Groups formed" value={counts.total} hint={`${counts.planned} planned`} icon={Users} tone="ember" />
        <Metric label="Sessions completed" value={counts.completed} hint="Attendance and outcomes recorded" tone="positive" />
        <Metric label="Students invited" value={counts.invited} hint={`Attendance ${attendanceAverage}% on average`} tone="info" />
        <Metric label="Awaiting documentation" value={counts.needingDocs} hint={`${counts.needingFollowUp} with follow-up actions`} tone="caution" />
      </div>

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
        dense
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search groups"
              aria-label="Search groups"
              className={`${inputCls} h-8 w-[140px]`}
            />
            <select value={cohort} onChange={(event) => setCohort(event.target.value)} aria-label="Cohort" className={`${selectCls} h-8 w-[140px]`}>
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
        <div className="border-b border-border px-4 py-2">
          <Segmented options={FILTERS} value={filter} onChange={setFilter} />
        </div>

        {visible.length === 0 ? (
          <div className="p-4">
            <EmptyRow
              title="No group sessions in this view"
              description="Create a group from a profile cluster and location, then schedule the session with the institution."
              action={
                <Link to="/counsellor/groups/new" className="text-[11.5px] font-medium text-primary hover:underline">
                  Create the first group
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                  <th className="px-4 py-2 font-semibold">Group</th>
                  <th className="px-3 py-2 font-semibold">Theme</th>
                  <th className="px-3 py-2 font-semibold">Institution</th>
                  <th className="px-3 py-2 font-semibold">Cohort</th>
                  <th className="px-3 py-2 font-semibold">Students</th>
                  <th className="px-3 py-2 font-semibold">Scheduled</th>
                  <th className="px-3 py-2 font-semibold">Attendance</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 font-semibold" aria-label="Open" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {visible.map((group) => {
                  const open = () =>
                    navigate({
                      to: "/counsellor/groups/$groupId",
                      params: { groupId: group.group_ref || group.id },
                    });
                  return (
                  <tr
                    key={group.id}
                    role="link"
                    tabIndex={0}
                    onClick={open}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        open();
                      }
                    }}
                    className="cursor-pointer transition-colors hover:bg-secondary/30 focus-visible:bg-secondary/40 focus-visible:outline-none"
                  >
                    <td className="px-4 py-2.5">
                      <p className="text-[12px] font-medium text-primary">{group.name}</p>
                      <p className="text-[9.5px] tabular-nums text-muted-foreground">{group.group_ref}</p>
                    </td>
                    <td className="px-3 py-2.5 text-[11px]">
                      {group.profile_theme || "—"}
                      {group.cross_institution && (
                        <Chip tone="caution" className="mt-0.5">
                          Cross-institution
                        </Chip>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-[11px]">
                      {group.institution || "—"}
                      <p className="text-[9.5px] text-muted-foreground">{group.block}</p>
                    </td>
                    <td className="px-3 py-2.5 text-[11px]">{cohortShort(group.cohort)}</td>
                    <td className="px-3 py-2.5 text-[11px] tabular-nums">
                      {group.member_count || (group.member_refs || []).length}
                    </td>
                    <td className="px-3 py-2.5 text-[11px]">
                      {fmtDate(group.scheduled_date)}
                      <p className="text-[9.5px] text-muted-foreground">{fmtTime(group.start_time)}</p>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] tabular-nums">
                      {group.status === "completed" ? `${group.attendance_rate || 0}%` : "—"}
                    </td>
                    <td className="px-3 py-2.5">
                      <Chip tone={toneFor(group.status)} dot>
                        {labelFor(group.status)}
                      </Chip>
                      {group.status === "completed" && group.documentation_status !== "submitted" && (
                        <p className="mt-0.5 text-[9.5px] text-amber-700">Documentation pending</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-border text-muted-foreground">
                        <ChevronRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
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
