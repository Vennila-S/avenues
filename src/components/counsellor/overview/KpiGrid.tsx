import { Link } from "@/lib/router";
import { Bar } from "@/components/counsellor/ui";
import { pct } from "@/lib/counsellor";
import { cn } from "@/lib/utils";

function CompactMetric({ label, value, hint, tone = "ember", progress, to }) {
  const body = (
    <>
      <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-[18px] font-semibold leading-none tabular-nums tracking-tight">{value}</p>
      {typeof progress === "number" && <Bar value={progress} tone={tone} className="mt-1.5" />}
      {hint && <p className="mt-1 text-[10px] leading-snug text-muted-foreground">{hint}</p>}
    </>
  );

  const classes = cn(
    "rounded-md border border-border/80 bg-card px-2.5 py-2",
    to && "transition hover:border-primary/40 hover:shadow-[var(--surface-shadow)]",
  );

  if (to) {
    return (
      <Link to={to} className={classes}>
        {body}
      </Link>
    );
  }

  return <div className={classes}>{body}</div>;
}

export function KpiGrid({ kpis, coverage }) {
  return (
    <div className="avenues-grid-3">
      <CompactMetric
        to="/counsellor/students"
        label="Assigned students"
        value={kpis.assignedStudents}
        hint={`${coverage.reached} reached · ${coverage.notReached} gap`}
        tone="ember"
        progress={pct(coverage.reached, Math.max(coverage.registered, 1))}
      />
      <CompactMetric
        to="/counsellor/profiling"
        label="Assessed"
        value={`${kpis.assessmentCompletionPct ?? 0}%`}
        hint="Completed / reviewed"
        tone="positive"
        progress={kpis.assessmentCompletionPct ?? 0}
      />
      <CompactMetric
        to="/counsellor/profiling"
        label="Pending review"
        value={kpis.assessmentPendingReview ?? 0}
        hint="Need counsellor review"
        tone="caution"
      />
      <CompactMetric
        to="/counsellor/counselling"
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
        to="/counsellor/followups"
        label="Follow-ups due"
        value={kpis.followUpsOverdue ?? 0}
        hint={`${kpis.openFollowUps ?? 0} open total`}
        tone={(kpis.followUpsOverdue ?? 0) > 0 ? "critical" : "neutral"}
      />
      <CompactMetric
        to="/counsellor/groups"
        label="Group sessions"
        value={`${kpis.groupsCompleted ?? 0}/${kpis.groupsPlanned ?? 0}`}
        hint="Done / planned"
        tone="violet"
      />
    </div>
  );
}
