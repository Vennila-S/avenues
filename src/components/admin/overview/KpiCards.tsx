import { Link } from "@/lib/router";
import { ArrowUpRight } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { num, pct } from "@/lib/admin-model";
import { formatDate } from "@/lib/format";

export function KpiCards() {
  const { dataset, summary } = useAdmin();
  if (!summary) return null;
  const dates = dataset.students.map((student) => student.registration_date).filter(Boolean).sort();
  const period = dates.length ? `${formatDate(dates[0], "d MMM yyyy")} – ${formatDate(dates[dates.length - 1], "d MMM yyyy")}` : "No dated records";

  const cards = [
    { label: "Total student records", value: summary.total, sub: `Assigned scope · ${dataset.scope.label}`, to: "/admin/students", search: {} },
    { label: "Records reviewed", value: summary.reviewed, sub: "Students with a recorded review or correction", to: "/admin/students", search: { quality: "corrected" } },
    { label: "Pending data corrections", value: summary.pendingCorrections, sub: "Missing, incorrect, returned or review-flagged records", to: "/admin/students", search: { quality: "needs_correction" }, tone: "caution" },
    { label: "Corrections completed", value: summary.correctionsCompleted, sub: "Correction groups recorded in the history", to: "/admin/students", search: { quality: "corrected" } },
    { label: "Bulk uploads processed", value: summary.uploads, sub: `${summary.uploadsWithErrors} batch(es) with validation errors`, to: "/admin/uploads", search: {} },
    { label: "Registration Base", value: summary.registrationBase, sub: "All submitted registrations", to: "/admin/registration", search: {} },
    { label: "Programme Base", value: summary.programmeBase, sub: `${pct(summary.programmeBase, summary.registrationBase)}% of the Registration Base`, to: "/admin/registration", search: {}, tone: "positive" },
    { label: "Permitted reports generated", value: summary.reportsGenerated, sub: `Data period ${period}`, to: "/admin/reports", search: {} },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <Link
          key={card.label}
          to={card.to}
          search={card.search}
          className="avenues-surface group flex h-full flex-col p-4 transition-all duration-200 hover:border-primary/35 hover:shadow-[0_2px_8px_rgba(15,18,28,0.06),0_14px_32px_rgba(15,18,28,0.05)]"
        >
          <p className="text-[9.5px] font-semibold uppercase leading-snug tracking-[0.15em] text-muted-foreground">
            {card.label}
          </p>
          <p className="mt-2.5 font-heading text-[26px] font-semibold leading-none tracking-tight tabular-nums">{num(card.value)}</p>
          <p className="mt-1.5 text-[10.5px] leading-snug text-muted-foreground">{card.sub}</p>
          <span className="mt-auto flex items-center gap-1 pt-3 text-[10.5px] font-semibold text-primary">
            View details
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </Link>
      ))}
    </div>
  );
}