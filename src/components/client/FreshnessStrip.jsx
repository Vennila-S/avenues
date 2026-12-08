import { useClient } from "@/components/client/ClientProvider";
import { Chip } from "@/components/client/ui";
import { prettyDateTime } from "@/lib/client-model";

// Data freshness strip: every analytical screen states when its numbers were
// generated, which period they cover and whether the source is in sync.
export function FreshnessStrip({ note }) {
  const { model } = useClient();
  const freshness = model.freshness || {};
  const healthy = (freshness.status || "healthy") === "healthy";

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg border border-border bg-secondary/40 px-3 py-2 text-[10.5px] text-muted-foreground">
      <span>
        Last data refresh <span className="font-medium text-foreground">{prettyDateTime(freshness.generatedAt)}</span>
      </span>
      <span>
        Reporting period <span className="font-medium text-foreground">{freshness.period?.label || "Overall programme period"}</span>
      </span>
      <span>
        Last synchronisation <span className="font-medium text-foreground">{prettyDateTime(freshness.lastSync)}</span>
      </span>
      <Chip tone={healthy ? "positive" : "caution"}>{healthy ? "Source in sync" : "Synchronisation delayed"}</Chip>
      <span className="text-[10px]">Source: EKH-IYEP programme records ({(freshness.sources || []).length} datasets)</span>
      {note && <span className="basis-full text-[10px] leading-relaxed">{note}</span>}
    </div>
  );
}