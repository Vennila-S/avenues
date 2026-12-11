"use client";

import { useClient } from "@/components/client/ClientProvider";
import { BreakdownCard } from "@/components/client/BreakdownCard";
import { DrilldownTable } from "@/components/client/DrilldownTable";
import { ExportButtons } from "@/components/client/ExportButtons";
import { Card, CardHead, Chip, Table, Td } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { num, pct } from "@/lib/client-model";

function Figure({ label, value, hint, tone }) {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3.5">
      <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className="mt-1.5 font-heading text-[24px] font-semibold leading-none tabular-nums">{num(value)}</p>
      {hint && <p className="mt-1.5 text-[10.5px] leading-snug text-muted-foreground">{hint}</p>}
      {tone && <div className="mt-2">{tone}</div>}
    </div>
  );
}

function ClientRegistrationPage() {
  const { model } = useClient();
  const { registration } = model;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Registration & Programme Base"
        title="Registration and verification monitoring"
        actions={<ExportButtons annexureKey="registration_status" reportName="Student Registration Report" />}
      />

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <Figure label="Registration Base" value={registration.base} hint="All successfully submitted registrations in scope." />
        <Figure
          label="Programme Base"
          value={registration.verified}
          hint="Verified eligible students only."
          tone={<Chip tone="positive">{registration.verificationRate}% verified</Chip>}
        />
        <Figure
          label="Pending verification"
          value={registration.pending}
          hint="Submitted or under M&E review — excluded from the Programme Base."
          tone={<Chip tone="caution">{pct(registration.pending, registration.base)}% of base</Chip>}
        />
        <Figure
          label="Returned / exceptions"
          value={registration.returned + registration.exceptions}
          hint="Returned for correction plus recorded registration exceptions."
          tone={<Chip tone="critical">{registration.returned} returned</Chip>}
        />
      </div>
      <PageRoleSummary>
        Registration monitoring — compare Registration Base vs Programme Base, spot pending or returned records, and export status annexures. Read-only for Client.
      </PageRoleSummary>

      <div className="grid gap-4 xl:grid-cols-2">
        <BreakdownCard
          eyebrow="Registration Base"
          title="Registrations by dimension"
          description="Every submitted registration, irrespective of verification status."
          tone="info"
          dimensions={[
            { key: "institution", label: "Institution", data: registration.byInstitution },
            { key: "district", label: "District", data: registration.byDistrict },
            { key: "block", label: "Block", data: registration.byBlock },
            { key: "class", label: "Class", data: registration.byClass },
            { key: "gender", label: "Gender", data: registration.byGender },
            { key: "age", label: "Age group", data: registration.byAge },
            { key: "category", label: "Category", data: registration.byCategory },
          ]}
          footnote="Small groups (fewer than 5) are suppressed in demographic breakdowns."
        />
        <BreakdownCard
          eyebrow="Programme Base"
          title="Verified students by dimension"
          description="Only students verified by an authorised M&E user."
          tone="positive"
          dimensions={[
            { key: "institution", label: "Institution", data: registration.verifiedByInstitution },
            { key: "class", label: "Class", data: registration.verifiedByClass },
            { key: "cohort", label: "Cohort", data: registration.verifiedByCohort },
            { key: "district", label: "District", data: model.coverage.byDistrict },
            { key: "block", label: "Block", data: model.coverage.byBlock },
            { key: "category", label: "Category", data: model.coverage.byCategory },
          ]}
          footnote="The Programme Base never includes pending, returned or exception records."
        />
      </div>

      <Card>
        <CardHead
          eyebrow="Status breakdown"
          title="Registration status definitions"
          description="Each status and what it means for the Programme Base."
          action={<ExportButtons annexureKey="verification_progress" reportName="Verification Progress Report" showLabel={false} />}
        />
        <Table head={["Status", "Records", "Share", "Definition", "In Programme Base"]} minWidth={720}>
          {registration.byStatus.map((status) => (
            <tr key={status.key}>
              <Td>
                <Chip tone={status.tone}>{status.label}</Chip>
              </Td>
              <Td align="right">{num(status.value)}</Td>
              <Td align="right">{status.percent}%</Td>
              <Td className="text-muted-foreground">{status.definition}</Td>
              <Td>{status.key === "verified" ? <Chip tone="positive">Yes</Chip> : <span className="text-muted-foreground">No</span>}</Td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card>
        <CardHead
          eyebrow="Comparison"
          title="Registration Base vs Programme Base"
          description="A single visual comparison of submitted, verified and outstanding records."
        />
        <div className="px-4 py-4">
          <div className="flex h-9 w-full overflow-hidden rounded-lg border border-border">
            <div
              className="flex items-center justify-center bg-emerald-500 text-[10px] font-semibold text-white"
              style={{ width: `${registration.verificationRate}%` }}
              title={`Verified: ${registration.verified}`}
            >
              {registration.verificationRate > 12 ? `${registration.verificationRate}% verified` : ""}
            </div>
            <div
              className="flex items-center justify-center bg-amber-400 text-[10px] font-semibold text-amber-950"
              style={{ width: `${pct(registration.pending, registration.base)}%` }}
              title={`Pending: ${registration.pending}`}
            >
              {pct(registration.pending, registration.base) > 10 ? "Pending" : ""}
            </div>
            <div
              className="flex items-center justify-center bg-rose-400 text-[10px] font-semibold text-rose-950"
              style={{ width: `${pct(registration.returned + registration.exceptions, registration.base)}%` }}
              title={`Returned or exception: ${registration.returned + registration.exceptions}`}
            >
              {pct(registration.returned + registration.exceptions, registration.base) > 10 ? "Returned" : ""}
            </div>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <div className="rounded-lg border border-border px-3 py-2">
              <p className="text-[9px] uppercase tracking-[0.12em] text-muted-foreground">Verified</p>
              <p className="mt-0.5 text-[13px] font-semibold tabular-nums">{num(registration.verified)}</p>
            </div>
            <div className="rounded-lg border border-border px-3 py-2">
              <p className="text-[9px] uppercase tracking-[0.12em] text-muted-foreground">Pending</p>
              <p className="mt-0.5 text-[13px] font-semibold tabular-nums">{num(registration.pending)}</p>
            </div>
            <div className="rounded-lg border border-border px-3 py-2">
              <p className="text-[9px] uppercase tracking-[0.12em] text-muted-foreground">Returned or exception</p>
              <p className="mt-0.5 text-[13px] font-semibold tabular-nums">{num(registration.returned + registration.exceptions)}</p>
            </div>
          </div>
          <p className="mt-3 text-[10.5px] leading-relaxed text-muted-foreground">
            Verification is an M&amp;E function. This view monitors progress only — the client role cannot approve,
            reject or correct registrations.
          </p>
        </div>
      </Card>

      <DrilldownTable title="Registration drill-down by district, block and institution" />
    </div>
  );
}

export default ClientRegistrationPage;
