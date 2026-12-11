import { useClient } from "@/components/client/ClientProvider";
import { BarList, DonutChart, Legend } from "@/components/client/charts";
import { ExportButtons } from "@/components/client/ExportButtons";
import { Card, CardHead, Chip, Empty, Note, Table, Td } from "@/components/client/ui";
import { num } from "@/lib/client-model";

function Footnote({ children }) {
  return <p className="border-t border-border/70 px-4 py-2 text-[10px] leading-snug text-muted-foreground">{children}</p>;
}

export function InterestPanel() {
  const { model } = useClient();
  return (
    <Card className="flex h-full flex-col">
      <CardHead
        eyebrow="Career interest"
        title="RIASEC interest distribution"
        description="Aggregate interest categories across verified students."
        action={<ExportButtons annexureKey="interest_distribution" reportName="Profile Categorisation Report" showLabel={false} />}
      />
      <div className="grid flex-1 items-center gap-3 px-4 py-3.5 sm:grid-cols-[180px_1fr]">
        <DonutChart data={model.profiles.interest} centerValue={model.profiles.assessed} centerLabel="Categorised" />
        <Legend data={model.profiles.interest} />
      </div>
      <Footnote>
        Interest categories are indicative guidance only. Students within one category do not share a single suitable
        career, and interests can change over time.
      </Footnote>
    </Card>
  );
}

export function AptitudePanel() {
  const { model } = useClient();
  return (
    <Card className="flex h-full flex-col">
      <CardHead
        eyebrow="Aptitude"
        title="Aptitude strength distribution"
        description="Strongest recorded ability across completed assessments."
        action={<ExportButtons annexureKey="aptitude_distribution" reportName="Profile Categorisation Report" showLabel={false} />}
      />
      <div className="flex-1 px-4 py-3.5">
        {model.profiles.aptitude.length ? (
          <BarList data={model.profiles.aptitude} tone="violet" />
        ) : (
          <Empty title="No completed assessment records" description="No aptitude profiles are available for the selected filters." />
        )}
      </div>
      <Footnote>Aptitude scores are indicative and are interpreted alongside student reflections and academic context.</Footnote>
    </Card>
  );
}

export function AbilityPanel() {
  const { model } = useClient();
  const data = model.profiles.abilities.map((row) => ({
    key: row.key,
    label: row.label,
    value: row.value,
    display: row.value,
  }));
  return (
    <Card className="flex h-full flex-col">
      <CardHead
        eyebrow="Aptitude framework"
        title="Mean ability scores"
        description="Average score per ability across completed assessments (0–100)."
        action={<ExportButtons annexureKey="ability_averages" reportName="Profile Categorisation Report" showLabel={false} />}
      />
      <div className="flex-1 px-4 py-3.5">
        {data.some((row) => row.value > 0) ? (
          <BarList data={data} tone="info" showPercent={false} />
        ) : (
          <Empty title="No scored assessments" description="Ability scores are not recorded for the selected filters." />
        )}
      </div>
      <Footnote>Mean scores describe the cohort, not an individual student's result.</Footnote>
    </Card>
  );
}

export function PersonalityPanel() {
  const { model } = useClient();
  return (
    <Card className="flex h-full flex-col">
      <CardHead
        eyebrow="Personality"
        title="Personality preference distribution"
        description="Aggregate preference classification from completed assessments."
        action={<ExportButtons annexureKey="personality_distribution" reportName="Profile Categorisation Report" showLabel={false} />}
      />
      <div className="grid flex-1 items-center gap-3 px-4 py-3.5 sm:grid-cols-[180px_1fr]">
        <DonutChart
          data={model.profiles.personality}
          centerValue={model.assessment.completed}
          centerLabel="Assessments"
        />
        <Legend data={model.profiles.personality} />
      </div>
      <Footnote>Individual personality results remain confidential to the student and their counsellor.</Footnote>
    </Card>
  );
}

export function CombinedPanel() {
  const { model } = useClient();
  const { combined } = model.profiles;
  return (
    <Card className="flex h-full flex-col">
      <CardHead
        eyebrow="Combined profiles"
        title="Combined profile patterns"
        description="How interest categories combine with aptitude and personality classifications."
      />
      <div className="grid grid-cols-2 gap-2 px-4 py-3.5">
        <div className="rounded-lg border border-border px-3 py-2.5">
          <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Students categorised</p>
          <p className="mt-1 font-heading text-[20px] font-semibold tabular-nums">{num(combined.total)}</p>
        </div>
        <div className="rounded-lg border border-border px-3 py-2.5">
          <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Mixed / multiple interests</p>
          <p className="mt-1 font-heading text-[20px] font-semibold tabular-nums">
            {num(combined.mixed)}
            <span className="ml-1 text-[11px] font-medium text-muted-foreground">{combined.mixedPercent}%</span>
          </p>
        </div>
      </div>
      <div className="px-4 pb-3">
        <Note tone="violet" title="Reading combined profiles">
          Mixed profiles are common and expected. They signal students who may benefit from broader exploration rather
          than an early single-pathway decision, and they are grouped accordingly.
        </Note>
      </div>
    </Card>
  );
}

export function GroupingPanel() {
  const { model } = useClient();
  const { grouping } = model.profiles;
  return (
    <Card>
      <CardHead
        eyebrow="Profile-based grouping"
        title="Grouping progress"
        description="Monitoring how profile-based groups are formed, without exposing individual results."
        action={<ExportButtons annexureKey="profile_categorisation" reportName="Profile-Based Categorisation Report" showLabel={false} />}
      />
      <div className="grid grid-cols-2 gap-2 px-4 py-3.5 sm:grid-cols-5">
        {[
          { label: "Profile categories", value: grouping.categories },
          { label: "Students categorised", value: grouping.categorised },
          { label: "Groups formed", value: grouping.groupsFormed },
          { label: "Students assigned", value: grouping.assigned },
          { label: "Eligible unassigned", value: grouping.unassigned },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border border-border px-3 py-2.5">
            <p className="text-[9px] font-semibold uppercase leading-tight tracking-[0.12em] text-muted-foreground">{item.label}</p>
            <p className="mt-1 font-heading text-[19px] font-semibold tabular-nums">{num(item.value)}</p>
          </div>
        ))}
      </div>
      <Table head={["Institution", "Groups", "Assigned", "Unassigned"]} minWidth={480}>
        {grouping.byInstitution.slice(0, 10).map((row) => (
          <tr key={row.institution}>
            <Td>{row.institution}</Td>
            <Td align="right">{num(row.groups)}</Td>
            <Td align="right">{num(row.assigned)}</Td>
            <Td align="right">
              <Chip tone={row.unassigned > 0 ? "caution" : "positive"}>{num(row.unassigned)}</Chip>
            </Td>
          </tr>
        ))}
      </Table>
    </Card>
  );
}