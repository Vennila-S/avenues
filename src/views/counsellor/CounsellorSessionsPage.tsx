"use client";

import { useMemo, useState } from "react";
import { Link, useNavigate } from "@/lib/router";
import { toast } from "sonner";
import {
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Download,
  MapPin,
  Users,
  Video,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { Chip, EmptyRow, Metric, Panel, Segmented, inputCls, selectCls } from "@/components/counsellor/ui";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { COHORTS, cohortShort, fmtDate, labelFor, todayISO, toneFor } from "@/lib/counsellor";
import { canDownloadCounsellingReport, downloadGroupCounsellingReport } from "@/lib/counsellingReports";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
  { key: "all", label: "All" },
];

const TH = "px-2.5 py-2 text-left text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground";
const TD = "px-2.5 py-2 align-middle text-[11.5px]";

function isCompleted(group: any) {
  return group.status === "completed";
}

function isUpcoming(group: any) {
  if (isCompleted(group)) return false;
  if (["planned", "scheduled", "draft"].includes(group.status)) return true;
  const date = String(group.scheduled_date || "").slice(0, 10);
  return Boolean(date && date >= todayISO());
}

function modeShort(group: any) {
  return group.mode === "online" ? "Online" : "Offline";
}

function CounsellorSessionsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("upcoming");
  const [cohort, setCohort] = useState("");
  const [query, setQuery] = useState("");

  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);
  const participantsQ = useCollection(() => base44.entities.GroupParticipant.list({ sort: "student_name", limit: 800 }), []);
  const [downloadingRef, setDownloadingRef] = useState("");
  const canDownload = canDownloadCounsellingReport(user);

  const sessions = useMemo(() => {
    const isAdmin = user?.role === "admin" || user?.role === "super_admin";
    return groupsQ.items
      .filter((group) => isAdmin || !group.counsellor_email || group.counsellor_email === user?.email)
      .sort((a, b) => String(b.scheduled_date || "").localeCompare(String(a.scheduled_date || "")));
  }, [groupsQ.items, user]);

  const upcoming = useMemo(() => sessions.filter(isUpcoming), [sessions]);
  const completed = useMemo(() => sessions.filter(isCompleted), [sessions]);

  const visible = useMemo(() => {
    const base = tab === "upcoming" ? upcoming : tab === "completed" ? completed : sessions;
    const term = query.trim().toLowerCase();
    return base.filter((group) => {
      if (cohort && group.cohort !== cohort) return false;
      if (!term) return true;
      const hay = `${group.name} ${group.group_ref} ${group.institution} ${group.venue}`.toLowerCase();
      return hay.includes(term);
    });
  }, [tab, upcoming, completed, sessions, cohort, query]);

  const tabOptions = TABS.map((item) => ({
    ...item,
    count: item.key === "upcoming" ? upcoming.length : item.key === "completed" ? completed.length : sessions.length,
  }));

  async function handleDownloadGroup(event: React.MouseEvent, group: any) {
    event.preventDefault();
    event.stopPropagation();
    if (!canDownload) {
      toast.error("Downloading counselling reports is restricted for your role.");
      return;
    }
    const key = group.group_ref || group.id;
    setDownloadingRef(key);
    try {
      const participants = participantsQ.items.filter((row) => row.group_ref === group.group_ref);
      await downloadGroupCounsellingReport(group, participants);
      toast.success(`Downloaded group report · ${key}`);
    } catch (error: any) {
      toast.error(error?.message || "Could not generate the group report");
    } finally {
      setDownloadingRef("");
    }
  }

  function openSession(group: any) {
    navigate({ to: "/counsellor/sessions/$sessionId", params: { sessionId: group.group_ref || group.id } });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Counsellor workspace"
        title="Sessions"
        actions={
          <>
            <Link
              to="/counsellor/groups/new"
              search={{ from: "sessions" }}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium hover:border-primary/50 hover:text-primary"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" /> New group
            </Link>
            <Link
              to="/counsellor/groups/new"
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-medium text-primary-foreground hover:bg-primary/90"
            >
              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Schedule
            </Link>
          </>
        }
      />

      <OfflineNotice />

      <div className="avenues-grid-kpi">
        <Metric label="Upcoming" value={upcoming.length} hint="Planned or scheduled" icon={CalendarClock} tone="ember" />
        <Metric label="Completed" value={completed.length} hint="Attendance recorded" icon={CheckCircle2} tone="positive" />
        <Metric
          label="Online upcoming"
          value={upcoming.filter((g) => g.mode === "online").length}
          hint="Video / remote"
          icon={Video}
          tone="info"
        />
        <Metric
          label="Offline upcoming"
          value={upcoming.filter((g) => g.mode !== "online").length}
          hint="Venue sessions"
          icon={MapPin}
          tone="violet"
        />
      </div>
      <PageRoleSummary>
        Session calendar — schedule or open upcoming online and offline sessions, record attendance, and download completed group reports.
      </PageRoleSummary>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented options={tabOptions} value={tab} onChange={setTab} />
        <div className="flex flex-wrap gap-2">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            className={`${inputCls} sm:w-[180px]`}
            aria-label="Search sessions"
          />
          <select value={cohort} onChange={(event) => setCohort(event.target.value)} className={`${selectCls} sm:w-[140px]`} aria-label="Class band">
            <option value="">All bands</option>
            {COHORTS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.short}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Panel eyebrow="Sessions" title={`${visible.length} record${visible.length === 1 ? "" : "s"}`} dense>
        {groupsQ.loading ? (
          <p className="px-4 py-6 text-center text-[12px] text-muted-foreground">Loading…</p>
        ) : visible.length === 0 ? (
          <div className="p-4">
            <EmptyRow
              title={tab === "completed" ? "No completed sessions" : "No upcoming sessions"}
              description="Schedule a group session to see it here."
              action={
                <Link
                  to="/counsellor/groups/new"
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-medium text-primary-foreground"
                >
                  <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Schedule
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-border bg-secondary/40">
                  <th className={TH}>Session</th>
                  <th className={TH}>Date</th>
                  <th className={TH}>Mode</th>
                  <th className={TH}>Students</th>
                  <th className={TH}>Status</th>
                  <th className={TH}> </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {visible.map((group) => {
                  const members = group.member_count || (group.member_refs || []).length;
                  const done = isCompleted(group);
                  const key = group.group_ref || group.id;
                  return (
                    <tr
                      key={group.id || key}
                      className="cursor-pointer hover:bg-secondary/35"
                      onClick={() => openSession(group)}
                    >
                      <td className={TD}>
                        <p className="font-medium text-foreground">{group.name}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {group.group_ref}
                          {group.cohort ? ` · ${cohortShort(group.cohort)}` : ""}
                        </p>
                      </td>
                      <td className={cn(TD, "whitespace-nowrap tabular-nums text-muted-foreground")}>
                        {fmtDate(group.scheduled_date)}
                      </td>
                      <td className={TD}>
                        <Chip tone={group.mode === "online" ? "info" : "violet"} className="text-[10px]">
                          {modeShort(group)}
                        </Chip>
                      </td>
                      <td className={cn(TD, "tabular-nums")}>{members}</td>
                      <td className={TD}>
                        <Chip tone={toneFor(group.status)} dot className="text-[10px]">
                          {labelFor(group.status)}
                        </Chip>
                      </td>
                      <td className={TD}>
                        <div className="flex items-center justify-end gap-1.5" onClick={(event) => event.stopPropagation()}>
                          {done && canDownload && (
                            <button
                              type="button"
                              onClick={(event) => handleDownloadGroup(event, group)}
                              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[10px] font-medium hover:border-primary/50 hover:text-primary"
                            >
                              <Download className="h-3 w-3" aria-hidden="true" />
                              {downloadingRef === key ? "…" : "PDF"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openSession(group)}
                            className="rounded-md bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary hover:bg-primary/15"
                          >
                            Open
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

export default CounsellorSessionsPage;
