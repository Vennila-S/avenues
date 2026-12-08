import { useAdmin } from "@/components/admin/AdminProvider";
import { num } from "@/lib/admin-model";

export function UploadKpis() {
  const { dataset } = useAdmin();
  const batches = dataset.batches;
  const processed = batches.filter((batch) => batch.status === "processed").length;
  const withErrors = batches.filter((batch) => batch.status === "processed_with_errors").length;
  const pending = batches.filter((batch) => batch.status === "pending_review").length;
  const failed = batches.filter((batch) => ["failed", "interrupted"].includes(batch.status)).length;
  const totalRecords = batches.reduce((total, batch) => total + batch.total, 0);
  const imported = batches.reduce((total, batch) => total + batch.imported, 0);
  const rejected = batches.reduce((total, batch) => total + batch.failed, 0);
  const duplicates = batches.reduce((total, batch) => total + batch.duplicates, 0);

  const cards = [
    { label: "Total upload batches", value: batches.length },
    { label: "Successfully processed", value: processed },
    { label: "Batches with validation errors", value: withErrors },
    { label: "Pending review", value: pending },
    { label: "Failed imports", value: failed },
    { label: "Total records uploaded", value: totalRecords },
    { label: "Valid records imported", value: imported },
    { label: "Invalid / duplicate records", value: rejected + duplicates },
  ];

  return (
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="rounded-xl border border-border bg-card px-3.5 py-3">
          <p className="text-[9px] font-semibold uppercase leading-snug tracking-[0.15em] text-muted-foreground">{card.label}</p>
          <p className="mt-1.5 font-heading text-[22px] font-semibold leading-none tabular-nums">{num(card.value)}</p>
        </div>
      ))}
    </div>
  );
}