import { ClipboardCheck, Compass, CalendarClock, Users } from "lucide-react";
import { Metric } from "@/components/counsellor/ui";
import { pct } from "@/lib/counsellor";

export function KpiGrid({ kpis, coverage }) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
      <Metric
        label="Assigned students"
        value={kpis.assignedStudents}
        hint={`${coverage.reached} reached · ${coverage.notReached} not yet reached`}
        icon={Users}
        tone="ember"
        progress={pct(coverage.reached, Math.max(coverage.registered, 1))}
      />
      <Metric
        label="Assessments reviewed"
        value={kpis.assessmentsReviewed}
        hint="Reports interpreted with the student"
        icon={ClipboardCheck}
        tone="positive"
      />
      <Metric
        label="Group sessions planned"
        value={kpis.groupsPlanned}
        hint={`${kpis.groupsCompleted} completed this cycle`}
        icon={CalendarClock}
        tone="violet"
      />
      <Metric
        label="Open individual referrals"
        value={kpis.openReferrals}
        hint={`${kpis.upcomingAppointments} appointment(s) scheduled`}
        icon={Compass}
        tone="info"
      />
      <Metric label="Pending pathway plans" value={kpis.pendingPlans} hint="Drafts and plans in review" tone="caution" />
      <Metric label="Open follow-ups" value={kpis.openFollowUps} hint="Across mentorship and counselling" tone="ember" />
      <Metric label="Upcoming appointments" value={kpis.upcomingAppointments} hint="Individual counselling only" tone="info" />
      <Metric label="Groups completed" value={kpis.groupsCompleted} hint="Attendance and outcomes recorded" tone="positive" />
    </div>
  );
}