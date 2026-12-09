"use client";

import { useClient } from "@/components/client/ClientProvider";
import { BreakdownCard } from "@/components/client/BreakdownCard";
import { DrilldownTable } from "@/components/client/DrilldownTable";
import { ExportButtons } from "@/components/client/ExportButtons";
import { InstitutionTable } from "@/components/client/InstitutionTable";
import { TrendChart } from "@/components/client/charts";
import { Card, CardHead, Chip, Empty, PageTitle, ProgressRow } from "@/components/client/ui";
import { num } from "@/lib/client-model";

function ClientCoveragePage() {
  const { model } = useClient();
  const { coverage } = model;

  const figures = [
    { label: "Districts", value: coverage.districts },
    { label: "Blocks", value: coverage.blocks },
    { label: "Institutions", value: coverage.institutions },
    { label: "Institution categories", value: coverage.categories },
    { label: "Classes", value: coverage.classes },
    { label: "Cohorts", value: coverage.cohorts },
  ];

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Coverage & participation"
        title="Student coverage and participation"
        description="Registration, verification and actual participation are reported separately so the difference between an enrolled student and a reached student stays visible."
        actions={
          <ExportButtons annexureKey="institution_participation" reportName="Student Coverage & Participation" />
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {figures.map((figure) => (
          <div key={figure.label} className="rounded-xl border border-border bg-card px-3.5 py-3">
            <p className="text-[9px] font-semibold uppercase leading-tight tracking-[0.13em] text-muted-foreground">{figure.label}</p>
            <p className="mt-1.5 font-heading text-[22px] font-semibold leading-none tabular-nums">{num(figure.value)}</p>
          </div>
        ))}
      </div>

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
