import { useClient } from "@/components/client/ClientProvider";
import { BarList } from "@/components/client/charts";
import { Card, CardBody, CardHead, Chip } from "@/components/client/ui";
import { CATEGORY_LABEL, COHORT_LABEL, num } from "@/lib/client-model";

function Figure({ label, value, hint }) {
  return (
    <div className="avenues-inset-card px-3 py-2.5">
      <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#4A2410]/70">{label}</p>
      <p className="mt-1 font-heading text-[20px] font-semibold leading-none tabular-nums">{num(value)}</p>
      {hint && <p className="mt-1 text-[10px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function ParticipationSummary() {
  const { model } = useClient();
  const { coverage, registration } = model;

  const institutions = model.institutions.slice(0, 6).map((row) => ({
    key: row.name,
    label: row.name,
    value: row.verified,
    display: num(row.verified),
    percent: row.verified ? Math.round((row.verified / Math.max(1, coverage.verified)) * 1000) / 10 : 0,
  }));

  return (
    <Card>
      <CardHead
        title="Programme participation profile"
        description="Verified students by geography, institution type, class and cohort."
        action={<Chip tone="info">Programme Base {num(coverage.verified)}</Chip>}
      />

      <CardBody className="space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Figure label="Districts" value={coverage.districts} hint="In authorised scope" />
          <Figure label="Blocks" value={coverage.blocks} hint="With verified students" />
          <Figure label="Institutions" value={coverage.institutions} hint="Participating" />
          <Figure label="Categories" value={coverage.categories} hint="Government, aided, private" />
          <Figure label="Classes" value={coverage.classes} hint="Classes and years" />
          <Figure label="Cohorts" value={coverage.cohorts} hint="IX–X, XI–XII, college" />
        </div>

        <div className="grid gap-4 border-t border-[#B35D2D]/20 pt-4 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Institutions by verified students
            </p>
            <BarList data={institutions} tone="info" />
          </div>
          <div className="space-y-3">
            <div>
              <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Institution category</p>
              <ul className="space-y-1.5">
                {registration.byCategory.map((row) => (
                  <li key={row.key} className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="text-muted-foreground">{CATEGORY_LABEL[row.key] || row.label}</span>
                    <span className="tabular-nums">
                      <span className="font-semibold">{row.display}</span>
                      <span className="ml-1.5 text-muted-foreground">{row.percent}%</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Cohort</p>
              <ul className="space-y-1.5">
                {registration.byCohort.map((row) => (
                  <li key={row.key} className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="text-muted-foreground">{COHORT_LABEL[row.key] || row.label}</span>
                    <span className="tabular-nums">
                      <span className="font-semibold">{row.display}</span>
                      <span className="ml-1.5 text-muted-foreground">{row.percent}%</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}