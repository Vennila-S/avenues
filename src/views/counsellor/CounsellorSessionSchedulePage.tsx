"use client";

import { useMemo } from "react";
import { Link, useNavigate, useSearch } from "@/lib/router";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyRow } from "@/components/counsellor/ui";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { ScheduleFromGroup } from "@/components/counsellor/sessions/ScheduleFromGroup";
import { Loading } from "@/components/common/Loading";

function CounsellorSessionSchedulePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const search = useSearch<{ fromGroup?: string; edit?: string }>();

  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);
  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);

  const sourceGroup = useMemo(() => {
    const key = search.fromGroup || "";
    if (!key) return null;
    return groupsQ.items.find((row) => row.group_ref === key || row.id === key) || null;
  }, [groupsQ.items, search.fromGroup]);

  function handleDone(group: any, error?: any) {
    if (group) {
      toast.success(`Session ${group.group_ref} scheduled`);
      navigate({ to: "/counsellor/sessions/$sessionId", params: { sessionId: group.group_ref || group.id } });
      return;
    }
    toast.error(
      error?.message
        ? `${error.message} — the session has been saved as a draft on this device.`
        : "The session could not be saved. A draft is held on this device.",
    );
  }

  if (groupsQ.loading || studentsQ.loading) {
    return <Loading label="Loading group…" />;
  }

  if (!search.fromGroup) {
    return (
      <div className="space-y-6">
        <Link to="/counsellor/sessions" className="text-[11px] font-medium text-muted-foreground hover:text-foreground">
          ← Sessions
        </Link>
        <EmptyRow
          title="Choose a group first"
          description="Open a session and use “Schedule another session”, or create a new group."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link
                to="/counsellor/sessions"
                className="rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium"
              >
                Browse sessions
              </Link>
              <Link
                to="/counsellor/groups/new"
                className="rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-medium text-primary-foreground"
              >
                Create new group & session
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  if (!sourceGroup) {
    return (
      <EmptyRow
        title="Group not found"
        description="The source group for this schedule could not be loaded."
        action={
          <Link to="/counsellor/sessions" className="text-[11.5px] font-medium text-primary hover:underline">
            Back to sessions
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/counsellor/sessions/$sessionId"
          params={{ sessionId: sourceGroup.group_ref || sourceGroup.id }}
          className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
        >
          ← Back to session
        </Link>
        <p className="text-[10.5px] text-muted-foreground">
          From group {sourceGroup.group_ref}
          {search.edit === "1" ? " · editing participants" : ""}
        </p>
      </div>

      <PageHeader
        eyebrow="Counsellor workspace"
        title={search.edit === "1" ? "Edit session" : "Schedule session"}
        description={
          search.edit === "1"
            ? "Update date, mode, venue and members for this session, then save so the caseload calendar stays current."
            : "Set date, mode and venue for the selected group, confirm members, then save the planned session."
        }
      />

      <OfflineNotice label="You are currently offline. The session can be saved as a draft on this device." />

      <ScheduleFromGroup
        sourceGroup={sourceGroup}
        students={studentsQ.items}
        groups={groupsQ.items}
        user={user}
        onDone={handleDone}
      />
    </div>
  );
}

export default CounsellorSessionSchedulePage;
