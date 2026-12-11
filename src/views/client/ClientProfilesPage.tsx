"use client";

import { useClient } from "@/components/client/ClientProvider";
import { ExportButtons } from "@/components/client/ExportButtons";
import { CombinedPanel, GroupingPanel } from "@/components/client/ProfilePanels";
import { Card, CardHead, Note } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { KpiFigure } from "@/components/common/KpiFigure";
import { num } from "@/lib/client-model";

function ClientProfilesPage() {
  const { model } = useClient();
  const { profiles } = model;

  const figures = [
    { label: "Students categorised", value: num(profiles.assessed), tone: "positive" },
    { label: "Profile categories in use", value: num(profiles.grouping.categories), tone: "violet" },
    { label: "Mixed / multiple interests", value: `${profiles.combined.mixedPercent}%`, tone: "info" },
    { label: "Groups formed", value: num(profiles.grouping.groupsFormed), tone: "ember" },
    { label: "Eligible students unassigned", value: num(profiles.grouping.unassigned), tone: profiles.grouping.unassigned > 0 ? "caution" : "neutral" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Profile & career insights"
        title="Psychometric and aptitude profile insights"
        actions={<ExportButtons annexureKey="interest_distribution" reportName="Psychometric Profile Categorisation Report" />}
      />

      <div className="avenues-grid-kpi-dense">
        {figures.map((figure) => (
          <KpiFigure key={figure.label} tone={figure.tone} label={figure.label} value={figure.value} />
        ))}
      </div>
      <PageRoleSummary>
        Profile insights — review aggregate psychometric patterns for planning groups and sessions; nothing here identifies an individual student.
      </PageRoleSummary>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.2fr]">
        <CombinedPanel />
        <Card>
          <CardHead
            eyebrow="Interpretation"
            title="How profile insights may be used"
            description="Guidance for reading aggregate profile patterns responsibly."
          />
          <div className="space-y-2.5 px-4 py-3.5 text-[11.5px] leading-relaxed text-muted-foreground">
            <p>
              Profile categories describe interests and aptitudes across a cohort. They help the programme plan
              exploration sessions and profile-based groups; they do not determine a suitable career for any individual
              student.
            </p>
            <p>
              A student may hold several strong interest areas. Mixed profiles are grouped for broader exploration rather
              than being pushed toward one pathway.
            </p>
            <p>
              Psychometric results are indicative guidance only and are interpreted alongside student reflections,
              academic context and counselling conversations. Interests and career preferences can change over time.
            </p>
            <Note tone="violet" title="Confidentiality">
              Individual assessment results belong to the student and their counsellor. Client-facing views show
              aggregates only, with small groups suppressed.
            </Note>
          </div>
        </Card>
      </div>

      <GroupingPanel />
    </div>
  );
}

export default ClientProfilesPage;
