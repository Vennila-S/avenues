import { Bar } from "@/components/counsellor/ui";
import { pct } from "@/lib/counsellor";

function CompactMetric({ label, value, hint, tone = "ember", progress }) {
  return (
    <div className="rounded-md border border-border/80 bg-card px-2.5 py-2">
      <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-[18px] font-semibold leading-none tabular-nums tracking-tight">{value}</p>
      {typeof progress === "number" && <Bar value={progress} tone={tone} className="mt-1.5" />}
      {hint && <p className="mt-1 text-[10px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function KpiGrid({ kpis, coverage }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
      <CompactMetric
        label="Students"
        value={kpis.assignedStudents}
        hint={`${coverage.reached} reached · ${coverage.notReached} gap`}
        tone="ember"
        progress={pct(coverage.reached, Math.max(coverage.registered, 1))}
      />
      <CompactMetric
        label="Assessed"
        value={`${kpis.assessmentCompletionPct ?? 0}%`}
        hint="Completed / reviewed"
        tone="positive"
        progress={kpis.assessmentCompletionPct ?? 0}
      />
      <CompactMetric
        label="Pending review"
        value={kpis.assessmentPendingReview ?? 0}
        hint="Need counsellor review"
        tone="caution"
      />
      <CompactMetric
        label="Counselling queue"
        value={kpis.counsellingQueue ?? kpis.openReferrals ?? 0}
        hint={
          (kpis.averageWaitDays ?? 0) > 0
            ? `Avg wait ${kpis.averageWaitDays}d`
            : "Open requests"
        }
        tone="info"
      />
      <CompactMetric
        label="Follow-ups due"
        value={kpis.followUpsOverdue ?? 0}
        hint={`${kpis.openFollowUps ?? 0} open total`}
        tone={(kpis.followUpsOverdue ?? 0) > 0 ? "critical" : "neutral"}
      />
      <CompactMetric
        label="Group sessions"
        value={`${kpis.groupsCompleted ?? 0}/${kpis.groupsPlanned ?? 0}`}
        hint="Done / planned"
        tone="violet"
      />
    </div>
  );
}
