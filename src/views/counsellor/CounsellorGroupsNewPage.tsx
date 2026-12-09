"use client";

import { useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@/lib/router";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { GroupBuilder } from "@/components/counsellor/groups/GroupBuilder";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { MACRO_PROFILE_BY_KEY, type MacroProfileKey } from "@/lib/macroProfiling";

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
  const search = useSearch<{
    macro?: string;
    refs?: string;
    path?: string;
    profilingGroupId?: string;
    from?: string;
  }>();
  const [created, setCreated] = useState(null);
  const fromSessions = search.from === "sessions";

  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);
  const profilingQ = useCollection(
    () => base44.entities.ProfilingGroup.list({ sort: "-created_date", limit: 200 }),
    [],
  );
  const assessmentsQ = useCollection(loadAssessments, []);

  const initialMacro = search.macro && MACRO_PROFILE_BY_KEY[search.macro as MacroProfileKey] ? search.macro : "";
  const initialMemberRefs = useMemo(
    () =>
      String(search.refs || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    [search.refs],
  );
  const initialPath = search.path === "profiling" || search.profilingGroupId ? "profiling" : "filters";

  function handleDone(group, error) {
    if (group) {
      setCreated(group);
      toast.success(`Session ${group.group_ref} scheduled`);
      if (fromSessions) {
        navigate({ to: "/counsellor/sessions/$sessionId", params: { sessionId: group.group_ref || group.id } });
        return;
      }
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
        <Link
          to={fromSessions ? "/counsellor/sessions" : "/counsellor/groups"}
          className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
        >
          ← {fromSessions ? "Sessions" : "Group counselling"}
        </Link>
        <p className="text-[10.5px] text-muted-foreground">
          {created ? `Group ${created.group_ref} created` : "Filter students or pick a profiling group"}
        </p>
      </div>

      <PageHeader
        eyebrow="New group session"
        title="Form a group counselling session"
        description="Create by cohort, location, macro and cluster, or start from a saved Profiling group. Then fill the session record — choose online or offline (venue required when offline), date, times, purpose and objective."
      />

      <OfflineNotice label="You are currently offline. The group can be saved as a draft on this device." />

      <GroupBuilder
        user={user}
        students={studentsQ.items}
        groups={groupsQ.items}
        assessments={assessmentsQ.items}
        profilingGroups={profilingQ.items}
        onDone={handleDone}
        initialMacro={initialMacro}
        initialMemberRefs={initialMemberRefs}
        initialPath={initialPath}
        initialProfilingGroupId={search.profilingGroupId || ""}
      />
    </div>
  );
}

export default CounsellorGroupsNewPage;
