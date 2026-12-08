import { Link } from "@/lib/router";
import { CalendarPlus, ClipboardList, Compass, FileText, Flag, Lock, Users } from "lucide-react";
import { Panel } from "@/components/counsellor/ui";
import { guidanceLabelFor } from "@/lib/counsellor";

const ITEM =
  "flex items-center gap-2 rounded-lg border border-border px-2.5 py-2 text-[11.5px] font-medium transition-colors hover:border-primary/50 hover:bg-secondary/40 hover:text-primary";

const DISABLED_ITEM =
  "flex items-center gap-2 rounded-lg border border-border/60 bg-secondary/30 px-2.5 py-2 text-[11.5px] font-medium text-muted-foreground opacity-70";

export function QuickActions({ student }) {
  const ref = student.student_ref || student.id;
  const guidanceLabel = guidanceLabelFor(student.cohort);
  const verified = student.registration_status === "verified";
  const assessed = ["completed", "reviewed"].includes(student.assessment_status);
  const eligibleForCounselling = verified && assessed;

  return (
    <Panel eyebrow="Actions" title="What you can do now">
      {!eligibleForCounselling && (
        <div className="mb-2.5 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            {!verified
              ? "Student is still awaiting M&E verification into the Programme Base. Counselling actions unlock after verification and assessment."
              : "Student has not completed their psychometric assessment yet. Counselling and group placement unlock after assessment."}
          </span>
        </div>
      )}

      <div className="grid gap-1.5">
        <a href="#assessment" className={ITEM}>
          <FileText className="h-3.5 w-3.5" aria-hidden="true" /> View assessment summary
        </a>
        {eligibleForCounselling ? (
          <>
            <Link to="/counsellor/groups" className={ITEM}>
              <Users className="h-3.5 w-3.5" aria-hidden="true" /> Log group attendance
            </Link>
            <Link to={`/counsellor/guidance/${ref}`} className={ITEM}>
              <Compass className="h-3.5 w-3.5" aria-hidden="true" /> {guidanceLabel}
            </Link>
            <Link to="/counsellor/counselling" className={ITEM}>
              <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" /> Refer for individual counselling
            </Link>
            <Link to="/counsellor/followups" className={ITEM}>
              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Log a follow-up
            </Link>
          </>
        ) : (
          <>
            <span className={DISABLED_ITEM}><Lock className="h-3.5 w-3.5" /> Group counselling (requires verification &amp; test)</span>
            <span className={DISABLED_ITEM}><Lock className="h-3.5 w-3.5" /> {guidanceLabel} (requires verification &amp; test)</span>
            <span className={DISABLED_ITEM}><Lock className="h-3.5 w-3.5" /> 1-on-1 counselling (requires verification &amp; test)</span>
          </>
        )}
        <a href="#history" className={ITEM}>
          <Flag className="h-3.5 w-3.5" aria-hidden="true" /> View journey history
        </a>
      </div>
      <p className="mt-2.5 text-[10px] leading-snug text-muted-foreground">
        Individual and profile-based group counselling require M&amp;E verification and a completed psychometric assessment.
      </p>
    </Panel>
  );
}
