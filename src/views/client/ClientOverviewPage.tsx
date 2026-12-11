"use client";

import { Link } from "@/lib/router";
import { FileDown, ShieldCheck } from "lucide-react";
import { useClient } from "@/components/client/ClientProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { Button } from "@/components/ui/button";
import { KpiGrid } from "@/components/client/overview/KpiGrid";
import { BaseSummary } from "@/components/client/overview/BaseSummary";
import { ProgressOverview } from "@/components/client/overview/ProgressOverview";
import { ParticipationSummary } from "@/components/client/overview/ParticipationSummary";
import { ActivityFeed } from "@/components/client/overview/ActivityFeed";
import { MonthlySummary } from "@/components/client/overview/MonthlySummary";
import { Note } from "@/components/client/ui";
import { filtersSummary, prettyDateTime } from "@/lib/client-model";

function ClientOverviewPage() {
  const { model } = useClient();
  const scopeLabel = (model.scope.districts || []).join(", ") || "East Khasi Hills District";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Client workspace · Programme overview"
        title={`${scopeLabel} · EKH-IYEP`}
        description={`Reporting period ${model.meta.period.label} · Filters: ${filtersSummary(model.meta.filters, model.meta.period)} · Updated ${prettyDateTime(model.meta.generatedAt)}`}
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-[10.5px] text-muted-foreground">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Read-only
            </span>
            <Button asChild>
              <Link to="/client/reports">
                <FileDown className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Reports &amp; downloads
              </Link>
            </Button>
          </>
        }
      />

      <KpiGrid />
      <PageRoleSummary>
        Read-only programme overview — scan KPIs, then drill into registration, coverage, assessments and counselling. Export reports from the downloads page.
      </PageRoleSummary>

      {model.registration.pending > 0 && (
        <Note tone="caution" title="Incomplete data">
          {model.registration.pending} registration{model.registration.pending === 1 ? "" : "s"} are awaiting verification or
          correction. The Programme Base reflects verified eligible students only.
        </Note>
      )}

      <div className="grid gap-4 xl:grid-cols-[1.1fr_1fr]">
        <BaseSummary />
        <ProgressOverview />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <ParticipationSummary />
        <ActivityFeed />
      </div>

      <MonthlySummary />
    </div>
  );
}

export default ClientOverviewPage;
