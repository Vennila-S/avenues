import { Link } from "@/lib/router";
import { CalendarPlus, ClipboardList, Compass, FileText, Flag, Users } from "lucide-react";
import { Panel } from "@/components/counsellor/ui";
import { guidanceLabelFor } from "@/lib/counsellor";

const ITEM =
  "flex items-center gap-2 rounded-lg border border-border px-2.5 py-2 text-[11.5px] font-medium transition-colors hover:border-primary/50 hover:bg-secondary/40 hover:text-primary";

export function QuickActions({ student }) {
  const ref = student.student_ref || student.id;
  const guidanceLabel = guidanceLabelFor(student.cohort);

  return (
    <Panel eyebrow="Actions" title="What you can do now">
      <div className="grid gap-1.5">
        <a href="#assessment" className={ITEM}>
          <FileText className="h-3.5 w-3.5" aria-hidden="true" /> View assessment summary
        </a>
        <Link to="/counsellor/groups" className={ITEM}>
          <Users className="h-3.5 w-3.5" aria-hidden="true" /> Log group attendance
        </Link>
        <Link to="/counsellor/guidance/$studentRef" params={{ studentRef: ref }} className={ITEM}>
          <Compass className="h-3.5 w-3.5" aria-hidden="true" /> {guidanceLabel}
        </Link>
        <Link to="/counsellor/counselling" className={ITEM}>
          <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" /> Refer for individual counselling
        </Link>
        <Link to="/counsellor/followups" className={ITEM}>
          <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Log a follow-up
        </Link>
        <a href="#history" className={ITEM}>
          <Flag className="h-3.5 w-3.5" aria-hidden="true" /> View journey history
        </a>
      </div>
      <p className="mt-2.5 text-[10px] leading-snug text-muted-foreground">
        Individual counselling appears only where a request, referral or identified need exists.
      </p>
    </Panel>
  );
}