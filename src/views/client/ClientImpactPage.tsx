"use client";

import { Link } from "@/lib/router";
import { FileDown } from "lucide-react";
import { useClient } from "@/components/client/ClientProvider";
import { BreakdownCard } from "@/components/client/BreakdownCard";
import { BarList } from "@/components/client/charts";
import { Card, CardHead, Chip, Note, ProgressRow, Table, Td, btn } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { num, pct, prettyDateTime } from "@/lib/client-model";
import { KpiFigure } from "@/components/common/KpiFigure";

function OutcomeColumn({ title, rows, tone, note }) {
  return (
    <div className="rounded-lg border border-border px-3.5 py-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{title}</p>
        <Chip tone={tone}>{rows.length}</Chip>
      </div>
      <ul className="mt-2 space-y-1.5">
        {rows.map((row) => (
          <li key={row.label} className="flex items-baseline justify-between gap-2 text-[11.5px]">
            <span className="min-w-0 text-muted-foreground">{row.label}</span>
            <span className="shrink-0 font-semibold tabular-nums">{num(row.value)}</span>
          </li>
        ))}
      </ul>
      {note && <p className="mt-2 text-[10px] leading-snug text-muted-foreground">{note}</p>}
    </div>
  );
}

function ClientImpactPage() {
  const { model } = useClient();
  const { impact, coverage, assessment } = model;
  const pathway = impact.pathway;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Programme impact"
        title="Consolidated programme performance"
        actions={
          <Link to="/client/report-preview" search={{ report: "impact" }} className={btn.primary}>
            <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
            Open impact report
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-secondary/30 px-3.5 py-2 text-[10.5px] text-muted-foreground">
        <span>
          Reporting period: <span className="font-semibold text-foreground">{model.meta.period.label}</span>
        </span>
        <span className="text-border">|</span>
        <span>
          Data last updated: <span className="font-semibold text-foreground">{prettyDateTime(model.meta.generatedAt)}</span>
        </span>
        <span className="text-border">|</span>
        <span>
          Programme Base: <span className="font-semibold text-foreground">{num(coverage.verified)}</span>
        </span>
      </div>

      <div className="avenues-grid-kpi">
        {model.kpis.slice(0, 4).map((kpi) => (
          <KpiFigure
            key={kpi.key}
            tone={kpi.tone}
            label={kpi.label}
            value={num(kpi.value)}
            hint={kpi.percent != null ? `${kpi.percent}% of ${num(kpi.denominator)}` : undefined}
            size="lg"
          />
        ))}
      </div>
      <PageRoleSummary>
        Programme impact — review consolidated outcomes against the Programme Base, then open the impact report for a printable view.
      </PageRoleSummary>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr]">
        <Card>
          <CardHead
            eyebrow="Impact summary"
            title="Student reach and delivery"
            description="Reach is counted from participation records, not from registration."
          />
          <div className="divide-y divide-border/60 px-4 py-1">
            <ProgressRow label="Verified Programme Base" value={coverage.verified} denominator={coverage.registered} percent={model.registration.verificationRate} note="Verified students against the Registration Base." tone="positive" />
            <ProgressRow label="Assessment completion" value={assessment.completed} denominator={assessment.assigned} percent={assessment.completionRate} note="Completed against assessments assigned." tone="violet" />
            <ProgressRow label="Students reached through counselling" value={model.counselling.engagement.participation} denominator={coverage.verified} percent={model.counselling.engagement.participationRate} note="Distinct verified students who participated." tone="ember" />
            <ProgressRow label="Pathway plans generated" value={pathway.generated} denominator={pathway.eligible} percent={pct(pathway.generated, pathway.eligible)} note="Plans against students eligible for pathway planning." tone="info" />
            <ProgressRow label="Plans acknowledged by students" value={pathway.acknowledged} denominator={pathway.generated} percent={pct(pathway.acknowledged, pathway.generated)} note="Acknowledgement is not evidence of career entry or completion." tone="caution" />
          </div>
        </Card>

        <BreakdownCard
          eyebrow="Participation analysis"
          title="Who the programme reached"
          description="Distribution of the verified Programme Base."
          tone="info"
          dimensions={[
            { key: "district", label: "District", data: coverage.byDistrict },
            { key: "block", label: "Block", data: coverage.byBlock },
            { key: "class", label: "Class", data: coverage.byClass },
            { key: "gender", label: "Gender", data: coverage.byGender },
            { key: "age", label: "Age group", data: coverage.byAge },
            { key: "category", label: "Category", data: coverage.byCategory },
          ]}
          footnote="Demographic buckets below five are suppressed."
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHead
            eyebrow="Assessment impact"
            title="Profile and aptitude trends"
            description="Aggregate assessment indicators across the programme."
          />
          <div className="grid grid-cols-2 gap-2 px-4 py-3">
            {[
              { label: "Students completing assessment", value: assessment.completed },
              { label: "Assessment reports available", value: assessment.reportsAvailable },
              { label: "Students categorised", value: model.profiles.assessed },
              { label: "Mixed profile students", value: model.profiles.combined.mixed },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-border px-3 py-2">
                <p className="text-[9px] uppercase leading-tight tracking-[0.1em] text-muted-foreground">{item.label}</p>
                <p className="mt-1 font-heading text-[17px] font-semibold tabular-nums">{num(item.value)}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-border/70 px-4 py-3">
            <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Career interest distribution</p>
            <BarList data={model.profiles.interest.slice(0, 6)} tone="violet" />
          </div>
        </Card>

        <Card>
          <CardHead
            eyebrow="Counselling impact"
            title="Guidance delivered"
            description="Group and individual delivery with student reach."
          />
          <div className="grid grid-cols-2 gap-2 px-4 py-3">
            {[
              { label: "Group sessions conducted", value: model.counselling.completed },
              { label: "Total student attendance", value: model.counselling.attended },
              { label: "Individual requests", value: model.counselling.requests.total },
              { label: "Individual sessions completed", value: model.counselling.requests.completed },
              { label: "Follow-ups closed", value: model.counselling.followUps.closed },
              { label: "Students reached", value: model.counselling.engagement.participation },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-border px-3 py-2">
                <p className="text-[9px] uppercase leading-tight tracking-[0.1em] text-muted-foreground">{item.label}</p>
                <p className="mt-1 font-heading text-[17px] font-semibold tabular-nums">{num(item.value)}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <CardHead
          eyebrow="Career pathways"
          title="Pathway planning and follow-through"
          description="Plan generation is a programme output. It is not evidence that a student entered or completed the recommended pathway."
        />
        <Table
          head={[
            { key: "stage", label: "Stage" },
            { key: "count", label: "Count", align: "right" },
            { key: "denominator", label: "Denominator", align: "right" },
            { key: "percent", label: "Percent", align: "right" },
          ]}
          minWidth={520}
        >
          {[
            { stage: "Eligible for pathway planning", count: pathway.eligible, denominator: pathway.eligible },
            { stage: "Plans generated", count: pathway.generated, denominator: pathway.eligible },
            { stage: "Plans shared", count: pathway.shared, denominator: pathway.generated },
            { stage: "Plans acknowledged", count: pathway.acknowledged, denominator: pathway.generated },
            { stage: "Actions started", count: pathway.actionsStarted, denominator: pathway.generated },
            { stage: "Actions in progress", count: pathway.actionsInProgress, denominator: pathway.generated },
            { stage: "Actions completed", count: pathway.actionsCompleted, denominator: pathway.generated },
            { stage: "Stream explorations (Classes IX–X)", count: pathway.streamExplorations, denominator: model.registration.verified },
          ].map((row) => (
            <tr key={row.stage}>
              <Td>{row.stage}</Td>
              <Td align="right">{num(row.count)}</Td>
              <Td align="right">{num(row.denominator)}</Td>
              <Td align="right">{pct(row.count, row.denominator)}%</Td>
            </tr>
          ))}
        </Table>
        <div className="border-t border-border/70 px-4 py-3">
          <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Courses and opportunities recommended
          </p>
          {pathway.options.length ? (
            <BarList data={pathway.options} tone="positive" showPercent={false} />
          ) : (
            <p className="text-[11.5px] text-muted-foreground">No recommended courses or opportunities recorded in the selected period.</p>
          )}
        </div>
      </Card>

      <Card>
        <CardHead
          eyebrow="Outcome summary"
          title="Outputs, participation and outcomes"
          description="Each group is reported separately so delivery evidence is never presented as impact."
        />
        <div className="grid gap-3 px-4 py-3.5 lg:grid-cols-2 xl:grid-cols-4">
          <OutcomeColumn title="Programme outputs" rows={impact.outputs} tone="info" />
          <OutcomeColumn title="Student participation" rows={impact.participation} tone="ember" />
          <OutcomeColumn title="Short-term outcomes" rows={impact.shortTerm} tone="violet" />
          <OutcomeColumn
            title="Longer-term outcomes"
            rows={[{ label: "Progression evidence recorded", value: 0 }]}
            tone="neutral"
            note={impact.longerTerm.note}
          />
        </div>
      </Card>

      <Note tone="caution" title="Interpretation standard">
        Assessment completion and counselling attendance are programme outputs. A student's subsequent educational or
        employment progression requires separate outcome evidence, which is not currently recorded in the programme
        dataset. No impact statistic on this page is estimated or projected.
      </Note>
    </div>
  );
}

export default ClientImpactPage;
