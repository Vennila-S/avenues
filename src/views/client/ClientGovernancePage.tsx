"use client";

import { useClient } from "@/components/client/ClientProvider";
import { FreshnessStrip } from "@/components/client/FreshnessStrip";
import { RestrictedBlock } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { TimelineCard } from "@/components/client/governance/TimelineCard";
import { DeliverableTracker } from "@/components/client/governance/DeliverableTracker";
import { MilestoneCard } from "@/components/client/governance/MilestoneCard";
import { QualityAudit } from "@/components/client/governance/QualityAnalysis";
import { PlatformHealth } from "@/components/client/governance/PlatformHealth";
import { FinanceCard } from "@/components/client/governance/FinanceCard";

function ClientGovernancePage() {
  const { model } = useClient();

  if (!model.permissions?.views?.governance) {
    return (
      <RestrictedBlock
        title="Quality and governance is not assigned to this account"
        message="Deliverable, milestone and platform information is available only where the programme has assigned that permission to this client representative."
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Deliverables, quality & governance"
        title="Deliverables, quality assurance and service monitoring"
        description="Monitor contract deliverables, milestones and quality checks — read-only service monitoring for the programme owner."
      />
      <FreshnessStrip note="Deliverable and milestone dates come from the approved contract schedule; nothing is inferred where a record is missing." />
      <TimelineCard />
      <DeliverableTracker />
      <MilestoneCard />
      <QualityAudit />
      <PlatformHealth />
      <FinanceCard />
    </div>
  );
}

export default ClientGovernancePage;
