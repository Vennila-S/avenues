"use client";

import { useMemo } from "react";
import { useParams } from "next/navigation";
import { Link, useNavigate } from "@/lib/router";
import { ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useCollection";
import { Loading } from "@/components/common/Loading";
import { PageHeader } from "@/components/common/PageHeader";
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
    <div className="space-y-6">
      <Link
        to="/counsellor/sessions"
        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Sessions
      </Link>

      <PageHeader
        eyebrow={`Counsellor workspace · ${group.group_ref} · ${cohortShort(group.cohort)}`}
        title={group.name}
        description={`${fmtDate(group.scheduled_date)}${group.start_time ? ` · ${fmtTime(group.start_time)}–${fmtTime(group.end_time)}` : ""} · ${isOnline ? "Online" : group.venue || "Venue TBC"} · ${memberCount} students — take attendance, capture outcomes, and close documentation for this session.`}
        actions={
          <>
            <Chip tone={toneFor(group.status)} dot className="text-[10px]">
              {labelFor(group.status)}
            </Chip>
            <Chip tone={isOnline ? "info" : "violet"} className="text-[10px]">
              {isOnline ? "Online" : "Offline"}
            </Chip>
          </>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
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
