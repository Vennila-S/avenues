import { Info } from "lucide-react";
import { Panel, Bar, Detail } from "@/components/counsellor/ui";
import { pct } from "@/lib/counsellor";

function InfoDot({ text }) {
  return (
    <span title={text} className="inline-flex cursor-help text-muted-foreground">
      <Info className="h-3 w-3" aria-hidden="true" />
      <span className="sr-only">{text}</span>
    </span>
  );
}

export function CoveragePanel({ coverage }) {
  const { eligible, registered, reached, notReached, byInstitution, byCluster } = coverage;

  return (
    <Panel
      eyebrow="Annexure F · coverage"
      title="Student coverage"
      description="Registration is not the same as meaningful engagement. Reached means the student has completed an assessment or moved further in their guidance journey."
      action={<span className="text-[10.5px] text-muted-foreground">Your assigned institutions only</span>}
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <div className="grid grid-cols-2 gap-3">
            <Detail label={<span className="inline-flex items-center gap-1">Eligible <InfoDot text="Students in your assigned cohorts and institutions." /></span>}>
              <span className="font-heading text-[20px] font-semibold tabular-nums">{eligible}</span>
            </Detail>
            <Detail label={<span className="inline-flex items-center gap-1">Registered <InfoDot text="Students with a platform registration and unique student reference." /></span>}>
              <span className="font-heading text-[20px] font-semibold tabular-nums">{registered}</span>
            </Detail>
            <Detail label={<span className="inline-flex items-center gap-1">Reached <InfoDot text="Assessment completed or further counselling steps recorded." /></span>}>
              <span className="font-heading text-[20px] font-semibold tabular-nums text-emerald-700">{reached}</span>
            </Detail>
            <Detail label={<span className="inline-flex items-center gap-1">Not yet reached <InfoDot text="Registered but no meaningful engagement recorded yet." /></span>}>
              <span className="font-heading text-[20px] font-semibold tabular-nums text-amber-700">{notReached}</span>
            </Detail>
          </div>
          <div className="mt-4 rounded-lg border border-border bg-secondary/40 px-3 py-2.5">
            <div className="flex items-baseline justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Registration to engagement
              </p>
              <p className="text-[11px] font-medium tabular-nums">{pct(reached, Math.max(registered, 1))}%</p>
            </div>
            <Bar value={pct(reached, Math.max(registered, 1))} tone="positive" className="mt-2" />
            <p className="mt-1.5 text-[10.5px] leading-snug text-muted-foreground">
              {registered - reached > 0
                ? `${registered - reached} registered student(s) still need a first meaningful contact.`
                : "Every registered student has had a meaningful contact."}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Institution-wise progress
            </p>
            <ul className="mt-2 space-y-2">
              {byInstitution.length === 0 && (
                <li className="text-[11.5px] text-muted-foreground">No institutions in your current caseload.</li>
              )}
              {byInstitution.slice(0, 4).map((institution) => (
                <li key={institution.name}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-[11.5px] font-medium">{institution.name}</span>
                    <span className="shrink-0 text-[10.5px] tabular-nums text-muted-foreground">
                      {institution.reached}/{institution.eligible} reached
                    </span>
                  </div>
                  <Bar value={pct(institution.reached, institution.eligible)} tone="ember" className="mt-1" />
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Cluster-wise progress
            </p>
            <ul className="mt-2 space-y-2">
              {byCluster.slice(0, 4).map((cluster) => (
                <li key={cluster.name}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-[11.5px] font-medium">{cluster.name}</span>
                    <span className="shrink-0 text-[10.5px] tabular-nums text-muted-foreground">
                      {cluster.reached}/{cluster.eligible}
                    </span>
                  </div>
                  <Bar value={pct(cluster.reached, cluster.eligible)} tone="info" className="mt-1" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Panel>
  );
}