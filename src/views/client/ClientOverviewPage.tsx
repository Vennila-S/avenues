"use client";

import { Link } from "@/lib/router";
import { FileDown, ShieldCheck } from "lucide-react";
import { useClient } from "@/components/client/ClientProvider";
import { KpiGrid } from "@/components/client/overview/KpiGrid";
import { BaseSummary } from "@/components/client/overview/BaseSummary";
import { ProgressOverview } from "@/components/client/overview/ProgressOverview";
import { ParticipationSummary } from "@/components/client/overview/ParticipationSummary";
import { ActivityFeed } from "@/components/client/overview/ActivityFeed";
import { MonthlySummary } from "@/components/client/overview/MonthlySummary";
import { TimelineCard } from "@/components/client/governance/TimelineCard";
import { Note, PageTitle, btn } from "@/components/client/ui";
import { filtersSummary, prettyDateTime } from "@/lib/client-model";

function ClientOverviewPage() {
  const { model } = useClient();
  const scopeLabel = (model.scope.districts || []).join(", ") || "East Khasi Hills District";

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Programme overview"
        title={`${scopeLabel} · EKH-IYEP`}
        description="Live monitoring of registration, verification, assessment, counselling and pathway delivery across the authorised programme scope."
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-[10.5px] text-muted-foreground">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Read-only
            </span>
            <Link to="/client/reports" className={btn.primary}>
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
              Reports &amp; downloads
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-muted-foreground">
        <span>
          Reporting period: <span className="font-semibold text-foreground">{model.meta.period.label}</span>
        </span>
        <span className="text-border">|</span>
        <span>
          Filters: <span className="font-semibold text-foreground">{filtersSummary(model.meta.filters, model.meta.period)}</span>
        </span>
        <span className="text-border">|</span>
        <span>
          Data last updated: <span className="font-semibold text-foreground">{prettyDateTime(model.meta.generatedAt)}</span>
        </span>
      </div>

      <KpiGrid />

      {model.permissions?.views?.governance && <TimelineCard />}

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
