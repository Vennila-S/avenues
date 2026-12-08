import { Chip } from "@/components/client/ui";
import { CATEGORY_LABEL, COHORT_LABEL, GENDER_LABEL } from "@/lib/admin-model";

export const QUALITY_LABEL = {
  verified: "Verified data",
  needs_review: "Needs review",
  missing: "Missing information",
  incorrect: "Incorrect information",
  duplicate: "Duplicate suspected",
  correction_pending: "Correction pending",
  correction_completed: "Correction completed",
  reverification: "Re-verification required",
};

const QUALITY_TONE = {
  verified: "positive",
  needs_review: "neutral",
  missing: "caution",
  incorrect: "caution",
  duplicate: "critical",
  correction_pending: "info",
  correction_completed: "violet",
  reverification: "critical",
};

export const TASK_TONE = { open: "caution", in_progress: "info", completed: "positive", blocked: "critical" };

export const BATCH_LABEL = {
  processed: "Processed",
  processed_with_errors: "Processed with errors",
  pending_review: "Pending review",
  failed: "Failed",
  interrupted: "Interrupted",
};

export const BATCH_TONE = {
  processed: "positive",
  processed_with_errors: "caution",
  pending_review: "info",
  failed: "critical",
  interrupted: "critical",
};

export function QualityChip({ status }) {
  return <Chip tone={QUALITY_TONE[status] || "neutral"}>{QUALITY_LABEL[status] || status}</Chip>;
}

export function VerificationChip({ student }) {
  return <Chip tone={student.verification_tone}>{student.verification_label}</Chip>;
}

export function CohortChip({ value }) {
  return <span className="text-[11.5px]">{COHORT_LABEL[value] || "Not recorded"}</span>;
}

export function CategoryChip({ value }) {
  return <span className="text-[11.5px]">{CATEGORY_LABEL[value] || "Not recorded"}</span>;
}

export function GenderLabel({ value }) {
  return <span className="text-[11.5px]">{GENDER_LABEL[value] || "Not recorded"}</span>;
}

export function MetricRow({ label, value, note }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border/60 py-2 last:border-0">
      <div className="min-w-0">
        <p className="text-[11.5px] font-medium">{label}</p>
        {note && <p className="text-[10.5px] leading-snug text-muted-foreground">{note}</p>}
      </div>
      <p className="shrink-0 font-heading text-[15px] font-semibold tabular-nums">{value}</p>
    </div>
  );
}