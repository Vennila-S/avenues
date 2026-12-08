"use client";

import { useEffect } from "react";
import { useSearch } from "@/lib/router";
import { useMe } from "@/components/me/MeProvider";
import { MeFilterBar } from "@/components/me/MeFilterBar";
import { MetricRow } from "@/components/admin/bits";
import { institutionProgress, num } from "@/lib/admin-model";
import { Card, CardHead, PageTitle } from "@/components/client/ui";

function MeRegistrationsPage() {
  const { students, summary, dataset, update } = useMe();
  const search = useSearch();
  const byInstitution = institutionProgress(students);

  useEffect(() => {
    if (search.verification) update({ verification: search.verification });
  }, [search.verification, update]);

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Tracking"
        title="Registration & verification tracking"
        description="Track pending, verified and returned registrations. Registration Base counts every submitted record; Programme Base counts only M&E-verified students."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHead eyebrow="Programme counts" title="Registration Base and Programme Base" />
          <div className="px-4 py-2">
            <MetricRow label="Registration Base" value={num(summary.registrationBase)} note="All successfully submitted registrations" />
            <MetricRow label="Programme Base" value={num(summary.programmeBase)} note="Verified by an authorised M&E user" />
            <MetricRow
              label="Verification rate"
              value={`${summary.registrationBase ? Math.round((summary.programmeBase / summary.registrationBase) * 1000) / 10 : 0}%`}
              note="Share of Registration Base verified"
            />
          </div>
        </Card>
        <Card>
          <CardHead eyebrow="Status breakdown" title="Pending, verified and returned" />
          <div className="px-4 py-2">
            <MetricRow label="Pending / under review" value={num(summary.pending)} />
            <MetricRow label="Verified" value={num(summary.programmeBase)} />
            <MetricRow label="Returned for correction" value={num(summary.returned)} />
            <MetricRow label="Exceptions" value={num(summary.exceptions)} />
            <MetricRow label="Re-verification required" value={num(summary.reverification)} />
          </div>
        </Card>
      </div>

      <MeFilterBar />

      <Card>
        <CardHead
          eyebrow="By institution"
          title="Registration and verification by institution"
          description={`Scope: ${dataset.scope.label}`}
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[11.5px]">
            <thead className="border-b border-border bg-secondary/40 text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-semibold">Institution</th>
                <th className="px-3 py-2 font-semibold">Block</th>
                <th className="px-3 py-2 font-semibold text-right">Registered</th>
                <th className="px-3 py-2 font-semibold text-right">Verified</th>
                <th className="px-3 py-2 font-semibold text-right">Pending</th>
                <th className="px-3 py-2 font-semibold text-right">Returned</th>
                <th className="px-3 py-2 font-semibold text-right">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {byInstitution.map((row) => (
                <tr key={row.institution}>
                  <td className="px-3 py-2.5 font-medium">{row.institution}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{row.block}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{num(row.registered)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{num(row.verified)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{num(row.pending)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{num(row.returned)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{row.progress}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export default MeRegistrationsPage;
