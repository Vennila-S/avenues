import { Link } from "@/lib/router";
import { useAdmin } from "@/components/admin/AdminProvider";
import { Card, CardHead, ProgressRow } from "@/components/client/ui";
import { MetricRow } from "@/components/admin/bits";
import { num, pct } from "@/lib/admin-model";

export function BaseSummary() {
  const { summary } = useAdmin();
  if (!summary) return null;

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Card>
        <CardHead
          eyebrow="Registration Base"
          title="Successfully submitted registrations"
          description="Every registration submitted in your scope, whatever its verification position."
          action={
            <Link to="/admin/registration" className="text-[10.5px] font-semibold text-primary hover:underline">
              Registration progress
            </Link>
          }
        />
        <div className="px-4 py-2">
          <MetricRow label="Submitted registrations" value={num(summary.registrationBase)} />
          <MetricRow label="Pending verification" value={num(summary.pending)} note="Submitted or under M&E review" />
          <MetricRow label="Returned for correction" value={num(summary.returned)} />
          <MetricRow label="Registration exceptions" value={num(summary.exceptions)} />
        </div>
        <p className="border-t border-border/70 px-4 py-2 text-[10px] leading-snug text-muted-foreground">
          Derived from registration records. The Admin cannot modify this base.
        </p>
      </Card>

      <Card>
        <CardHead
          eyebrow="Programme Base"
          title="Students verified by M&E"
          description="Only records verified by an authorised M&E user enter the Programme Base."
          action={
            <Link to="/admin/registration" className="text-[10.5px] font-semibold text-primary hover:underline">
              Verification detail
            </Link>
          }
        />
        <div className="px-4 py-3">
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
        </div>
        <p className="border-t border-border/70 px-4 py-2 text-[10px] leading-snug text-muted-foreground">
          Corrections never add a student to this base. Verification stays with M&E.
        </p>
      </Card>
    </div>
  );
}