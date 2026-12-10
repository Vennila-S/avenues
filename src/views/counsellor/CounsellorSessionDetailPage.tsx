"use client";

import { useMemo } from "react";
import { useParams } from "next/navigation";
import { Link, useNavigate } from "@/lib/router";
import { ArrowLeft, MapPin, Users, Video } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useCollection";
import { Loading } from "@/components/common/Loading";
import { Chip, EmptyRow } from "@/components/counsellor/ui";
import { GroupSession } from "@/components/counsellor/groups/GroupSession";
import { cohortShort, fmtDate, fmtTime, labelFor, toneFor } from "@/lib/counsellor";

function CounsellorSessionDetailPage() {
  const navigate = useNavigate();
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

  const participantsQ = useCollection(
    () =>
      group?.group_ref
        ? base44.entities.GroupParticipant.filter({ group_ref: group.group_ref }, { limit: 100 })
        : Promise.resolve([]),
    [group?.group_ref],
  );

  if (groupsQ.loading) return <Loading label="Loading session…" />;

  if (!group) {
    return (
      <EmptyRow
        title="Session not found"
        description="This session may belong to another counsellor."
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
    <div className="space-y-3">
      <Link
        to="/counsellor/sessions"
        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Sessions
      </Link>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="border-b border-border/70 bg-gradient-to-br from-primary/8 via-card to-sky-500/5 px-4 py-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-primary">
                {group.group_ref} · {cohortShort(group.cohort)}
              </p>
              <h1 className="mt-0.5 font-heading text-[18px] font-semibold tracking-tight">{group.name}</h1>
              <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                <span>
                  {fmtDate(group.scheduled_date)}
                  {group.start_time ? ` · ${fmtTime(group.start_time)}–${fmtTime(group.end_time)}` : ""}
                </span>
                <span className="inline-flex items-center gap-1">
                  {isOnline ? <Video className="h-3 w-3" aria-hidden="true" /> : <MapPin className="h-3 w-3" aria-hidden="true" />}
                  {isOnline ? "Online" : group.venue || "Venue TBC"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3 w-3" aria-hidden="true" /> {memberCount}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap gap-1">
              <Chip tone={toneFor(group.status)} dot className="text-[10px]">
                {labelFor(group.status)}
              </Chip>
              <Chip tone={isOnline ? "info" : "violet"} className="text-[10px]">
                {isOnline ? "Online" : "Offline"}
              </Chip>
            </div>
          </div>
        </div>

        <div className="p-3 sm:p-4">
          <GroupSession
            group={group}
            students={studentsQ.items}
            participants={participantsQ.items}
            onSaved={() => {
              groupsQ.refresh();
              participantsQ.refresh();
              studentsQ.refresh();
              requestsQ.refresh();
            }}
            onCompleted={() => navigate({ to: "/counsellor/sessions" })}
          />
        </div>
      </div>
    </div>
  );
}

export default CounsellorSessionDetailPage;
