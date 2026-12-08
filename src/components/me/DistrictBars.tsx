import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState } from "@/components/common/EmptyState";

export function DistrictBars({ items }) {
  const counts = {};
  items.forEach((student) => {
    const district = student.district || "Unassigned";
    counts[district] = (counts[district] || 0) + 1;
  });

  const rows = Object.entries(counts)
    .map(([district, count]) => ({ district, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const max = Math.max(1, ...rows.map((row) => row.count));

  return (
    <SectionCard title="Reach by district" description="Students supported, top six districts">
      {rows.length === 0 ? (
        <EmptyState title="No students yet" description="District coverage appears once students are on record." />
      ) : (
        <ul className="space-y-3.5">
          {rows.map((row) => (
            <li key={row.district}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[12.5px] font-medium">{row.district}</span>
                <span className="font-heading text-[12.5px] font-semibold text-muted-foreground">
                  {row.count}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary/85"
                  style={{ width: `${Math.max(6, (row.count / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}