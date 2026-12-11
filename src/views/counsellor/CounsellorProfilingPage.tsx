"use client";

import { useState } from "react";
import { Link } from "@/lib/router";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { MacroProfilingBoard } from "@/components/counsellor/profiling/MacroProfilingBoard";
import { ProfilingGroupsPanel } from "@/components/counsellor/profiling/ProfilingGroupsPanel";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { Segmented } from "@/components/counsellor/ui";

export default function CounsellorProfilingPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"profiles" | "groups">("profiles");
  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const groupsQ = useCollection(
    () => base44.entities.ProfilingGroup.list({ sort: "-created_date", limit: 200 }),
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Counsellor workspace"
        title="Profiling"
        description="Assign macro profiles, filter by profile type, manage profiling groups, then create group sessions from selected students."
        actions={
          <>
            <Segmented
              options={[
                { key: "profiles", label: "Profiles", count: studentsQ.items.length },
                { key: "groups", label: "Groups", count: groupsQ.items.filter((g) => g.status !== "archived").length },
              ]}
              value={tab}
              onChange={(key) => setTab(key as "profiles" | "groups")}
              className="rounded-md p-0.5"
            />
            <Link
              to="/counsellor/groups/new"
              className="inline-flex h-7 items-center rounded-md bg-primary px-2.5 text-[11px] font-medium text-primary-foreground hover:bg-primary/90"
            >
              Create group session
            </Link>
          </>
        }
      />

      <OfflineNotice label="You are offline. Profile and group changes need a connection to save." />

      {tab === "profiles" ? (
        <MacroProfilingBoard
          user={user}
          students={studentsQ.items}
          loading={studentsQ.loading}
          onChanged={studentsQ.refresh}
          onGroupSaved={() => {
            groupsQ.refresh();
            setTab("groups");
          }}
        />
      ) : (
        <ProfilingGroupsPanel
          user={user}
          students={studentsQ.items}
          groups={groupsQ.items}
          loading={groupsQ.loading}
          onChanged={groupsQ.refresh}
        />
      )}
    </div>
  );
}
