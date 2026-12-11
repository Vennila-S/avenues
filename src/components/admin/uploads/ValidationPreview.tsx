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
        <div className="avenues-tabs">
          {TABS.map((item) => {
            const count = item.key === "all" ? summary.total : summary[item.key];
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                aria-pressed={active}
                className={cn("avenues-tab", active && "avenues-tab-active")}
              >
                {item.label}
                <span
                  className={cn(
                    "ml-1.5 tabular-nums text-[10.5px]",
                    active ? "font-bold text-white/90" : "font-semibold text-[#B35D2D]",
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

      <div className="overflow-x-auto">
        <table className="avenues-card-table text-left" style={{ minWidth: 860 }}>
          <thead>
            <tr>
              <th>Row</th>
              {fields.map((field) => (
                <th key={field.key}>{field.label.replace(" (YYYY-MM-DD)", "")}</th>
              ))}
              <th>Status</th>
              <th>Validation message</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={fields.length + 3} className="!rounded-xl !border text-center text-muted-foreground">
                  No rows in this category.
                </td>
              </tr>
            ) : null}
            {rows.slice(0, 100).map((row) => (
              <tr key={row.row}>
                <td className="tabular-nums">{row.row}</td>
                {fields.map((field) => (
                  <td key={field.key}>{row.values[field.key] || "—"}</td>
                ))}
                <td>
                  <Chip tone={STATUS_TONE[row.status]}>{row.status}</Chip>
                  {row.issues.length > 0 && (
                    <p className="mt-0.5 text-[10px] leading-snug text-rose-700">{row.issues[0].message}</p>
                  )}
                </td>
                <td className="text-[10.5px] text-muted-foreground">
                  {row.issues?.[0]?.message || (row.status === "valid" ? "Ready to import" : "—")}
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