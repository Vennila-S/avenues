import { SectionCard } from "@/components/common/SectionCard";
import { StatusPill } from "@/components/common/StatusPill";
import { EmptyState } from "@/components/common/EmptyState";

const BANDS = [
  { key: "emerging", label: "Emerging" },
  { key: "proficient", label: "Proficient" },
  { key: "advanced", label: "Advanced" },
];

export function OutcomeBands({ items }) {
  const counts = BANDS.map((band) => ({
    ...band,
    count: items.filter((item) => item.band === band.key).length,
  }));
  const total = items.length;

  return (
    <SectionCard title="Assessment outcomes" description="Result bands across the cohort">
      {total === 0 ? (
        <EmptyState title="No results yet" description="Outcomes appear once assessments are recorded." />
      ) : (
        <ul className="space-y-3.5">
          {counts.map((band) => (
            <li key={band.key}>
              <div className="flex items-center justify-between gap-3">
                <StatusPill value={band.key} />
                <span className="text-[12px] tabular-nums text-muted-foreground">
                  {band.count} · {Math.round((band.count / total) * 100)}%
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary/85"
                  style={{ width: `${Math.max(3, Math.round((band.count / total) * 100))}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}