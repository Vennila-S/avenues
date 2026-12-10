import { cn } from "@/lib/utils";

const TONES = {
  active: "bg-emerald-100 text-emerald-900 border-emerald-300",
  completed: "bg-emerald-100 text-emerald-900 border-emerald-300",
  advanced: "bg-emerald-100 text-emerald-900 border-emerald-300",
  high: "bg-emerald-100 text-emerald-900 border-emerald-300",
  scheduled: "bg-sky-100 text-sky-900 border-sky-300",
  proficient: "bg-sky-100 text-sky-900 border-sky-300",
  planned: "bg-slate-100 text-slate-800 border-slate-300",
  on_hold: "bg-amber-100 text-amber-950 border-amber-300",
  emerging: "bg-amber-100 text-amber-950 border-amber-300",
  medium: "bg-amber-100 text-amber-950 border-amber-300",
  graduated: "bg-indigo-100 text-indigo-900 border-indigo-300",
  cancelled: "bg-rose-100 text-rose-900 border-rose-300",
  low: "bg-slate-100 text-slate-700 border-slate-300",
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
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold capitalize tracking-[0.01em]",
        TONES[value] || "border-slate-300 bg-slate-100 text-slate-800",
        className,
      )}
    >
      {LABELS[value] || String(value).replace(/_/g, " ")}
    </span>
  );
}
