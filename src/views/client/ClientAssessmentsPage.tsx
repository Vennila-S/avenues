"use client";

import { useClient } from "@/components/client/ClientProvider";
import { BreakdownCard } from "@/components/client/BreakdownCard";
import { ExportButtons } from "@/components/client/ExportButtons";
import { TrendChart } from "@/components/client/charts";
import { AbilityPanel, AptitudePanel, InterestPanel, PersonalityPanel } from "@/components/client/ProfilePanels";
import { Card, CardHead, Chip, Empty, Note, PageTitle, Table, Td } from "@/components/client/ui";
import { num } from "@/lib/client-model";

function Metric({ label, value, hint, tone }) {
  return (
    <div className="rounded-xl border border-border bg-card px-3.5 py-3">
      <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{label}</p>
      <p className="mt-1.5 font-heading text-[21px] font-semibold leading-none tabular-nums">{num(value)}</p>
      {tone && <div className="mt-1.5">{tone}</div>}
      {hint && <p className="mt-1 text-[10px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ClientAssessmentsPage() {
  const { model } = useClient();
  const { assessment } = model;
  const institutionRows = assessment.institutionRows.filter((row) => row.eligible > 0 || row.assigned > 0);

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Assessment progress"
        title="Assessment completion and findings"
        description="Completion is measured against assessments actually assigned to eligible students. Findings are aggregate only — raw responses and individual results are never exposed."
        actions={<ExportButtons annexureKey="assessment_completion" reportName="Assessment Completion Report" />}
      />

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Metric label="Assigned" value={assessment.assigned} hint="Assessments assigned in the period." />
        <Metric
          label="Completed"
          value={assessment.completed}
          tone={<Chip tone="positive">{assessment.completionRate}% of assigned</Chip>}
        />
        <Metric label="Pending" value={assessment.pending} hint="Assigned and not yet completed." />
        <Metric label="Reports available" value={assessment.reportsAvailable} hint="Completed with a report on record." />
        <Metric label="Exceptions" value={assessment.exceptions} hint="Recorded completion exceptions." />
        <Metric
          label="Coverage of Programme Base"
          value={`${assessment.coverage}%`}
          hint={`${num(assessment.completed)} completed of ${num(model.registration.verified)} verified students`}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHead
            eyebrow="Completion summary"
            title="Assessments by institution"
            description="Eligible students, assigned, completed and pending — the denominator behind each completion rate."
            action={<ExportButtons annexureKey="assessment_pending" reportName="Pending Assessment Report" />}
          />
          <Table head={["Institution", "Eligible", "Assigned", "Completed", "Pending", "Rate"]} minWidth={560}>
            {institutionRows.map((row) => (
              <tr key={row.institution}>
                <Td>{row.institution}</Td>
                <Td align="right">{num(row.eligible)}</Td>
                <Td align="right">{num(row.assigned)}</Td>
                <Td align="right">{num(row.completed)}</Td>
                <Td align="right">{row.pending > 0 ? <Chip tone="caution">{num(row.pending)}</Chip> : num(0)}</Td>
                <Td align="right">{row.rate}%</Td>
              </tr>
            ))}
            {institutionRows.length === 0 && (
              <tr>
                <Td className="py-6 text-center text-muted-foreground">No assessment records for the selected filters.</Td>
              </tr>
            )}
          </Table>
        </Card>

        <Card>
          <CardHead
            eyebrow="Completion pattern"
            title="Assessment completion by month"
            description="Completed assessments recorded each reporting month."
          />
          <div className="px-2 pb-2 pt-3">
            {model.monthly.length ? (
              <TrendChart
                data={model.monthly}
                height={230}
                series={[
                  { key: "assessments", label: "Completed assessments" },
                  { key: "verifications", label: "Verifications" },
                ]}
              />
            ) : (
              <div className="px-3 py-8">
                <Empty title="No completion records" description="No completed assessment records are available for the selected period." />
              </div>
            )}
          </div>
        </Card>
      </div>

      <BreakdownCard
        eyebrow="Distribution"
        title="Assessment distribution"
        description="Where assessments are being assigned and completed across the programme."
        tone="violet"
        dimensions={[
          { key: "institution", label: "Institution", data: assessment.byInstitution },
          { key: "district", label: "District", data: assessment.byDistrict },
          { key: "class", label: "Class", data: assessment.byClass },
          { key: "cohort", label: "Cohort", data: assessment.byCohort },
          { key: "gender", label: "Gender", data: assessment.byGender },
          { key: "type", label: "Type", data: assessment.byType },
          { key: "band", label: "Band", data: assessment.byBand },
        ]}
        footnote="Counts are assessment records, not students. Demographic buckets below five are suppressed."
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <InterestPanel />
        <AptitudePanel />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <PersonalityPanel />
        <AbilityPanel />
      </div>

      <Note tone="info" title="How to read assessment findings">
        Distributions describe the cohort as a whole. They are indicative guidance, not fixed career determinations, and
        must be interpreted alongside student reflections, academic context and counselling conversations.
      </Note>
    </div>
  );
}

export default ClientAssessmentsPage;
