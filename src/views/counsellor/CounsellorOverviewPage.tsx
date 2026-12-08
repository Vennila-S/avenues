"use client";

import { Link } from "@/lib/router";
import { CalendarPlus, ClipboardPlus } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { PageHeader } from "@/components/common/PageHeader";
import { useOverview } from "@/components/counsellor/overview/useOverview";
import { KpiGrid } from "@/components/counsellor/overview/KpiGrid";
import { CoveragePanel } from "@/components/counsellor/overview/CoveragePanel";
import { AssessmentPanel } from "@/components/counsellor/overview/AssessmentPanel";
import { SchedulePanel } from "@/components/counsellor/overview/SchedulePanel";
import { PriorityPanel } from "@/components/counsellor/overview/PriorityPanel";
import { WorkloadPanel } from "@/components/counsellor/overview/WorkloadPanel";
import { ActivityPanel } from "@/components/counsellor/overview/ActivityPanel";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";

function CounsellorOverviewPage() {
  const { user } = useAuth();
  const overview = useOverview(user);
  const firstName = (user?.full_name || "Counsellor").split(" ")[0];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="My workspace"
        title={`Good day, ${firstName}`}
        description="Assigned students, group and individual sessions, and who needs attention first. Click a session in the schedule to open full details."
        actions={
          <>
            <Link
              to="/counsellor/groups/new"
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Plan group session
            </Link>
            <Link
              to="/counsellor/counselling"
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium transition-colors hover:border-primary/50 hover:text-primary"
            >
              <ClipboardPlus className="h-3.5 w-3.5" aria-hidden="true" /> Log individual request
            </Link>
          </>
        }
      />

      <OfflineNotice />
      {overview.loading && (
        <p className="text-[11px] text-muted-foreground">Loading your caseload and programme activity…</p>
      )}

      <KpiGrid kpis={overview.kpis} coverage={overview.coverage} />

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <CoveragePanel coverage={overview.coverage} />
        <AssessmentPanel assessment={overview.assessment} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <SchedulePanel schedule={overview.schedule} />
        <PriorityPanel priority={overview.priority} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.35fr]">
        <WorkloadPanel workload={overview.workload} user={user} />
        <ActivityPanel activity={overview.activity} />
      </div>
    </div>
  );
}

export default CounsellorOverviewPage;
