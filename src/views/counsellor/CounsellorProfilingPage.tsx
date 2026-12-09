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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/counsellor" className="text-[12px] font-medium text-muted-foreground hover:text-foreground">
          ← Counsellor overview
        </Link>
        <Link to="/counsellor/groups/new" className="text-[12px] font-medium text-primary hover:underline">
          Create group session
        </Link>
      </div>

      <PageHeader
        eyebrow="Profiling"
        title="Profile students into 5 macro groups"
        description="Confirm Technology, Biology, Commerce, Psychology or Legal, then group by district, block and institution so students are not combined on macro alone. Schedule sessions from Group counselling."
        actions={
          <Segmented
            options={[
              { key: "profiles", label: "Profiles", count: studentsQ.items.length },
              { key: "groups", label: "Groups", count: groupsQ.items.filter((g) => g.status !== "archived").length },
            ]}
            value={tab}
            onChange={(key) => setTab(key as "profiles" | "groups")}
          />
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
