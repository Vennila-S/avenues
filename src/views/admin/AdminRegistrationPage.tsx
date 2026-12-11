"use client";

import { useAdmin } from "@/components/admin/AdminProvider";
import { AdminFilterBar } from "@/components/admin/AdminFilterBar";
import { AdminRbacGate } from "@/components/admin/AdminRbacGate";
import { InstitutionProgress } from "@/components/admin/registration/InstitutionProgress";
import { DiscrepancyQueue } from "@/components/admin/registration/DiscrepancyQueue";
import { Card, CardHead, ProgressRow } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { MetricRow } from "@/components/admin/bits";
import { num, pct } from "@/lib/admin-model";
import { cn } from "@/lib/utils";
import { resolveKpiTone } from "@/lib/kpi-tones";

function AdminRegistrationPage() {
  const { summary, dataset } = useAdmin();
  if (!summary) return null;

  const tiles = [
    { label: "Registration Base", value: summary.registrationBase, note: "All submitted registrations", tone: "info" },
    { label: "Programme Base", value: summary.programmeBase, note: "Verified by an authorised M&E user", tone: "positive" },
    { label: "Pending verification", value: summary.pending, note: "Submitted or under M&E review", tone: "caution" },
    { label: "Returned for correction", value: summary.returned, note: "Awaiting an Admin correction", tone: "ember" },
    { label: "Verified records", value: summary.programmeBase, note: "Included in the Programme Base", tone: "positive" },
    { label: "Registration exceptions", value: summary.exceptions, note: "Held by M&E as exceptions", tone: "violet" },
  ];

  return (
    <AdminRbacGate
      resourceKey="me_verification"
      title="Verification progress"
      description="Monitor Registration Base vs Programme Base, spot pending or returned records, and clear data discrepancies for M&E."
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Admin workspace"
          title="Verification progress"
          description="Monitor Registration Base vs Programme Base, spot pending or returned records, and clear data discrepancies for M&E."
        />

        <AdminFilterBar />

        <div className="avenues-grid-kpi">
          {tiles.map((tile) => {
            const surface = resolveKpiTone(tile.tone);
            return (
              <div
                key={tile.label}
                className={cn(
                  "relative flex h-full min-w-0 flex-col overflow-hidden rounded-[1.05rem] border p-3.5 pl-4 transition-shadow duration-200",
                  "hover:shadow-[0_2px_8px_rgba(15,18,28,0.06),0_14px_32px_rgba(15,18,28,0.05)]",
                  surface.card,
                )}
              >
                <span className={cn("absolute inset-y-0 left-0 w-1.5", surface.bar)} aria-hidden="true" />
                <p className={cn("min-w-0 break-words text-[9.5px] font-semibold uppercase leading-snug tracking-[0.14em]", surface.label)}>
                  {tile.label}
                </p>
                <p className="mt-2.5 font-heading text-[22px] font-semibold leading-none tracking-tight text-foreground tabular-nums sm:text-[24px]">
                  {num(tile.value)}
                </p>
                <p className="mt-1.5 text-[10.5px] font-medium leading-snug text-foreground/65">{tile.note}</p>
              </div>
            );
          })}
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <CardHead eyebrow="Registration Base vs Programme Base" title="Two distinct programme indicators" />
            <div className="px-4 py-2">
              <ProgressRow
                label="Verified Programme Base"
                value={summary.programmeBase}
                denominator={summary.registrationBase}
                percent={pct(summary.programmeBase, summary.registrationBase)}
                note="Verified students as a share of all submitted registrations"
                tone="positive"
              />
              <div className="mt-1">
                <MetricRow label="Registration Base" value={num(summary.registrationBase)} note="Successfully submitted registrations" />
                <MetricRow label="Verified Programme Base" value={num(summary.programmeBase)} note="Verified by M&E" />
                <MetricRow label="Pending verification" value={num(summary.pending)} note="Submitted or under M&E review" />
                <MetricRow label="Returned for correction" value={num(summary.returned)} note="Correction required before verification" />
                <MetricRow label="Registration exceptions" value={num(summary.exceptions)} note="Not eligible for verification as submitted" />
              </div>
            </div>
            <p className="border-t border-border/70 px-4 py-2 text-[10px] leading-snug text-muted-foreground">
              Neither base can be edited from this workspace. Scope: {dataset.scope.label}.
            </p>
          </Card>

          <Card>
            <CardHead eyebrow="Verification status monitoring" title="Where records stand with M&E" />
            <div className="px-4 py-2">
              <MetricRow label="Pending verification" value={num(summary.pending - summary.underReview)} note="Submitted, not yet opened by M&E" />
              <MetricRow label="Under M&E review" value={num(summary.underReview)} />
              <MetricRow label="Returned for correction" value={num(summary.returned)} />
              <MetricRow label="Verified" value={num(summary.programmeBase)} />
              <MetricRow
                label="Records requiring re-review"
                value={num(summary.reverification)}
                note="Corrections touching verified eligibility information"
              />
            </div>
            <p className="border-t border-border/70 px-4 py-2 text-[10px] leading-snug text-muted-foreground">
              No M&E approval controls are available in this workspace.
            </p>
          </Card>
        </div>

        <InstitutionProgress />
        <DiscrepancyQueue />
      </div>
    </AdminRbacGate>
  );
}

export default AdminRegistrationPage;
