import { Link } from "@/lib/router";
import { Info, Layers } from "lucide-react";
import { Panel, Chip, Bar } from "@/components/counsellor/ui";
import { fmtDate, labelFor, toneFor } from "@/lib/counsellor";

const TYPE_LABEL = {
  aptitude: "Cognitive aptitude (DBDA)",
  interest: "Career interest (RIASEC)",
  personality: "Behavioural personality (MBTI)",
  learning: "Learning preference",
};

export function AssessmentCard({ student, assessments }) {
  const primary = student.interest_cluster || "Not classified";
  const secondary = (student.secondary_clusters || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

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
          Assessment results are indicative guidance and should be interpreted alongside the student's interests,
          aspirations, academic context and personal circumstances. They are not fixed or permanent career or stream
          determinations.
        </p>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-border px-2.5 py-2">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Primary cluster</p>
          <p className="mt-0.5 text-[13px] font-medium">{primary}</p>
        </div>
        <div className="rounded-lg border border-border px-2.5 py-2">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Secondary clusters</p>
          <p className="mt-0.5 text-[12px]">
            {secondary.length ? secondary.join(" · ") : <span className="text-muted-foreground">None recorded</span>}
          </p>
        </div>
      </div>

      {assessments.length > 0 && (
        <ul className="mt-3 space-y-2">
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
          No assessment scores are on record for this student yet. Profile classification comes from the counsellor's
          observation so far.
        </p>
      )}

      <div className="mt-3 grid gap-2 border-t border-border pt-2.5 sm:grid-cols-2">
        <div>
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Strength indicators
          </p>
          <p className="mt-0.5 text-[11.5px]">{student.aptitude_strengths || "To be explored in counselling"}</p>
        </div>
        <div>
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Needs further exploration
          </p>
          <p className="mt-0.5 text-[11.5px]">{student.further_exploration || "Discussed during the next session"}</p>
        </div>
      </div>
    </Panel>
  );
}

export function MixedProfileCard({ student }) {
  if (!student.profile_mixed) return null;
  return (
    <Panel eyebrow="Profile" title="Mixed / overlapping interest areas">
      <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed">
        <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-600" aria-hidden="true" />
        This student demonstrates multiple strong interest areas. Consider supplementary group exploration or individual
        guidance where appropriate — do not force a single category.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-border px-2.5 py-2">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Primary profile</p>
          <p className="mt-0.5 text-[12px] font-medium">{student.interest_cluster || "Not classified"}</p>
        </div>
        <div className="rounded-lg border border-border px-2.5 py-2">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Secondary profile</p>
          <p className="mt-0.5 text-[12px] font-medium">{student.secondary_clusters || "Not recorded"}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Link
          to="/counsellor/groups/new"
          className="rounded-md border border-border px-2 py-1 text-[10.5px] font-medium hover:border-primary/50 hover:text-primary"
        >
          Supplementary group session
        </Link>
        <Link
          to="/counsellor/counselling"
          className="rounded-md border border-border px-2 py-1 text-[10.5px] font-medium hover:border-primary/50 hover:text-primary"
        >
          Refer for individual counselling
        </Link>
        <Link
          to="/counsellor/followups"
          className="rounded-md border border-border px-2 py-1 text-[10.5px] font-medium hover:border-primary/50 hover:text-primary"
        >
          Add exploration follow-up
        </Link>
      </div>
    </Panel>
  );
}