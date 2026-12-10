"use client";

import type { ReactNode } from "react";
import { Download, Loader2 } from "lucide-react";
import type { StudentCareerReport } from "@/lib/careerReport";
import { gradeBandFromGrade } from "@/lib/careerReport";
import { Button } from "@/components/ui/button";
import { Panel, Chip, Bar } from "@/components/counsellor/ui";
import { REPORT_PDF_LANGUAGES, type ReportPdfLangCode } from "@/lib/reportLanguages";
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
  onDownload?: (lang?: ReportPdfLangCode) => void;
  pdfLang?: ReportPdfLangCode;
  onPdfLangChange?: (lang: ReportPdfLangCode) => void;
  showLanguageDownload?: boolean;
  eyebrow?: string;
  title?: string;
  description?: string;
  downloadLabel?: string;
  variant?: "original" | "edited";
};

const DIM_ACCENTS = [
  { shell: "border-violet-500/30 from-violet-500/12", label: "text-violet-800/80" },
  { shell: "border-emerald-500/30 from-emerald-500/12", label: "text-emerald-800/80" },
  { shell: "border-orange-500/30 from-orange-500/12", label: "text-orange-900/80" },
  { shell: "border-teal-500/30 from-teal-500/12", label: "text-teal-800/80" },
] as const;

function ScoreRow({ label, score }: { label: string; score: number }) {
  return (
    <div>
      <div className="mb-0.5 flex items-baseline justify-between gap-2">
        <p className="truncate text-[11px] font-medium">{label}</p>
        <p className="shrink-0 text-[10px] font-semibold tabular-nums text-foreground">{score}%</p>
      </div>
      <Bar value={score} tone={score >= 70 ? "positive" : score >= 45 ? "info" : "caution"} className="h-1.5" />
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
  const accent = DIM_ACCENTS[(index - 1) % DIM_ACCENTS.length];
  return (
    <div className={cn("overflow-hidden rounded-2xl border bg-gradient-to-br to-card shadow-sm", accent.shell)}>
      <div className="border-b border-border/40 px-3 py-2">
        <p className={cn("text-[9px] font-semibold uppercase tracking-[0.14em]", accent.label)}>Dim {index}/4</p>
        <h3 className="mt-0.5 font-heading text-[13px] font-semibold tracking-tight">{title}</h3>
        <p className="mt-0.5 truncate text-[10px] text-muted-foreground">{summary}</p>
      </div>
      <div className="space-y-2 px-3 py-2.5">{children}</div>
    </div>
  );
}

/**
 * Counsellor assessment report — dimensions + compact highlighted pathway info.
 */
export function AssessmentReportSection({
  student,
  report,
  downloading,
  onDownload,
  pdfLang = "en",
  onPdfLangChange,
  showLanguageDownload = false,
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
  const topAptitude = [...(dims?.aptitude || [])].sort((a, b) => b.score - a.score)[0];
  const topMotivation = dims?.motivation?.[0];
  const topLearning = dims?.learning?.[0];

  const topClusters = [...(report.clusterScores || [])].sort((a, b) => b.score - a.score).slice(0, 5);
  const streams = report.streamRecommendations || [];
  const subjects = [...(report.subjectScores || [])].sort((a, b) => b.score - a.score).slice(0, 8);

  return (
    <Panel
      eyebrow={eyebrow || (isEdited ? "Edited report" : "Assessment report")}
      title={title || (isEdited ? "Counsellor action plan" : "Assessment results")}
      description={description}
      className="border-emerald-500/20"
      action={
        onDownload ? (
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {showLanguageDownload && onPdfLangChange && (
              <select
                aria-label="Report PDF language"
                value={pdfLang}
                onChange={(event) => onPdfLangChange(event.target.value as ReportPdfLangCode)}
                className="h-8 rounded-md border border-emerald-500/30 bg-emerald-500/5 px-2 text-[11px]"
              >
                {REPORT_PDF_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            )}
            <Button
              type="button"
              className="h-8 rounded-md bg-emerald-600 px-2.5 text-[11px] hover:bg-emerald-700"
              onClick={() => onDownload(pdfLang)}
              disabled={downloading}
            >
              {downloading ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              )}
              {downloading
                ? "Preparing…"
                : downloadLabel ||
                  (showLanguageDownload
                    ? `${REPORT_PDF_LANGUAGES.find((l) => l.code === pdfLang)?.label || "English"} PDF`
                    : "Download PDF")}
            </Button>
          </div>
        ) : null
      }
    >
      <div className="flex flex-wrap gap-1.5">
        <Chip tone="info" className="text-[10px]">
          {is910 ? "IX–X" : band === "class_11_12" ? "XI–XII" : "College"}
        </Chip>
        {dims?.personality?.type && (
          <Chip tone="violet" className="text-[10px]">
            {dims.personality.type}
          </Chip>
        )}
        {topClusters[0] && (
          <Chip tone="positive" className="text-[10px]">
            Top cluster · {topClusters[0].label}
          </Chip>
        )}
      </div>

      {dims && (
        <div className="mt-4 space-y-2.5">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Dimensions</p>
          <div className="grid gap-2.5 xl:grid-cols-2">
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
                    <div className="mb-0.5 flex items-center justify-between gap-2 text-[10px]">
                      <span className="truncate text-muted-foreground">{trait.left}</span>
                      <span className="shrink-0 font-medium tabular-nums">
                        {dominant} {dominantScore}%
                      </span>
                      <span className="truncate text-right text-muted-foreground">{trait.right}</span>
                    </div>
                    <div className="flex h-1.5 overflow-hidden rounded-full bg-secondary">
                      <span className="h-full bg-violet-700" style={{ width: `${trait.leftScore}%` }} />
                      <span className="h-full bg-teal-500" style={{ width: `${trait.rightScore}%` }} />
                    </div>
                  </div>
                );
              })}
            </DimensionCard>

            <DimensionCard
              index={2}
              title="Aptitude"
              summary={topAptitude ? `${topAptitude.label} ${topAptitude.score}%` : "DBDA"}
            >
              <div className="grid gap-1.5 sm:grid-cols-2">
                {dims.aptitude.map((row) => (
                  <div
                    key={row.key}
                    className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-2 py-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[10.5px] font-medium">{row.label}</p>
                      <p className="text-[10px] font-semibold tabular-nums">{row.score}%</p>
                    </div>
                    <Bar
                      value={row.score}
                      tone={row.band === "High" ? "positive" : row.band === "Developing" ? "caution" : "info"}
                      className="mt-1 h-1"
                    />
                  </div>
                ))}
              </div>
            </DimensionCard>

            <DimensionCard
              index={3}
              title="Motivation"
              summary={topMotivation ? `${topMotivation.label} ${topMotivation.score}%` : "Drivers"}
            >
              {dims.motivation.map((row) => (
                <ScoreRow key={row.key} label={row.label} score={row.score} />
              ))}
            </DimensionCard>

            <DimensionCard
              index={4}
              title="Learning"
              summary={topLearning ? `${topLearning.label} ${topLearning.score}%` : "VARK"}
            >
              {dims.learning.map((row) => (
                <ScoreRow key={row.key} label={row.label} score={row.score} />
              ))}
            </DimensionCard>
          </div>
        </div>
      )}

      <section className="mt-4 space-y-2.5 border-t border-border pt-3">
        <div>
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Pathway information
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Highlighted cluster, stream and subject fits from this assessment
          </p>
        </div>

        <div className="grid gap-2 lg:grid-cols-2">
          <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 py-2.5">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-sky-900/80">Clusters</p>
            {topClusters.length === 0 ? (
              <p className="mt-1.5 text-[11px] text-muted-foreground">No cluster scores yet</p>
            ) : (
              <ul className="mt-1.5 space-y-1">
                {topClusters.map((item, index) => (
                  <li
                    key={item.key}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-[11.5px]",
                      index === 0 ? "bg-sky-600/15 font-semibold text-sky-950 ring-1 ring-sky-500/30" : "text-foreground/90",
                    )}
                  >
                    <span className="min-w-0 truncate">
                      {index === 0 ? "★ " : `${index + 1}. `}
                      {item.label}
                    </span>
                    <span className="shrink-0 tabular-nums text-sky-900/80">{item.score}%</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div
            className={cn(
              "rounded-xl border px-3 py-2.5",
              is910 ? "border-emerald-500/35 bg-emerald-500/10" : "border-teal-500/35 bg-teal-500/10",
            )}
          >
            <p
              className={cn(
                "text-[9.5px] font-semibold uppercase tracking-[0.12em]",
                is910 ? "text-emerald-900/80" : "text-teal-900/80",
              )}
            >
              {is910 ? "Streams" : "Streams"}
            </p>
            {streams.length === 0 ? (
              <p className="mt-1.5 text-[11px] text-muted-foreground">No stream mapping yet</p>
            ) : (
              <ul className="mt-1.5 space-y-1">
                {streams.map((item) => (
                  <li
                    key={item.key}
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-1 rounded-lg px-2 py-1 text-[11.5px]",
                      item.status === "primary" && "bg-emerald-600/15 font-semibold ring-1 ring-emerald-500/30",
                      item.status === "backup" && "bg-orange-500/10",
                      item.status === "not_recommended" && "opacity-70",
                    )}
                  >
                    <span className="min-w-0 truncate">{item.title}</span>
                    <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {item.statusLabel}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2.5">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-amber-950/80">Subjects</p>
          {subjects.length === 0 ? (
            <p className="mt-1.5 text-[11px] text-muted-foreground">No subject affinities yet</p>
          ) : (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {subjects.map((row, index) => (
                <span
                  key={`${row.group}-${row.subject}`}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px]",
                    index < 3
                      ? "border-amber-500/40 bg-amber-500/20 font-semibold text-amber-950"
                      : "border-amber-500/20 bg-card/70 text-foreground/85",
                  )}
                >
                  {row.subject}
                  <span className="tabular-nums text-amber-900/70">{row.score}%</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>
    </Panel>
  );
}
