import {
  CalendarCheck2,
  ClipboardList,
  Clock3,
  GraduationCap,
  Users,
  AlertTriangle,
} from "lucide-react";
import { StatCard } from "@/components/common/StatCard";
import { pct } from "@/lib/counsellor";
import { cn } from "@/lib/utils";

export function KpiGrid({ kpis, coverage }) {
  const reachPct = pct(coverage.reached, Math.max(coverage.registered, 1));

  return (
    <div className="avenues-grid-kpi">
      <StatCard
        tone="ember"
        label="Assigned students"
        value={kpis.assignedStudents}
        hint={`${coverage.reached} reached · ${coverage.notReached} gap · ${reachPct}% coverage`}
        icon={Users}
      />
      <StatCard
        tone="positive"
        label="Assessed"
        value={`${kpis.assessmentCompletionPct ?? 0}%`}
        hint="Completed / reviewed"
        icon={GraduationCap}
      />
      <StatCard
        tone="caution"
        label="Pending review"
        value={kpis.assessmentPendingReview ?? 0}
        hint="Need counsellor review"
        icon={ClipboardList}
      />
      <StatCard
        tone="info"
        label="Counselling queue"
        value={kpis.counsellingQueue ?? kpis.openReferrals ?? 0}
        hint={
          (kpis.averageWaitDays ?? 0) > 0
            ? `Avg wait ${kpis.averageWaitDays}d`
            : "Open requests"
        }
        icon={Clock3}
      />
      <StatCard
        tone={(kpis.followUpsOverdue ?? 0) > 0 ? "critical" : "neutral"}
        label="Follow-ups due"
        value={kpis.followUpsOverdue ?? 0}
        hint={`${kpis.openFollowUps ?? 0} open total`}
        icon={AlertTriangle}
      />
      <StatCard
        tone="violet"
        label="Group sessions"
        value={`${kpis.groupsCompleted ?? 0}/${kpis.groupsPlanned ?? 0}`}
        hint="Done / planned"
        icon={CalendarCheck2}
      />
    </div>
  );
}
