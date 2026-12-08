import { Info } from "lucide-react";
import { Panel, Chip, Bar } from "@/components/counsellor/ui";
import { buildDemoCareerReport } from "@/lib/careerReport";
import { fmtDate, labelFor, toneFor } from "@/lib/counsellor";

const TYPE_LABEL = {
  aptitude: "Cognitive aptitude (DBDA)",
  interest: "Career interest (RIASEC)",
  personality: "Behavioural personality (MBTI)",
  learning: "Learning preference",
};

export function AssessmentCard({ student, assessments }) {
  const report = student.career_report || buildDemoCareerReport(0);
  const topClusters = [...(report.clusterScores || [])]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  return (
    <Panel
      eyebrow="Psychometric"
      title="Assessment summary"
      action={
        <Chip tone={toneFor(student.assessment_status)} dot>
          {labelFor(student.assessment_status)}
        </Chip>
      }
    >
      <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2">
        <p className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-amber-900">
          <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
          Assessment results are indicative guidance and should be interpreted alongside the student&apos;s interests,
          aspirations, academic context and personal circumstances. They are not fixed or permanent career or stream
          determinations.
        </p>
      </div>

      <div className="mt-3">
        <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Top 5 profile clusters
        </p>
        {topClusters.length === 0 ? (
          <p className="mt-2 text-[11.5px] text-muted-foreground">No cluster scores on the assessment report yet.</p>
        ) : (
          <ol className="mt-2 space-y-2">
            {topClusters.map((cluster, index) => (
              <li key={cluster.key} className="rounded-lg border border-border px-2.5 py-2">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[12px] font-medium">
                    <span className="mr-1.5 tabular-nums text-muted-foreground">{index + 1}.</span>
                    {cluster.label}
                  </p>
                  <p className="shrink-0 text-[12px] font-semibold tabular-nums">{cluster.score}%</p>
                </div>
                <Bar value={cluster.score} tone={index === 0 ? "positive" : "info"} className="mt-1.5" />
              </li>
            ))}
          </ol>
        )}
      </div>

      {assessments.length > 0 && (
        <ul className="mt-3 space-y-2 border-t border-border pt-3">
          {assessments.map((assessment) => (
            <li key={assessment.id}>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[11.5px] font-medium">{TYPE_LABEL[assessment.type] || labelFor(assessment.type)}</p>
                <p className="shrink-0 text-[10.5px] tabular-nums text-muted-foreground">
                  {assessment.score != null ? `${assessment.score}/100` : "—"} · {labelFor(assessment.band)}
                </p>
              </div>
              <Bar
                value={assessment.score || 0}
                tone={assessment.band === "advanced" ? "positive" : assessment.band === "proficient" ? "info" : "caution"}
                className="mt-1"
              />
              {assessment.summary && (
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted-foreground">{assessment.summary}</p>
              )}
              <p className="mt-0.5 text-[9.5px] text-muted-foreground">
                Taken {fmtDate(assessment.taken_date)} · report {student.report_viewed ? "opened" : "not yet opened"}
              </p>
            </li>
          ))}
        </ul>
      )}

      {assessments.length === 0 && (
        <p className="mt-3 text-[11.5px] text-muted-foreground">
          Cluster ranking above comes from the shared assessment report. Detailed instrument scores appear here when
          recorded.
        </p>
      )}
    </Panel>
  );
}
