import { CalendarCheck2, CalendarClock, ClipboardCheck, Users } from "lucide-react";
import { Metric } from "@/components/counsellor/ui";
import { pct } from "@/lib/counsellor";

export function KpiGrid({ kpis, coverage }) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
      <Metric
        label="Assigned students"
        value={kpis.assignedStudents}
        hint={`${coverage.reached} assessed · ${coverage.notReached} pending`}
        icon={Users}
        tone="ember"
        progress={pct(coverage.reached, Math.max(coverage.registered, 1))}
      />
      <Metric
        label="Assessments reviewed"
        value={kpis.assessmentsReviewed}
        hint="Reports reviewed with students"
        icon={ClipboardCheck}
        tone="positive"
      />
      <Metric
        label="Group sessions planned"
        value={kpis.groupsPlanned}
        hint="Draft, planned or scheduled"
        icon={CalendarClock}
        tone="violet"
      />
      <Metric
        label="Group sessions completed"
        value={kpis.groupsCompleted}
        hint="Finished this cycle"
        icon={CalendarCheck2}
        tone="positive"
      />
    </div>
  );
}
