import { cn } from "@/lib/utils";

const TONES = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  advanced: "bg-emerald-50 text-emerald-700 border-emerald-200",
  high: "bg-emerald-50 text-emerald-700 border-emerald-200",
  scheduled: "bg-sky-50 text-sky-700 border-sky-200",
  proficient: "bg-sky-50 text-sky-700 border-sky-200",
  planned: "bg-stone-100 text-stone-600 border-stone-200",
  on_hold: "bg-amber-50 text-amber-700 border-amber-200",
  emerging: "bg-amber-50 text-amber-700 border-amber-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  graduated: "bg-indigo-50 text-indigo-700 border-indigo-200",
  cancelled: "bg-rose-50 text-rose-700 border-rose-200",
  low: "bg-stone-100 text-stone-600 border-stone-200",
};

const LABELS = {
  on_hold: "On hold",
  in_person: "In person",
  scheduled: "Upcoming",
};

export function StatusPill({ value, className }) {
  if (!value) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium capitalize tracking-[0.01em]",
        TONES[value] || "bg-secondary text-secondary-foreground border-border",
        className,
      )}
    >
      {LABELS[value] || String(value).replace(/_/g, " ")}
    </span>
  );
}