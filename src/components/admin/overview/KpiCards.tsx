import { Link } from "@/lib/router";
import { ArrowUpRight } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { num, pct } from "@/lib/admin-model";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { resolveKpiTone } from "@/lib/kpi-tones";

export function KpiCards() {
  const { dataset, summary } = useAdmin();
  if (!summary) return null;
  const dates = dataset.students.map((student) => student.registration_date).filter(Boolean).sort();
  const period = dates.length ? `${formatDate(dates[0], "d MMM yyyy")} – ${formatDate(dates[dates.length - 1], "d MMM yyyy")}` : "No dated records";

  const cards = [
    { label: "Total student records", value: summary.total, sub: `Assigned scope · ${dataset.scope.label}`, to: "/admin/students", search: {}, tone: "info" },
    { label: "Records reviewed", value: summary.reviewed, sub: "Students with a recorded review or correction", to: "/admin/students", search: { quality: "corrected" }, tone: "violet" },
    { label: "Pending data corrections", value: summary.pendingCorrections, sub: "Missing, incorrect, returned or review-flagged records", to: "/admin/students", search: { quality: "needs_correction" }, tone: "caution" },
    { label: "Corrections completed", value: summary.correctionsCompleted, sub: "Correction groups recorded in the history", to: "/admin/students", search: { quality: "corrected" }, tone: "positive" },
    { label: "Bulk uploads processed", value: summary.uploads, sub: `${summary.uploadsWithErrors} batch(es) with validation errors`, to: "/admin/students", search: {}, tone: summary.uploadsWithErrors ? "caution" : "ember" },
    { label: "Registration Base", value: summary.registrationBase, sub: "All submitted registrations", to: "/admin/verify", search: {}, tone: "info" },
    { label: "Programme Base", value: summary.programmeBase, sub: `${pct(summary.programmeBase, summary.registrationBase)}% of the Registration Base`, to: "/admin/verify", search: {}, tone: "positive" },
    { label: "Permitted reports generated", value: summary.reportsGenerated, sub: `Data period ${period}`, to: "/admin/reports", search: {}, tone: "neutral" },
  ];

  return (
    <div className="avenues-grid-kpi">
      {cards.map((card) => {
        const surface = resolveKpiTone(card.tone);
        return (
          <Link
            key={card.label}
            to={card.to}
            search={card.search}
            className={cn(
              "group relative flex h-full flex-col overflow-hidden rounded-[1.05rem] border p-4 transition-all duration-200 hover:shadow-[0_2px_8px_rgba(15,18,28,0.06),0_14px_32px_rgba(15,18,28,0.05)]",
              surface.card,
            )}
          >
            <span className={cn("absolute inset-y-0 left-0 w-2", surface.bar)} aria-hidden="true" />
            <p className={cn("pl-2 text-[0.65rem] font-semibold uppercase leading-snug tracking-[0.11em]", surface.label)}>
              {card.label}
            </p>
            <p className="mt-2 pl-2 font-heading text-[0.95rem] font-semibold leading-none tracking-tight text-foreground tabular-nums sm:text-[1.25rem]">
              {num(card.value)}
            </p>
            <p className="mt-1.5 pl-2 text-[0.65rem] font-medium leading-snug text-foreground/65 sm:text-[0.72rem]">{card.sub}</p>
            <span className="mt-auto flex items-center gap-1 pl-2 pt-3 text-[0.72rem] font-semibold text-primary">
              View details
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
