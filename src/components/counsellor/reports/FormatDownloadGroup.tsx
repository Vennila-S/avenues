"use client";

import { Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ExportFormat } from "@/lib/counsellorReportExports";

const FORMAT_BUTTONS: Array<{
  format: ExportFormat;
  label: string;
  icon: typeof FileSpreadsheet;
}> = [
  { format: "excel", label: "Excel", icon: FileSpreadsheet },
  { format: "csv", label: "CSV", icon: Download },
  { format: "pdf", label: "PDF", icon: FileText },
];

type FormatDownloadGroupProps = {
  onDownload: (format: ExportFormat) => void | Promise<void>;
  busyFormat?: ExportFormat | null;
  disabled?: boolean;
  /** Optional per-format label override (e.g. PDF ZIP). */
  labelFor?: (format: ExportFormat, defaultLabel: string) => string;
  hint?: string;
  className?: string;
};

/** Shared Excel / CSV / PDF button group used at the top of report tabs. */
export function FormatDownloadGroup({
  onDownload,
  busyFormat = null,
  disabled = false,
  labelFor,
  hint,
  className,
}: FormatDownloadGroupProps) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {FORMAT_BUTTONS.map((button) => {
        const Icon = button.icon;
        const busy = busyFormat === button.format;
        const label = labelFor?.(button.format, button.label) ?? button.label;
        return (
          <button
            key={button.format}
            type="button"
            disabled={Boolean(busyFormat) || disabled}
            onClick={() => onDownload(button.format)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[11.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
              button.format === "excel"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900 hover:border-emerald-400"
                : button.format === "csv"
                  ? "border-sky-200 bg-sky-50 text-sky-900 hover:border-sky-400"
                  : "border-violet-200 bg-violet-50 text-violet-900 hover:border-violet-400",
            )}
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {busy ? "Preparing…" : label}
          </button>
        );
      })}
      {hint ? <span className="text-[10.5px] tabular-nums text-muted-foreground">{hint}</span> : null}
    </div>
  );
}
