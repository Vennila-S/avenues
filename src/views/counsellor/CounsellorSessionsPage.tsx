"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { toast } from "sonner";
import {
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Download,
  MapPin,
  Users,
  Video,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { Chip, EmptyRow, Metric, Panel, Segmented, inputCls, selectCls } from "@/components/counsellor/ui";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { COHORTS, cohortShort, fmtDate, fmtTime, labelFor, todayISO, toneFor } from "@/lib/counsellor";
import { canDownloadCounsellingReport, downloadGroupCounsellingReport } from "@/lib/counsellingReports";

const TABS = [
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
  { key: "all", label: "All sessions" },
];

function isCompleted(group: any) {
  return group.status === "completed";
}

function isUpcoming(group: any) {
  if (isCompleted(group)) return false;
  if (["planned", "scheduled", "draft"].includes(group.status)) return true;
  const date = String(group.scheduled_date || "").slice(0, 10);
  return Boolean(date && date >= todayISO());
}

function modeLabel(group: any) {
  if (group.mode === "online") return "Online";
  if (group.mode === "in_person" || group.venue) return "Offline";
  return "Mode not set";
}

function locationLabel(group: any) {
  if (group.mode === "online") return group.venue && group.venue !== "Online" ? group.venue : "Online session";
  return group.venue || "Venue to be confirmed";
}

function CounsellorSessionsPage() {
  const { user } = useAuth();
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
      const hay = `${group.name} ${group.group_ref} ${group.institution} ${group.profile_theme} ${group.venue}`.toLowerCase();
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

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Group sessions"
        title="Sessions"
        description="Upcoming and completed group counselling sessions. Completed reports stay here for download and also appear on each student's counselling profile."
        actions={
          <>
            <Link
              to="/counsellor/groups/new"
              search={{ from: "sessions" }}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium hover:border-primary/50 hover:text-primary"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" /> New group & session
            </Link>
            <Link
              to="/counsellor/groups/new"
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-medium text-primary-foreground hover:bg-primary/90"
            >
              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Schedule session
            </Link>
          </>
        }
      />

      <OfflineNotice />

      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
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

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented options={tabOptions} value={tab} onChange={setTab} />
        <div className="flex flex-wrap gap-2">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search sessions or groups"
            className={`${inputCls} sm:w-[220px]`}
            aria-label="Search sessions"
          />
          <select value={cohort} onChange={(event) => setCohort(event.target.value)} className={`${selectCls} sm:w-[160px]`} aria-label="Class band">
            <option value="">All class bands</option>
            {COHORTS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Panel
        eyebrow={tab === "upcoming" ? "Coming up" : tab === "completed" ? "Past sessions" : "All records"}
        title={`${visible.length} session${visible.length === 1 ? "" : "s"}`}
        description="Each session is tied to a counselling group. Open it to manage participants or schedule another date."
      >
        {groupsQ.loading ? (
          <p className="py-6 text-center text-[12px] text-muted-foreground">Loading sessions…</p>
        ) : visible.length === 0 ? (
          <EmptyRow
            title={tab === "completed" ? "No completed sessions yet" : "No upcoming sessions"}
            description={
              tab === "completed"
                ? "Completed group sessions will appear here after attendance is submitted."
                : "Create a group and schedule a session, or reuse an existing group."
            }
            action={
              <Link
                to="/counsellor/groups/new"
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-medium text-primary-foreground"
              >
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Schedule a session
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-border/80">
            {visible.map((group) => {
              const members = group.member_count || (group.member_refs || []).length;
              const done = isCompleted(group);
              return (
                <li key={group.id || group.group_ref}>
                  <Link
                    to="/counsellor/sessions/$sessionId"
                    params={{ sessionId: group.group_ref || group.id }}
                    className="flex flex-wrap items-start justify-between gap-3 py-3 transition-colors hover:bg-secondary/30 sm:px-1"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-heading text-[14px] font-semibold tracking-tight">{group.name}</p>
                        <Chip tone={toneFor(group.status)} dot>
                          {labelFor(group.status)}
                        </Chip>
                        <Chip tone={group.mode === "online" ? "info" : "violet"}>{modeLabel(group)}</Chip>
                      </div>
                      <p className="mt-1 text-[11.5px] text-muted-foreground">
                        Group <span className="font-medium text-foreground">{group.group_ref}</span>
                        {group.profile_theme ? ` · ${group.profile_theme}` : ""}
                        {group.cohort ? ` · ${cohortShort(group.cohort)}` : ""}
                      </p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="h-3 w-3" aria-hidden="true" />
                          {fmtDate(group.scheduled_date)}
                          {group.start_time ? ` · ${fmtTime(group.start_time)}–${fmtTime(group.end_time)}` : ""}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          {group.mode === "online" ? (
                            <Video className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                          )}
                          {locationLabel(group)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3" aria-hidden="true" />
                          {members} student{members === 1 ? "" : "s"}
                        </span>
                      </p>
                      <p className="mt-1 truncate text-[11px] text-muted-foreground">
                        {group.institution || "Institution not recorded"}
                        {group.block ? ` · ${group.block}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {done && (
                        <span className="text-[10.5px] tabular-nums text-muted-foreground">
                          Attendance {group.attendance_rate || 0}%
                        </span>
                      )}
                      {done && canDownload && (
                        <button
                          type="button"
                          onClick={(event) => handleDownloadGroup(event, group)}
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-[10.5px] font-medium hover:border-primary/50 hover:text-primary"
                        >
                          <Download className="h-3 w-3" aria-hidden="true" />
                          {downloadingRef === (group.group_ref || group.id) ? "…" : "Report"}
                        </button>
                      )}
                      <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}

export default CounsellorSessionsPage;
