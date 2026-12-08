import { SectionCard } from "@/components/common/SectionCard";
import { StatusPill } from "@/components/common/StatusPill";
import { EmptyState } from "@/components/common/EmptyState";

export function ProgrammeCoverage({ items }) {
  return (
    <SectionCard
      title="Programme coverage"
      description="Enrolment against target, district by district"
      bodyClassName="px-0 py-0"
    >
      {items.length === 0 ? (
        <div className="px-5 py-5">
          <EmptyState title="No programmes yet" description="Programmes will show their coverage here." />
        </div>
      ) : (
        <ul className="divide-y divide-border/70">
          {items.map((programme) => {
            const target = programme.students_target || 0;
            const enrolled = programme.students_enrolled || 0;
            const percent = target ? Math.min(100, Math.round((enrolled / target) * 100)) : 0;
            return (
              <li key={programme.id} className="px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium">{programme.name}</p>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                      {programme.district || "Statewide"}
                      {programme.cohort ? ` · ${programme.cohort}` : ""}
                    </p>
                  </div>
                  <StatusPill value={programme.status} />
                </div>
                <div className="mt-2.5 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
                  </div>
                  <span className="shrink-0 text-[11.5px] tabular-nums text-muted-foreground">
                    {enrolled}/{target || "—"} · {percent}%
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}