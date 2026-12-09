import {
  CalendarCheck2,
  ClipboardCheck,
  ClipboardList,
  Flag,
  Percent,
  Users,
} from "lucide-react";
import { Metric } from "@/components/counsellor/ui";
import { pct } from "@/lib/counsellor";

export function KpiGrid({ kpis, coverage }) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
      <Metric
        label="Assigned students"
        value={kpis.assignedStudents}
        hint={`${coverage.reached} assessed · ${coverage.notReached} pending`}
        icon={Users}
        tone="ember"
        progress={pct(coverage.reached, Math.max(coverage.registered, 1))}
      />
      <Metric
        label="Assessment completion"
        value={`${kpis.assessmentCompletionPct ?? 0}%`}
        hint="Completed or reviewed among assigned"
        icon={Percent}
        tone="positive"
        progress={kpis.assessmentCompletionPct ?? 0}
      />
      <Metric
        label="Pending review"
        value={kpis.assessmentPendingReview ?? 0}
        hint="Completed assessments still needing review"
        icon={ClipboardCheck}
        tone="caution"
      />
      <Metric
        label="Counselling queue"
        value={kpis.counsellingQueue ?? kpis.openReferrals ?? 0}
        hint={
          (kpis.averageWaitDays ?? 0) > 0
            ? `Open individual requests · avg wait ${kpis.averageWaitDays} day(s)`
            : "Open individual counselling requests"
        }
        icon={ClipboardList}
        tone="info"
      />
      <Metric
        label="Follow-ups overdue"
        value={kpis.followUpsOverdue ?? 0}
        hint={`${kpis.openFollowUps ?? 0} open follow-up(s) in total`}
        icon={Flag}
        tone={(kpis.followUpsOverdue ?? 0) > 0 ? "critical" : "neutral"}
      />
      <Metric
        label="Group sessions"
        value={`${kpis.groupsCompleted ?? 0} / ${kpis.groupsPlanned ?? 0}`}
        hint="Completed / planned or scheduled"
        icon={CalendarCheck2}
        tone="violet"
        footnote={`${kpis.groupsPlanned ?? 0} still in pipeline`}
      />
    </div>
  );
}
