"use client";

import { useState } from "react";
import { Link, useNavigate } from "@/lib/router";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { GroupBuilder } from "@/components/counsellor/groups/GroupBuilder";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";

// Every assessment row is needed to filter on recorded results, so the pages are
// read in one pass before the builder renders.
async function loadAssessments() {
  const all = [];
  let cursor;
  for (let page = 0; page < 6; page += 1) {
    const result = await base44.entities.Assessment.list({ limit: 200, ...(cursor ? { cursor } : {}) });
    all.push(...(Array.isArray(result) ? result : result.items));
    if (Array.isArray(result) || !result.has_more) break;
    cursor = result.next_cursor;
  }
  return all;
}

function CounsellorGroupsNewPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [created, setCreated] = useState(null);

  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);
  const assessmentsQ = useCollection(loadAssessments, []);

  function handleDone(group, error) {
    if (group) {
      setCreated(group);
      toast.success(`Group ${group.group_ref} scheduled`);
      navigate({ to: "/counsellor/groups/$groupId", params: { groupId: group.group_ref || group.id } });
      return;
    }
    toast.error(
      error?.message
        ? `${error.message} — the group has been saved as a draft on this device.`
        : "The group could not be saved. A draft is held on this device.",
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/counsellor/groups" className="text-[11px] font-medium text-muted-foreground hover:text-foreground">
          ← Group counselling
        </Link>
        <p className="text-[10.5px] text-muted-foreground">
          {created ? `Group ${created.group_ref} created` : "Filter students by assessment profile"}
        </p>
      </div>

      <PageHeader
        eyebrow="New group session"
        title="Form a group from assessment results"
        description="Set the institution and the assessment filters together. Only students matching every filter are listed, and only from that one institution."
      />

      <OfflineNotice label="You are currently offline. The group can be saved as a draft on this device." />

      <GroupBuilder
        user={user}
        students={studentsQ.items}
        groups={groupsQ.items}
        assessments={assessmentsQ.items}
        onDone={handleDone}
      />
    </div>
  );
}

export default CounsellorGroupsNewPage;
