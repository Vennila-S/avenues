"use client";

import { Link } from "@/lib/router";
import { CalendarPlus, Layers3 } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { PageHeader } from "@/components/common/PageHeader";
import { useOverview } from "@/components/counsellor/overview/useOverview";
import { KpiGrid } from "@/components/counsellor/overview/KpiGrid";
import { AssessmentPanel } from "@/components/counsellor/overview/AssessmentPanel";
import { SchedulePanel } from "@/components/counsellor/overview/SchedulePanel";
import { PriorityPanel } from "@/components/counsellor/overview/PriorityPanel";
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
        description="See your caseload, complete profiling, and run group sessions. Open the schedule for session details."
        actions={
          <>
            <Link
              to="/counsellor/profiling"
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Layers3 className="h-3.5 w-3.5" aria-hidden="true" /> Profiling
            </Link>
            <Link
              to="/counsellor/groups/new"
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium transition-colors hover:border-primary/50 hover:text-primary"
            >
              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Plan group session
            </Link>
          </>
        }
      />

      <OfflineNotice />
      {overview.loading && (
        <p className="text-[12px] text-muted-foreground">Loading your caseload…</p>
      )}

      <KpiGrid kpis={overview.kpis} coverage={overview.coverage} />

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <SchedulePanel schedule={overview.schedule} />
        <PriorityPanel priority={overview.priority} />
      </div>

      <AssessmentPanel assessment={overview.assessment} />
    </div>
  );
}

export default CounsellorOverviewPage;
