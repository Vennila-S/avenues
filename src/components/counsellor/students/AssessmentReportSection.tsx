"use client";

import type { ReactNode } from "react";
import { Download, Info, Loader2 } from "lucide-react";
import type { StudentCareerReport } from "@/lib/careerReport";
import { gradeBandFromGrade } from "@/lib/careerReport";
import { ClusterScoreList } from "@/components/student/ClusterScoreList";
import { PathwayCard } from "@/components/student/PathwayCard";
import { StreamRecommendationList } from "@/components/student/StreamRecommendationList";
import { SubjectAffinityPanel } from "@/components/student/SubjectAffinityPanel";
import { Button } from "@/components/ui/button";
import { Panel, Chip, Bar } from "@/components/counsellor/ui";
import { macroOutcomesOf } from "@/lib/macroProfiling";
import { cn } from "@/lib/utils";

type Props = {
  student: {
    grade?: string;
    cohort?: string;
    assessment_status?: string;
    macro_profile_key?: string;
    macro_profile_source?: string;
    career_cluster_key?: string;
    interest_cluster?: string;
    career_report?: StudentCareerReport;
    edited_career_plan?: { updated_at?: string; updated_by?: string };
  };
  report: StudentCareerReport;
  downloading?: boolean;
  onDownload?: () => void;
  eyebrow?: string;
  title?: string;
  description?: string;
  downloadLabel?: string;
  variant?: "original" | "edited";
};

function ScoreRow({ label, score, hint }: { label: string; score: number; hint?: string }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <p className="text-[12px] font-medium">{label}</p>
        <p className="text-[12px] tabular-nums text-muted-foreground">{score}%</p>
      </div>
      <Bar value={score} tone={score >= 70 ? "positive" : score >= 45 ? "info" : "caution"} />
      {hint && <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}

function DimensionCard({
  index,
  title,
  summary,
  children,
}: {
  index: number;
  title: string;
  summary: string;
  children: ReactNode;
}) {
  return (
    <div className="avenues-surface overflow-hidden">
      <div className="border-b border-border/70 px-3.5 py-2.5">
        <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-primary">
          Dimension {index} of 5
        </p>
        <h3 className="mt-0.5 font-heading text-[14px] font-semibold tracking-tight">{title}</h3>
        <p className="mt-0.5 text-[11px] text-muted-foreground">{summary}</p>
      </div>
      <div className="space-y-2.5 px-3.5 py-3">{children}</div>
    </div>
  );
}

/**
 * Counsellor view of the shared Sameera-style assessment report:
 * five dimension scores, all 21 clusters, and Class 9–10 stream/subject mapping.
 */
export function AssessmentReportSection({
  student,
  report,
  downloading,
  onDownload,
  eyebrow,
  title,
  description,
  downloadLabel,
  variant = "original",
}: Props) {
  const band =
    report.gradeBand ||
    gradeBandFromGrade(student.grade) ||
    (student.cohort === "ix_x" ? "class_9_10" : student.cohort === "xi_xii" ? "class_11_12" : "college");
  const is910 = band === "class_9_10";
  const isEdited = variant === "edited";
  const dims = report.dimensions;
  const topInterest = dims?.interest?.[0];
  const topAptitude = [...(dims?.aptitude || [])].sort((a, b) => b.score - a.score)[0];
  const topMotivation = dims?.motivation?.[0];
  const topLearning = dims?.learning?.[0];
  const topPathways = (report.pathways || []).slice(0, 3);
  const { macro, softSkills, vocationalTracks } = macroOutcomesOf({ ...student, career_report: report });
  const defaultDescription = isEdited
    ? "Counsellor-edited clusters, macro profile, colleges, entrance exams, vocational tracks and soft skills. The original assessment report stays unchanged."
    : is910
      ? "Five dimensions, 21 clusters, macro profile with vocation and soft skills, and stream/subject mapping for Class 9–10."
      : "Five dimensions, 21 clusters, macro profile with vocation and soft skills, plus stream recommendations from this shared assessment report.";

  return (
    <Panel
      eyebrow={eyebrow || (isEdited ? "Edited report" : "Assessment report")}
      title={title || (isEdited ? "Counsellor action plan" : "Psychometric results & academic mapping")}
      description={description || defaultDescription}
      action={
        onDownload ? (
          <Button type="button" variant="outline" className="rounded-xl" onClick={onDownload} disabled={downloading}>
            {downloading ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            )}
            {downloading ? "Preparing…" : downloadLabel || (isEdited ? "Download edited PDF" : "Download PDF")}
          </Button>
        ) : null
      }
    >
      <div
        className={cn(
          "rounded-lg border px-3 py-2",
          isEdited ? "border-primary/25 bg-primary/5" : "border-amber-200 bg-amber-50/70",
        )}
      >
        <p
          className={cn(
            "flex items-start gap-1.5 text-[10.5px] leading-relaxed",
            isEdited ? "text-foreground" : "text-amber-900",
          )}
        >
          <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
          {isEdited
            ? `Saved from Edit report${student.edited_career_plan?.updated_at ? ` · ${new Date(student.edited_career_plan.updated_at).toLocaleString("en-IN")}` : ""}${student.edited_career_plan?.updated_by ? ` · ${student.edited_career_plan.updated_by}` : ""}. Original assessment scores are not overwritten.`
            : "Results combine Personality, Interests, Aptitude, Motivation and Learning Style. Use them as guidance with the student’s context — not as fixed stream or career decisions."}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Chip tone="info">{is910 ? "Class 9–10 · stream mapping" : band === "class_11_12" ? "Class 11–12" : "College / UG"}</Chip>
        <Chip tone="positive">21 clusters</Chip>
        {macro && <Chip tone="ember">Macro · {macro.shortLabel}</Chip>}
        {dims?.personality?.type && <Chip tone="violet">Personality · {dims.personality.type}</Chip>}
        {topInterest && <Chip tone="ember">Interest · {topInterest.label} {topInterest.score}%</Chip>}
      </div>

      {macro && (
        <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-3.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">Macro profiling</p>
          <h3 className="mt-1 font-heading text-[15px] font-semibold tracking-tight text-foreground">
            {macro.shortLabel} · {macro.label}
          </h3>
          <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{macro.blurb}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Soft skills and vocational tracks below follow this macro roll-up from the Macro Level Profiling matrix.
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Soft skills (behavioral readiness)
              </p>
              <ul className="mt-2 space-y-1.5">
                {softSkills.map((skill) => (
                  <li key={skill} className="text-[12px] leading-snug text-foreground">
                    · {skill}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Vocational & skill tracks
              </p>
              <ul className="mt-2 space-y-1.5">
                {vocationalTracks.map((track) => (
                  <li key={track} className="text-[12px] leading-snug text-foreground">
                    · {track}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {dims && (
        <div className="mt-4 space-y-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Five dimensions — result scores
          </p>
          <div className="grid gap-3 xl:grid-cols-2">
            <DimensionCard
              index={1}
              title="Personality"
              summary={`${dims.personality.type} · ${dims.personality.typeLabel}`}
            >
              {dims.personality.traits.map((trait) => {
                const dominant = trait.leftScore >= trait.rightScore ? trait.left : trait.right;
                const dominantScore = Math.max(trait.leftScore, trait.rightScore);
                return (
                  <div key={`${trait.left}-${trait.right}`}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-muted-foreground">{trait.left}</span>
                      <span className="font-medium">{dominant} {dominantScore}%</span>
                      <span className="text-muted-foreground">{trait.right}</span>
                    </div>
                    <div className="flex h-2 overflow-hidden rounded-full bg-secondary">
                      <span className="h-full bg-slate-700" style={{ width: `${trait.leftScore}%` }} />
                      <span className="h-full bg-teal-500" style={{ width: `${trait.rightScore}%` }} />
                    </div>
                    <p className="mt-0.5 flex justify-between text-[10px] tabular-nums text-muted-foreground">
                      <span>{trait.leftScore}%</span>
                      <span>{trait.rightScore}%</span>
                    </p>
                  </div>
                );
              })}
            </DimensionCard>

            <DimensionCard
              index={2}
              title="Interest (RIASEC)"
              summary={topInterest ? `Top code · ${topInterest.label} ${topInterest.score}%` : "Holland interest codes"}
            >
              {dims.interest.map((row) => (
                <ScoreRow key={row.key} label={row.label} score={row.score} hint={row.description} />
              ))}
            </DimensionCard>

            <DimensionCard
              index={3}
              title="Aptitude ability"
              summary={topAptitude ? `Strongest · ${topAptitude.label} ${topAptitude.score}%` : "DBDA aptitude profile"}
            >
              <div className="grid gap-2 sm:grid-cols-2">
                {dims.aptitude.map((row) => (
                  <div key={row.key} className="rounded-lg border border-border px-2.5 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11.5px] font-medium">{row.label}</p>
                      <p className="text-[12px] tabular-nums font-semibold">{row.score}%</p>
                    </div>
                    <Bar
                      value={row.score}
                      tone={row.band === "High" ? "positive" : row.band === "Developing" ? "caution" : "info"}
                      className="mt-1.5"
                    />
                    <p className="mt-1 text-[10px] text-muted-foreground">{row.band || "Scored"}</p>
                  </div>
                ))}
              </div>
            </DimensionCard>

            <DimensionCard
              index={4}
              title="Motivation factors"
              summary={topMotivation ? `Top motivator · ${topMotivation.label} ${topMotivation.score}%` : "What drives effort"}
            >
              {dims.motivation.map((row) => (
                <ScoreRow key={row.key} label={row.label} score={row.score} />
              ))}
            </DimensionCard>

            <DimensionCard
              index={5}
              title="Learning style (VARK)"
              summary={topLearning ? `Primary · ${topLearning.label} ${topLearning.score}%` : "How this student learns best"}
            >
              {dims.learning.map((row) => (
                <ScoreRow key={row.key} label={row.label} score={row.score} hint={row.description} />
              ))}
            </DimensionCard>
          </div>
        </div>
      )}

      <div className="mt-5 space-y-5 border-t border-border pt-4">
        <div>
          <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Career path · 21 clusters
              </p>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                Fit scores from the five dimensions. Top five are highlighted for counselling focus.
              </p>
            </div>
            <Chip tone="positive">{(report.clusterScores || []).length} clusters</Chip>
          </div>
          <ClusterScoreList items={report.clusterScores || []} highlightTop={5} />
        </div>

        <div
          className={cn(
            "rounded-xl border p-3.5",
            is910 ? "border-emerald-200 bg-emerald-50/40" : "border-border bg-secondary/20",
          )}
        >
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {is910 ? "Class 9–10 · Stream recommendation & subject mapping" : "Stream recommendation"}
          </p>
          <p className="mt-1 mb-3 text-[11.5px] leading-relaxed text-muted-foreground">
            {is910
              ? "Primary and backup Class 11 streams from aptitude and interest. Use with subject strengths below when discussing Class 11 choices."
              : "Primary and backup streams from the assessment report."}
          </p>
          <StreamRecommendationList items={report.streamRecommendations || []} />
        </div>

        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Subject affinities
          </p>
          <p className="mb-3 text-[11.5px] text-muted-foreground">
            Relative strength across Science, Commerce, Humanities and Applied & Electives — mapped for academic path
            discussions{is910 ? " before Class 11 subject selection" : ""}.
          </p>
          <SubjectAffinityPanel items={report.subjectScores || []} />
        </div>

        {topPathways.length > 0 && (
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Plan & pathway (from top clusters)
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {topPathways.map((pathway) => (
                <PathwayCard key={pathway.id} pathway={pathway} />
              ))}
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}
