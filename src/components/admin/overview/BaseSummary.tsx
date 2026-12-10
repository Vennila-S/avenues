import { Link } from "@/lib/router";
import { useAdmin } from "@/components/admin/AdminProvider";
import { SectionCard } from "@/components/common/SectionCard";
import { ProgressRow } from "@/components/client/ui";
import { MetricRow } from "@/components/admin/bits";
import { num, pct } from "@/lib/admin-model";

export function BaseSummary() {
  const { summary } = useAdmin();
  if (!summary) return null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <SectionCard
        title="Registration Base"
        description="Successfully submitted registrations"
        action={
          <Link to="/admin/registration" className="text-xs font-medium text-primary hover:underline">
            Registration progress →
          </Link>
        }
      >
        <div className="space-y-0.5">
          <MetricRow label="Submitted registrations" value={num(summary.registrationBase)} />
          <MetricRow label="Pending verification" value={num(summary.pending)} note="Submitted or under M&E review" />
          <MetricRow label="Returned for correction" value={num(summary.returned)} />
          <MetricRow label="Registration exceptions" value={num(summary.exceptions)} />
        </div>
        <p className="mt-3 border-t border-[#B35D2D]/20 pt-2 text-[10px] leading-snug text-muted-foreground">
          Derived from registration records. The Admin cannot modify this base.
        </p>
      </SectionCard>

      <SectionCard
        title="Programme Base"
        description="Students verified by M&E"
        action={
          <Link to="/admin/registration" className="text-xs font-medium text-primary hover:underline">
            Verification detail →
          </Link>
        }
      >
        <ProgressRow
          label="Verified students"
          value={summary.programmeBase}
          denominator={summary.registrationBase}
          percent={pct(summary.programmeBase, summary.registrationBase)}
          note="Share of the Registration Base that M&E has verified"
          tone="positive"
        />
        <div className="mt-1">
          <MetricRow label="Awaiting re-review after correction" value={num(summary.reverification)} note="Eligibility information changed" />
          <MetricRow label="Records needing review" value={num(summary.needsReview)} />
        </div>
        <p className="mt-3 border-t border-[#B35D2D]/20 pt-2 text-[10px] leading-snug text-muted-foreground">
          Corrections never add a student to this base. Verification stays with M&E.
        </p>
      </SectionCard>
    </div>
  );
}
