import { Panel, Bar } from "@/components/counsellor/ui";
import { pct } from "@/lib/counsellor";

export function ActivityPanel({ activity }) {
  const rows = [
    {
      label: "Group counselling attendance",
      value: `${activity.attendanceAverage}%`,
      bar: activity.attendanceAverage,
      tone: "positive",
    },
    {
      label: "Individual guidance completed",
      value: `${activity.individualCompleted}/${activity.individualTotal}`,
      bar: pct(activity.individualCompleted, Math.max(activity.individualTotal, 1)),
      tone: "ember",
    },
    {
      label: "Plans generated",
      value: activity.plansGenerated,
      bar: pct(activity.plansGenerated, Math.max(activity.plansGenerated, 1)),
      tone: "info",
    },
    {
      label: "Plans shared with students",
      value: activity.plansShared,
      bar: pct(activity.plansShared, Math.max(activity.plansGenerated, 1)),
      tone: "violet",
    },
    {
      label: "Action plans underway",
      value: activity.plansActioned,
      bar: pct(activity.plansActioned, Math.max(activity.plansGenerated, 1)),
      tone: "caution",
    },
    {
      label: "Mentorship events completed",
      value: activity.mentorshipCompleted,
      bar: pct(activity.mentorshipCompleted, Math.max(activity.mentorshipCompleted, 1)),
      tone: "positive",
    },
  ];

  return (
    <Panel
      eyebrow="Programme indicators"
      title="Operational activity"
      description="Aggregated activity only — no individual assessment responses or counselling notes appear in this summary."
      action={<span className="text-[10.5px] text-muted-foreground">Current cycle</span>}
    >
      <ul className="space-y-2.5">
        {rows.map((row) => (
          <li key={row.label}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[11.5px]">{row.label}</span>
              <span className="shrink-0 text-[11.5px] font-medium tabular-nums">{row.value}</span>
            </div>
            <Bar value={row.bar} tone={row.tone} className="mt-1" />
          </li>
        ))}
      </ul>
      <p className="mt-3 border-t border-border pt-2.5 text-[10px] leading-snug text-muted-foreground">
        {activity.feedbackCollected} mentorship event(s) have written feedback on record. Student feedback is reported in
        aggregate.
      </p>
    </Panel>
  );
}