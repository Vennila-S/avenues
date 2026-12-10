import { Panel, Chip, Bar } from "@/components/counsellor/ui";
import { buildDemoCareerReport } from "@/lib/careerReport";
import { fmtDate, labelFor, toneFor } from "@/lib/counsellor";
import { macroOutcomesOf } from "@/lib/macroProfiling";

const TYPE_LABEL = {
  aptitude: "Aptitude",
  interest: "Interest",
  personality: "Personality",
  learning: "Learning",
};

export function AssessmentCard({ student, assessments }) {
  const report = student.career_report || buildDemoCareerReport(0);
  const topClusters = [...(report.clusterScores || [])]
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  const { macro, softSkills, vocationalTracks, digitalLiteracy } = macroOutcomesOf(student);

  return (
    <Panel
      eyebrow="Assessment"
      title="Summary"
      action={
        <Chip tone={toneFor(student.assessment_status)} dot className="text-[10px]">
          {labelFor(student.assessment_status)}
        </Chip>
      }
    >
      {macro && (
        <div className="mb-3 grid gap-2 sm:grid-cols-3">
          <MiniMacro title="Vocational" items={vocationalTracks} />
          <MiniMacro title="Soft skills" items={softSkills} />
          <MiniMacro title="Digital literacy" items={digitalLiteracy || []} />
        </div>
      )}

      <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Top 3 clusters</p>
      {topClusters.length === 0 ? (
        <p className="mt-2 text-[11px] text-muted-foreground">No scores yet.</p>
      ) : (
        <ol className="mt-2 space-y-1.5">
          {topClusters.map((cluster, index) => (
            <li key={cluster.key} className="rounded-lg border border-border/80 px-2.5 py-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-[11.5px] font-medium">
                  <span className="mr-1 tabular-nums text-muted-foreground">{index + 1}.</span>
                  {cluster.label}
                </p>
                <p className="shrink-0 text-[10px] font-semibold tabular-nums">{cluster.score}%</p>
              </div>
              <Bar value={cluster.score} tone={index === 0 ? "positive" : "info"} className="mt-1 h-1" />
            </li>
          ))}
        </ol>
      )}

      {assessments.length > 0 && (
        <ul className="mt-3 space-y-1.5 border-t border-border pt-2.5">
          {assessments.map((assessment) => (
            <li key={assessment.id} className="flex items-baseline justify-between gap-2">
              <p className="text-[11px] font-medium">{TYPE_LABEL[assessment.type] || labelFor(assessment.type)}</p>
              <p className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
                {assessment.score != null ? `${assessment.score}%` : "—"} · {fmtDate(assessment.taken_date)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function MiniMacro({ title, items }: { title: string; items: string[] }) {
  const top = (items || []).slice(0, 3);
  return (
    <div className="rounded-xl border border-border/80 bg-secondary/20 px-2.5 py-2">
      <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{title}</p>
      {top.length === 0 ? (
        <p className="mt-1.5 text-[10.5px] text-muted-foreground">—</p>
      ) : (
        <ul className="mt-1.5 space-y-1">
          {top.map((item) => (
            <li key={item} className="text-[10.5px] leading-snug">
              {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
