"use client";

import { useClient } from "@/components/client/ClientProvider";
import { BreakdownCard } from "@/components/client/BreakdownCard";
import { DrilldownTable } from "@/components/client/DrilldownTable";
import { ExportButtons } from "@/components/client/ExportButtons";
import { InstitutionTable } from "@/components/client/InstitutionTable";
import { TrendChart } from "@/components/client/charts";
import { Card, CardHead, Chip, Empty, ProgressRow } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { KpiFigure } from "@/components/common/KpiFigure";
import { num } from "@/lib/client-model";

function ClientCoveragePage() {
  const { model } = useClient();
  const { coverage } = model;

  const figures = [
    { label: "Districts", value: coverage.districts, tone: "info" },
    { label: "Blocks", value: coverage.blocks, tone: "violet" },
    { label: "Institutions", value: coverage.institutions, tone: "ember" },
    { label: "Institution categories", value: coverage.categories, tone: "neutral" },
    { label: "Classes", value: coverage.classes, tone: "positive" },
    { label: "Cohorts", value: coverage.cohorts, tone: "caution" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Coverage & participation"
        title="Student coverage and participation"
        actions={
          <ExportButtons annexureKey="institution_participation" reportName="Student Coverage & Participation" />
        }
      />

      <div className="avenues-grid-figures">
        {figures.map((figure) => (
          <KpiFigure key={figure.label} tone={figure.tone} label={figure.label} value={num(figure.value)} size="lg" />
        ))}
      </div>
      <PageRoleSummary>
        Coverage and participation — see reach from registration through counselling by district, institution and cohort, then export participation annexures.
      </PageRoleSummary>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHead
            eyebrow="Participation"
            title="From registration to participation"
            description="Each stage has its own denominator; participation is not assumed from registration."
          />
          <div className="divide-y divide-border/60 px-4 py-1">
            <ProgressRow label="Registered students" value={coverage.registered} denominator={coverage.registered} percent={100} note="Registration Base in the selected scope." tone="info" />
            <ProgressRow label="Verified Programme Base" value={coverage.verified} denominator={coverage.registered} percent={model.registration.verificationRate} note="Verified against the Registration Base." tone="positive" />
            <ProgressRow label="Students reached through counselling" value={coverage.reached} denominator={coverage.verified} percent={coverage.participationRate} note="Distinct verified students who attended a group session or completed an individual session." tone="ember" />
            <ProgressRow label="Students reached through guidance" value={model.impact.participation[1].value} denominator={coverage.verified} percent={Math.round((model.impact.participation[1].value / (coverage.verified || 1)) * 1000) / 10} note="Distinct students with a stream exploration or pathway plan on record." tone="violet" />
          </div>
        </Card>

        <BreakdownCard
          eyebrow="Demographics"
          title="Student distribution"
          description="Aggregate distribution of the verified Programme Base."
          tone="info"
          dimensions={[
            { key: "district", label: "District", data: coverage.byDistrict },
            { key: "block", label: "Block", data: coverage.byBlock },
            { key: "category", label: "Category", data: coverage.byCategory },
            { key: "class", label: "Class", data: coverage.byClass },
            { key: "cohort", label: "Cohort", data: coverage.byCohort },
            { key: "gender", label: "Gender", data: coverage.byGender },
            { key: "age", label: "Age group", data: coverage.byAge },
          ]}
          footnote="Buckets below five students are suppressed to protect individual identities."
        />
      </div>

      <InstitutionTable />

      <Card>
        <CardHead
          eyebrow="Participation trends"
          title="Participation over the reporting months"
          description="Registrations, completed group sessions and student attendances by month."
          action={<Chip tone="info">Last {model.monthly.length} months</Chip>}
        />
        <div className="px-2 pb-2 pt-3">
          {model.monthly.length ? (
            <TrendChart
              data={model.monthly}
              height={220}
              series={[
                { key: "registrations", label: "Registrations" },
                { key: "groups", label: "Group sessions" },
                { key: "attendance", label: "Student attendances" },
              ]}
            />
          ) : (
            <div className="px-3 py-8">
              <Empty title="No participation history" description="No monthly participation records are available for the selected filters." />
            </div>
          )}
        </div>
      </Card>

      <DrilldownTable title="Coverage drill-down by district, block and institution" />
    </div>
  );
}

export default ClientCoveragePage;
