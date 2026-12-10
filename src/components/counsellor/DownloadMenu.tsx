"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Download, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type DownloadFormat = "csv" | "excel" | "pdf";

type DownloadMenuProps = {
  onDownload: (format: DownloadFormat) => void | Promise<void>;
  disabled?: boolean;
  busy?: DownloadFormat | null;
  label?: string;
  className?: string;
  size?: "sm" | "md";
};

const OPTIONS: { format: DownloadFormat; label: string }[] = [
  { format: "csv", label: "CSV" },
  { format: "excel", label: "Excel" },
  { format: "pdf", label: "PDF" },
];

/** Single Download dropdown — CSV / Excel / PDF only. Same control across counsellor. */
export function DownloadMenu({
  onDownload,
  disabled = false,
  busy = null,
  label = "Download",
  className,
  size = "sm",
}: DownloadMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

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

  const loading = Boolean(busy);
  const compact = size === "sm";

  async function pick(format: DownloadFormat) {
    if (disabled || loading) return;
    setOpen(false);
    await onDownload(format);
  }

  return (
    <div ref={rootRef} className={cn("relative inline-flex", className)}>
      <button
        type="button"
        disabled={disabled || loading}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border border-border bg-card font-medium text-foreground shadow-[var(--surface-shadow-sm)] transition-colors hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-50",
          compact ? "h-7 px-2 text-[11px]" : "h-8 px-2.5 text-[11.5px]",
        )}
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {busy ? `${busy.toUpperCase()}…` : label}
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
          {OPTIONS.map((option) => (
            <button
              key={option.format}
              type="button"
              role="menuitem"
              disabled={disabled || loading}
              onClick={() => pick(option.format)}
              className={cn(
                "flex w-full items-center px-2.5 py-1.5 text-left text-[11.5px] font-medium text-foreground transition-colors hover:bg-secondary/70 disabled:opacity-50",
                busy === option.format && "bg-secondary",
              )}
            >
              {busy === option.format ? (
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
  );
}
