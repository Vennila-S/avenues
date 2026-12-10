import { num } from "@/lib/admin-model";
import { cn } from "@/lib/utils";
import { resolveKpiTone } from "@/lib/kpi-tones";

export function UploadKpis({ batches = [] }) {
  const processed = batches.filter((batch) => batch.status === "processed").length;
  const withErrors = batches.filter((batch) => batch.status === "processed_with_errors").length;
  const pending = batches.filter((batch) => batch.status === "pending_review").length;
  const failed = batches.filter((batch) => ["failed", "interrupted"].includes(batch.status)).length;
  const totalRecords = batches.reduce((total, batch) => total + batch.total, 0);
  const imported = batches.reduce((total, batch) => total + batch.imported, 0);
  const rejected = batches.reduce((total, batch) => total + batch.failed, 0);
  const duplicates = batches.reduce((total, batch) => total + batch.duplicates, 0);

  const cards = [
    { label: "Total upload batches", value: batches.length, tone: "neutral" },
    { label: "Successfully processed", value: processed, tone: "positive" },
    { label: "Batches with validation errors", value: withErrors, tone: withErrors > 0 ? "caution" : "neutral" },
    { label: "Pending review", value: pending, tone: pending > 0 ? "info" : "neutral" },
    { label: "Failed imports", value: failed, tone: failed > 0 ? "critical" : "neutral" },
    { label: "Total records uploaded", value: totalRecords, tone: "ember" },
    { label: "Valid records imported", value: imported, tone: "positive" },
    { label: "Invalid / duplicate records", value: rejected + duplicates, tone: rejected + duplicates > 0 ? "caution" : "neutral" },
  ];

  return (
    <div className="avenues-grid-kpi">
      {cards.map((card) => {
        const surface = resolveKpiTone(card.tone);
        return (
          <div
            key={card.label}
            className={cn(
              "relative overflow-hidden rounded-[1.05rem] border px-3.5 py-3.5 transition-shadow duration-200",
              "hover:shadow-[0_2px_8px_rgba(15,18,28,0.06),0_14px_32px_rgba(15,18,28,0.05)]",
              surface.card,
            )}
          >
            <span className={cn("absolute inset-y-0 left-0 w-2", surface.bar)} aria-hidden="true" />
            <p className={cn("pl-2 text-[0.65rem] font-semibold uppercase leading-snug tracking-[0.11em]", surface.label)}>
              {card.label}
            </p>
            <p className="mt-1.5 pl-2 font-heading text-[0.95rem] font-semibold leading-none tracking-tight text-foreground tabular-nums sm:text-[1.25rem]">
              {num(card.value)}
            </p>
          </div>
        );
      })}
    </div>
  );
}
