"use client";

import { useMemo } from "react";
import { useParams } from "next/navigation";
import { Link } from "@/lib/router";
import {
  ArrowLeft,
  CalendarPlus,
  MapPin,
  Pencil,
  Users,
  Video,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useCollection";
import { Loading } from "@/components/common/Loading";
import { Chip, Detail, EmptyRow, Panel } from "@/components/counsellor/ui";
import { GroupSession } from "@/components/counsellor/groups/GroupSession";
import { cohortLabel, cohortShort, fmtDate, fmtTime, labelFor, toneFor } from "@/lib/counsellor";

function CounsellorSessionDetailPage() {
  const routeParams = useParams();
  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);
  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const requestsQ = useCollection(() => base44.entities.CounsellingRequest.list({ sort: "-request_date", limit: 200 }), []);

  const sessionId = useMemo(() => {
    const raw = routeParams?.sessionId;
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (!value || value === "$sessionId") return "";
    try {
      return decodeURIComponent(String(value));
    } catch {
      return String(value);
    }
  }, [routeParams]);

  const group = useMemo(
    () => groupsQ.items.find((row) => row.group_ref === sessionId || row.id === sessionId),
    [groupsQ.items, sessionId],
  );

  const relatedSessions = useMemo(() => {
    if (!group) return [];
    const source = group.source_group_ref || group.group_ref;
    return groupsQ.items
      .filter(
        (row) =>
          row.id !== group.id &&
          (row.group_ref === source ||
            row.source_group_ref === source ||
            row.source_group_ref === group.group_ref ||
            (group.source_group_ref && row.group_ref === group.source_group_ref)),
      )
      .sort((a, b) => String(b.scheduled_date || "").localeCompare(String(a.scheduled_date || "")));
  }, [groupsQ.items, group]);

  const participantsQ = useCollection(
    () =>
      group?.group_ref
        ? base44.entities.GroupParticipant.filter({ group_ref: group.group_ref }, { limit: 100 })
        : Promise.resolve([]),
    [group?.group_ref],
  );

  const members = useMemo(() => {
    if (!group) return [];
    if (participantsQ.items.length > 0) return participantsQ.items;
    const byRef = Object.fromEntries(studentsQ.items.map((student) => [student.student_ref || student.id, student]));
    return (group.member_refs || []).map((ref) => {
      const student = byRef[ref];
      return {
        id: ref,
        student_ref: ref,
        student_name: student?.full_name || "Student record",
        class_year: student?.grade || "",
        school: student?.school || "",
      };
    });
  }, [participantsQ.items, studentsQ.items, group]);

  if (groupsQ.loading) return <Loading label="Loading the session…" />;

  if (!group) {
    return (
      <EmptyRow
        title="Session not found"
        description="This session may belong to another counsellor's caseload."
        action={
          <Link to="/counsellor/sessions" className="text-[11.5px] font-medium text-primary hover:underline">
            Back to sessions
          </Link>
        }
      />
    );
  }

  const isOnline = group.mode === "online";
  const memberCount = group.member_count || (group.member_refs || []).length;

  return (
    <div className="space-y-4">
      <Link
        to="/counsellor/sessions"
        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Sessions
      </Link>

      <div className="rounded-xl border border-border bg-card px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-primary">
              Session · {group.group_ref} · {cohortLabel(group.cohort)}
            </p>
            <h1 className="mt-1 font-heading text-[22px] font-semibold leading-tight tracking-tight">{group.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                {isOnline ? <Video className="h-3 w-3" aria-hidden="true" /> : <MapPin className="h-3 w-3" aria-hidden="true" />}
                {isOnline ? (group.venue && group.venue !== "Online" ? group.venue : "Online") : group.venue || "Venue TBC"}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-3 w-3" aria-hidden="true" /> {memberCount} students
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Chip tone={toneFor(group.status)} dot>
              {labelFor(group.status)}
            </Chip>
            <Chip tone={isOnline ? "info" : "violet"}>{isOnline ? "Online" : "Offline"}</Chip>
          </div>
        </div>

        <div className="mt-3 grid gap-3 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <Detail label="Schedule" value={`${fmtDate(group.scheduled_date)} · ${fmtTime(group.start_time)}–${fmtTime(group.end_time)}`} />
          <Detail label="Institution" value={group.institution || "—"} />
          <Detail label="Profile theme" value={group.profile_theme || "—"} />
          <Detail label="Counsellor" value={group.counsellor_name || "—"} />
        </div>
      </div>

      <Panel
        eyebrow="Counselling group"
        title="Group used for this session"
        description="Reuse this group for another date, edit who attends, or start a brand-new group."
        action={
          <Link
            to="/counsellor/groups/$groupId"
            params={{ groupId: group.group_ref || group.id }}
            className="text-[11px] font-medium text-primary hover:underline"
          >
            Open full group record
          </Link>
        }
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-secondary/20 px-3 py-2.5">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Group</p>
            <p className="mt-1 text-[13px] font-semibold">{group.group_ref}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{group.name}</p>
          </div>
          <div className="rounded-lg border border-border bg-secondary/20 px-3 py-2.5">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Members</p>
            <p className="mt-1 text-[13px] font-semibold tabular-nums">{memberCount}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{cohortShort(group.cohort)} · {group.block || "Block n/a"}</p>
          </div>
          <div className="rounded-lg border border-border bg-secondary/20 px-3 py-2.5">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Mode</p>
            <p className="mt-1 text-[13px] font-semibold">{isOnline ? "Online" : "Offline"}</p>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {isOnline ? group.venue || "No link set" : group.venue || "Venue not recorded"}
            </p>
          </div>
        </div>

        <div className="mt-3">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Participants on this session
          </p>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {members.slice(0, 12).map((member) => (
              <li
                key={member.student_ref || member.id}
                className="rounded-md border border-border/70 bg-card px-2.5 py-1.5 text-[11.5px]"
              >
                <span className="font-medium">{member.student_name}</span>
                <span className="text-muted-foreground">
                  {" "}
                  · {member.student_ref}
                  {member.class_year ? ` · ${member.class_year}` : ""}
                </span>
              </li>
            ))}
          </ul>
          {members.length > 12 && (
            <p className="mt-1.5 text-[10.5px] text-muted-foreground">+{members.length - 12} more on the group record</p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
          <Link
            to="/counsellor/sessions/schedule"
            search={{ fromGroup: group.group_ref || group.id }}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-medium text-primary-foreground hover:bg-primary/90"
          >
            <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Schedule another session
          </Link>
          <Link
            to="/counsellor/sessions/schedule"
            search={{ fromGroup: group.group_ref || group.id, edit: "1" }}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium hover:border-primary/50 hover:text-primary"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit participants & schedule
          </Link>
          <Link
            to="/counsellor/groups/new"
            search={{ from: "sessions" }}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium hover:border-primary/50 hover:text-primary"
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" /> Create new group & session
          </Link>
        </div>
      </Panel>

      {relatedSessions.length > 0 && (
        <Panel eyebrow="Linked sessions" title="Other sessions from this group line">
          <ul className="space-y-2">
            {relatedSessions.map((row) => (
              <li key={row.id}>
                <Link
                  to="/counsellor/sessions/$sessionId"
                  params={{ sessionId: row.group_ref || row.id }}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 px-3 py-2 text-[11.5px] hover:border-primary/40"
                >
                  <span className="min-w-0">
                    <span className="font-medium">{row.name}</span>
                    <span className="text-muted-foreground">
                      {" "}
                      · {fmtDate(row.scheduled_date)} · {row.group_ref}
                    </span>
                  </span>
                  <Chip tone={toneFor(row.status)}>{labelFor(row.status)}</Chip>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {group.objective && (
        <Panel eyebrow="Objective" title="What this session set out to do">
          <p className="text-[12px] leading-relaxed">{group.objective}</p>
          {group.purpose && <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">{group.purpose}</p>}
        </Panel>
      )}

      <GroupSession
        group={group}
        students={studentsQ.items}
        participants={participantsQ.items}
        requests={requestsQ.items}
        onSaved={() => {
          groupsQ.refresh();
          participantsQ.refresh();
          studentsQ.refresh();
          requestsQ.refresh();
        }}
      />

      <p className="text-[10px] leading-relaxed text-muted-foreground">
        Cohort {cohortShort(group.cohort)} · session record held on the shared student file. Confidential individual
        counselling notes never appear on a group record.
      </p>
    </div>
  );
}

export default CounsellorSessionDetailPage;
