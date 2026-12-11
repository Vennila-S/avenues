"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Download, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type DownloadFormatKind = "csv" | "excel" | "pdf";

type FormatHandlers = {
  excel?: () => void | Promise<void>;
  csv?: () => void | Promise<void>;
  pdf?: () => void | Promise<void>;
};

type FormatFlags = {
  excel?: boolean;
  csv?: boolean;
  pdf?: boolean;
};

const OPTIONS: { kind: DownloadFormatKind; label: string }[] = [
  { kind: "csv", label: "CSV" },
  { kind: "excel", label: "Excel" },
  { kind: "pdf", label: "PDF" },
];

/**
 * Shared Download dropdown (CSV / Excel / PDF) — use this everywhere exports are offered.
 * Replaces the old three coloured pill buttons.
 */
export function DownloadFormatBar({
  label,
  buttonLabel = "Download",
  onDownload,
  enabled = { excel: true, csv: true, pdf: true },
  busyKind = "",
  disabled = false,
  className,
  size = "default",
  menuAlign = "right",
}: {
  /** Optional report name shown beside the control */
  label?: string;
  /** Trigger button text */
  buttonLabel?: string;
  onDownload: FormatHandlers;
  enabled?: FormatFlags;
  busyKind?: DownloadFormatKind | "";
  disabled?: boolean;
  className?: string;
  size?: "default" | "sm";
  menuAlign?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const loading = Boolean(busyKind);

  const visible = OPTIONS.filter(
    (item) => enabled[item.kind] !== false && typeof onDownload[item.kind] === "function",
  );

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

  if (visible.length === 0) return null;

  async function pick(kind: DownloadFormatKind) {
    if (disabled || loading) return;
    setOpen(false);
    await onDownload[kind]?.();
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
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border border-border bg-card font-medium text-foreground shadow-[var(--surface-shadow-sm)] transition-colors hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-50",
            size === "sm" ? "h-7 px-2 text-[11px]" : "h-8 px-2.5 text-[11.5px]",
          )}
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {busyKind ? `${busyKind.toUpperCase()}…` : buttonLabel}
          <ChevronDown
            className={cn("h-3 w-3 text-muted-foreground transition-transform", open && "rotate-180")}
            aria-hidden="true"
          />
        </button>

        {open && (
          <div
            role="menu"
            className={cn(
              "absolute top-[calc(100%+4px)] z-40 min-w-[7.5rem] overflow-hidden rounded-md border border-border bg-card py-0.5 shadow-[var(--surface-shadow-md)]",
              menuAlign === "left" ? "left-0" : "right-0",
            )}
          >
            {visible.map((option) => (
              <button
                key={option.kind}
                type="button"
                role="menuitem"
                disabled={disabled || loading}
                onClick={() => pick(option.kind)}
                className={cn(
                  "flex w-full items-center px-2.5 py-1.5 text-left text-[11.5px] font-medium text-foreground transition-colors hover:bg-secondary/70 disabled:opacity-50",
                  busyKind === option.kind && "bg-secondary",
                )}
              >
                {busyKind === option.kind ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    {option.label}
                  </span>
                ) : (
                  option.label
                )}
              </button>
            ))}
          </div>
        )}
      </div>
      {label ? <span className="text-[11px] font-medium text-muted-foreground">{label}</span> : null}
    </div>
  );
}
