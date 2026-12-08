import { useClient } from "@/components/client/ClientProvider";
import { Card, CardHead, ProgressRow } from "@/components/client/ui";

export function ProgressOverview() {
  const { model } = useClient();
  return (
    <Card>
      <CardHead
        eyebrow="Programme progress"
        title="Delivery progress by workstream"
        description="Each percentage shows its own numerator and denominator. Individual counselling and pathway plans apply only where they are required."
      />
      <div className="divide-y divide-border/60 px-4 py-1">
        {model.progress.map((stage) => (
          <ProgressRow
            key={stage.key}
            label={stage.label}
            value={stage.value}
            denominator={stage.denominator}
            percent={stage.percent}
            note={stage.note}
            tone={stage.tone}
          />
        ))}
      </div>
    </Card>
  );
}