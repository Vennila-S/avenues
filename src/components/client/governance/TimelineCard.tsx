import { useClient } from "@/components/client/ClientProvider";
import { Card, CardHead, Chip, ProgressRow } from "@/components/client/ui";
import { num, pct, prettyDay } from "@/lib/client-model";

export function TimelineCard() {
  const { model } = useClient();
  const { timeline, deliverables, milestones } = model.governance;
  const completedMilestones = milestones.accepted;

  const figures = [
    { label: "Programme start", value: prettyDay(timeline.start) },
    { label: "Programme end", value: prettyDay(timeline.end) },
    { label: "Reporting month", value: timeline.total ? `Month ${timeline.elapsed} of ${timeline.total}` : "Not recorded" },
    { label: "Current phase", value: timeline.phase },
    { label: "Deliverables accepted", value: `${deliverables.accepted}/${deliverables.total}` },
    { label: "Milestones delayed", value: num(milestones.delayed) },
  ];

  return (
    <Card>
      <CardHead
        eyebrow="Programme timeline"
        title="Twelve-month rollout progress"
        description="Timeline progress is measured from the contracted programme period; deliverable progress is the average recorded completion."
        action={<Chip tone="info">{timeline.phase}</Chip>}
      />
      <div className="grid grid-cols-2 gap-2.5 px-4 py-3 sm:grid-cols-3 lg:grid-cols-6">
        {figures.map((figure) => (
          <div key={figure.label}>
            <p className="text-[9px] font-semibold uppercase leading-tight tracking-[0.13em] text-muted-foreground">{figure.label}</p>
            <p className="mt-1 text-[12px] font-semibold leading-tight">{figure.value}</p>
          </div>
        ))}
      </div>
      <div className="divide-y divide-border/60 border-t border-border/70 px-4 py-1">
        <ProgressRow
          label="Contract period elapsed"
          value={timeline.elapsed}
          denominator={timeline.total}
          percent={timeline.progress}
          note="Months elapsed against the contracted programme period."
          tone="info"
        />
        <ProgressRow
          label="Average deliverable completion"
          value={deliverables.accepted}
          denominator={deliverables.total}
          percent={deliverables.averageCompletion}
          note="Mean recorded completion across D1–D7. Acceptance is reported separately from submission."
          tone="positive"
        />
        <ProgressRow
          label="Milestones accepted"
          value={completedMilestones}
          denominator={milestones.total}
          percent={pct(completedMilestones, milestones.total)}
          note="Only accepted milestones count; submitted milestones are reported separately below."
          tone="positive"
        />
      </div>
    </Card>
  );
}