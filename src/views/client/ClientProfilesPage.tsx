"use client";

import { useClient } from "@/components/client/ClientProvider";
import { ExportButtons } from "@/components/client/ExportButtons";
import {
  AbilityPanel,
  AptitudePanel,
  CombinedPanel,
  GroupingPanel,
  InterestPanel,
  PersonalityPanel,
} from "@/components/client/ProfilePanels";
import { Card, CardHead, Note, PageTitle } from "@/components/client/ui";
import { num } from "@/lib/client-model";

function ClientProfilesPage() {
  const { model } = useClient();
  const { profiles } = model;

  const figures = [
    { label: "Students categorised", value: num(profiles.assessed) },
    { label: "Profile categories in use", value: num(profiles.grouping.categories) },
    { label: "Mixed / multiple interests", value: `${profiles.combined.mixedPercent}%` },
    { label: "Groups formed", value: num(profiles.grouping.groupsFormed) },
    { label: "Eligible students unassigned", value: num(profiles.grouping.unassigned) },
  ];

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Profile & career insights"
        title="Psychometric and aptitude profile insights"
        description="Aggregate profile categorisation across the verified Programme Base. Individual results, raw responses and confidential classifications remain restricted."
        actions={<ExportButtons annexureKey="interest_distribution" reportName="Psychometric Profile Categorisation Report" />}
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {figures.map((figure) => (
          <div key={figure.label} className="rounded-xl border border-border bg-card px-3.5 py-3">
            <p className="text-[9px] font-semibold uppercase leading-tight tracking-[0.13em] text-muted-foreground">{figure.label}</p>
            <p className="mt-1.5 font-heading text-[21px] font-semibold leading-none tabular-nums">{figure.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <InterestPanel />
        <AptitudePanel />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <PersonalityPanel />
        <AbilityPanel />
      </div>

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
