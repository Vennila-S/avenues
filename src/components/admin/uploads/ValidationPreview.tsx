import { useState } from "react";
import { Download } from "lucide-react";
import { Chip, btn } from "@/components/client/ui";
import { TEMPLATE_FIELDS } from "@/lib/admin-model";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "all", label: "All rows" },
  { key: "valid", label: "Valid records" },
  { key: "error", label: "Records with errors" },
  { key: "duplicate", label: "Duplicate suspected" },
  { key: "review", label: "Requiring review" },
];

const STATUS_TONE = { valid: "positive", error: "critical", duplicate: "caution", review: "info" };

export function ValidationPreview({ validated, summary, onDownloadErrors }) {
  const [tab, setTab] = useState("all");
  const rows = tab === "all" ? validated : validated.filter((row) => row.status === tab);
  const fields = TEMPLATE_FIELDS.slice(0, 7);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex flex-wrap gap-1 rounded-full border border-primary/15 bg-primary/[0.07] p-1">
          {TABS.map((item) => {
            const count = item.key === "all" ? summary.total : summary[item.key];
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-[12px] font-medium tracking-tight transition-all",
                  active
                    ? "bg-primary font-semibold text-primary-foreground shadow-[var(--surface-shadow-sm)]"
                    : "text-foreground/80 hover:bg-card/70 hover:text-foreground",
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "ml-1.5 tabular-nums text-[10.5px]",
                    active ? "font-bold text-primary-foreground/90" : "font-semibold text-primary",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        <button type="button" onClick={onDownloadErrors} className={cn(btn.outline, "ml-auto")}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download error report
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full border-collapse text-left" style={{ minWidth: 860 }}>
          <thead>
            <tr>
              <th className="border-b border-border px-2.5 py-2 text-[9.5px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Row</th>
              {fields.map((field) => (
                <th
                  key={field.key}
                  className="border-b border-border px-2.5 py-2 text-[9.5px] font-semibold uppercase tracking-[0.13em] text-muted-foreground"
                >
                  {field.label.replace(" (YYYY-MM-DD)", "")}
                </th>
              ))}
              <th className="border-b border-border px-2.5 py-2 text-[9.5px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Status</th>
              <th className="border-b border-border px-2.5 py-2 text-[9.5px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Validation message</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={fields.length + 3} className="px-3 py-6 text-center text-[11.5px] text-muted-foreground">
                  No rows in this category.
                </td>
              </tr>
            ) : null}
            {rows.slice(0, 100).map((row) => (
              <tr key={row.row}>
                <td className="border-b border-border/60 px-2.5 py-1.5 text-[11px] tabular-nums">{row.row}</td>
                {fields.map((field) => (
                  <td key={field.key} className="border-b border-border/60 px-2.5 py-1.5 text-[11px]">
                    {row.values[field.key] || "—"}
                  </td>
                ))}
                <td className="border-b border-border/60 px-2.5 py-1.5">
                  <Chip tone={STATUS_TONE[row.status]}>{row.status}</Chip>
                  {row.issues.length > 0 && (
                    <p className="mt-0.5 text-[10px] leading-snug text-rose-700">{row.issues[0].message}</p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[10px] text-muted-foreground">
        Invalid and duplicate rows are never imported. Reviewing the messages above shows the row, field and reason for each
        rejection.
      </p>
    </div>
  );
}