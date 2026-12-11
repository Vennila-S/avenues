"use client";

import { useClient } from "@/components/client/ClientProvider";
import { BreakdownCard } from "@/components/client/BreakdownCard";
import { ExportButtons } from "@/components/client/ExportButtons";
import { TrendChart } from "@/components/client/charts";
import { AbilityPanel, AptitudePanel, InterestPanel, PersonalityPanel } from "@/components/client/ProfilePanels";
import { Card, CardHead, Chip, Empty, Note, Table, Td } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { KpiFigure } from "@/components/common/KpiFigure";
import { num } from "@/lib/client-model";

function ClientAssessmentsPage() {
  const { model } = useClient();
  const { assessment } = model;
  const institutionRows = assessment.institutionRows.filter((row) => row.eligible > 0 || row.assigned > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assessment progress"
        title="Assessment completion and findings"
        actions={<ExportButtons annexureKey="assessment_completion" reportName="Assessment Completion Report" />}
      />

      <div className="avenues-grid-figures">
        <KpiFigure tone="info" label="Assigned" value={num(assessment.assigned)} hint="Assessments assigned in the period." />
        <KpiFigure tone="positive" label="Completed" value={num(assessment.completed)}>
          <Chip tone="positive">{assessment.completionRate}% of assigned</Chip>
        </KpiFigure>
        <KpiFigure tone="caution" label="Pending" value={num(assessment.pending)} hint="Assigned and not yet completed." />
        <KpiFigure tone="violet" label="Reports available" value={num(assessment.reportsAvailable)} hint="Completed with a report on record." />
        <KpiFigure tone={assessment.exceptions > 0 ? "critical" : "neutral"} label="Exceptions" value={num(assessment.exceptions)} hint="Recorded completion exceptions." />
        <KpiFigure
          tone="ember"
          label="Coverage of Programme Base"
          value={`${assessment.coverage}%`}
          hint={`${num(assessment.completed)} completed of ${num(model.registration.verified)} verified students`}
        />
      </div>
      <PageRoleSummary>
        Assessment progress — monitor assigned, completed and pending counts, review institution completion, and export assessment annexures. Read-only aggregates only.
      </PageRoleSummary>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHead
            eyebrow="Completion summary"
            title="Assessments by institution"
            description="Eligible students, assigned, completed and pending — the denominator behind each completion rate."
            action={<ExportButtons annexureKey="assessment_pending" reportName="Pending Assessment Report" showLabel={false} />}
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
