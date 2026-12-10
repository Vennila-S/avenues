"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Download, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ExportFormat } from "@/lib/counsellorReportExports";

const FORMAT_OPTIONS: Array<{ format: ExportFormat; label: string }> = [
  { format: "excel", label: "Excel" },
  { format: "csv", label: "CSV" },
  { format: "pdf", label: "PDF" },
];

type FormatDownloadGroupProps = {
  onDownload: (format: ExportFormat) => void | Promise<void>;
  busyFormat?: ExportFormat | null;
  disabled?: boolean;
  /** Optional per-format label override (e.g. PDF ZIP). */
  labelFor?: (format: ExportFormat, defaultLabel: string) => string;
  hint?: string;
  className?: string;
  /** Trigger button label */
  label?: string;
};

/** Single Download group button — Excel / CSV / PDF in one dropdown. */
export function FormatDownloadGroup({
  onDownload,
  busyFormat = null,
  disabled = false,
  labelFor,
  hint,
  className,
  label = "Download",
}: FormatDownloadGroupProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const loading = Boolean(busyFormat);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function pick(format: ExportFormat) {
    if (disabled || loading) return;
    setOpen(false);
    await onDownload(format);
  }

  return (
    <div className={cn("inline-flex flex-wrap items-center gap-2", className)}>
      <div ref={rootRef} className="relative inline-flex">
        <button
          type="button"
          disabled={disabled || loading}
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-haspopup="menu"
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-card px-2 text-[11px] font-medium text-foreground shadow-[var(--surface-shadow-sm)] transition-colors hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {busyFormat ? `${busyFormat.toUpperCase()}…` : label}
          <ChevronDown
            className={cn("h-3 w-3 text-muted-foreground transition-transform", open && "rotate-180")}
            aria-hidden="true"
          />
        </button>

        {open && (
          <div
            role="menu"
            className="absolute right-0 top-[calc(100%+4px)] z-40 min-w-[7.5rem] overflow-hidden rounded-md border border-border bg-card py-0.5 shadow-[var(--surface-shadow-md)]"
          >
            {FORMAT_OPTIONS.map((option) => {
              const optionLabel = labelFor?.(option.format, option.label) ?? option.label;
              return (
                <button
                  key={option.format}
                  type="button"
                  role="menuitem"
                  disabled={disabled || loading}
                  onClick={() => pick(option.format)}
                  className={cn(
                    "flex w-full items-center px-2.5 py-1.5 text-left text-[11.5px] font-medium text-foreground transition-colors hover:bg-secondary/70 disabled:opacity-50",
                    busyFormat === option.format && "bg-secondary",
                  )}
                >
                  {busyFormat === option.format ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      {optionLabel}
                    </span>
                  ) : (
                    optionLabel
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {hint ? <span className="text-[10.5px] tabular-nums text-muted-foreground">{hint}</span> : null}
    </div>
  );
}
