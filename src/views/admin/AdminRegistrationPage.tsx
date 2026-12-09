"use client";

import { useAdmin } from "@/components/admin/AdminProvider";
import { AdminFilterBar } from "@/components/admin/AdminFilterBar";
import { AdminRbacGate } from "@/components/admin/AdminRbacGate";
import { InstitutionProgress } from "@/components/admin/registration/InstitutionProgress";
import { DiscrepancyQueue } from "@/components/admin/registration/DiscrepancyQueue";
import { Card, CardHead, PageTitle, ProgressRow } from "@/components/client/ui";
import { MetricRow } from "@/components/admin/bits";
import { num, pct } from "@/lib/admin-model";

function AdminRegistrationPage() {
  const { summary, dataset } = useAdmin();
  if (!summary) return null;

  const tiles = [
    { label: "Registration Base", value: summary.registrationBase, note: "All submitted registrations" },
    { label: "Programme Base", value: summary.programmeBase, note: "Verified by an authorised M&E user" },
    { label: "Pending verification", value: summary.pending, note: "Submitted or under M&E review" },
    { label: "Returned for correction", value: summary.returned, note: "Awaiting an Admin correction" },
    { label: "Verified records", value: summary.programmeBase, note: "Included in the Programme Base" },
    { label: "Registration exceptions", value: summary.exceptions, note: "Held by M&E as exceptions" },
  ];

  return (
    <AdminRbacGate resourceKey="me_verification" title="Verification progress">
      <div className="space-y-4">
        <PageTitle
          eyebrow="Verification progress"
          title="Verification progress"
          description="Monitor submitted registrations and M&E verification within your assigned scope. The Admin can correct permitted data but cannot verify a student."
        />

        <AdminFilterBar />

        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {tiles.map((tile) => (
            <div key={tile.label} className="rounded-xl border border-border bg-card p-3.5">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">{tile.label}</p>
              <p className="mt-1.5 font-heading text-[24px] font-semibold leading-none tabular-nums">{num(tile.value)}</p>
              <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">{tile.note}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <CardHead
              eyebrow="Registration Base vs Programme Base"
              title="Two distinct programme indicators"
              description="Registration Base counts every submitted registration; Programme Base counts only verified students."
            />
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
            <CardHead
              eyebrow="Verification status monitoring"
              title="Where records stand with M&E"
              description="The Admin monitors progress and corrects assigned discrepancies; approval stays with M&E."
            />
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
