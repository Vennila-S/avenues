import { useClient } from "@/components/client/ClientProvider";
import { Card, CardHead, Chip, Empty } from "@/components/client/ui";
import { prettyDay } from "@/lib/client-model";

const TONE = {
  Registration: "info",
  Verification: "positive",
  "Group counselling": "violet",
  "Pathway plan": "ember",
  Mentorship: "caution",
};

export function ActivityFeed() {
  const { model } = useClient();

  return (
    <Card>
      <CardHead
        eyebrow="Recent activity"
        title="Programme activity log"
        description="Operational events only — no counselling notes, raw assessment responses or personal details."
      />
      <div className="px-4 py-3">
        {model.activity.length === 0 ? (
          <Empty title="No programme activity recorded" description="No operational events were recorded for the selected filters and reporting period." />
        ) : (
          <ol className="relative space-y-3 border-l border-border pl-4">
            {model.activity.map((event, index) => (
              <li key={`${event.type}-${event.date}-${index}`} className="relative">
                <span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full border-2 border-card bg-primary" />
                <div className="flex flex-wrap items-center gap-1.5">
                  <Chip tone={TONE[event.type] || "neutral"}>{event.type}</Chip>
                  <span className="text-[10px] text-muted-foreground">{prettyDay(event.date)}</span>
                </div>
                <p className="mt-1 text-[11.5px] font-medium leading-snug">{event.title}</p>
                <p className="text-[10.5px] leading-snug text-muted-foreground">{event.detail}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Card>
  );
}