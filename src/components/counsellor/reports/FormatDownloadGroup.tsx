"use client";

import { DownloadFormatBar } from "@/components/common/DownloadFormatBar";
import type { ExportFormat } from "@/lib/counsellorReportExports";

type FormatDownloadGroupProps = {
  onDownload: (format: ExportFormat) => void | Promise<void>;
  busyFormat?: ExportFormat | null;
  disabled?: boolean;
  /** Optional per-format label override — kept for API compat; menu uses CSV/Excel/PDF. */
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
  hint,
  className,
  label = "Download",
}: FormatDownloadGroupProps) {
  return (
    <DownloadFormatBar
      className={className}
      buttonLabel={label}
      label={hint}
      disabled={disabled}
      busyKind={busyFormat || ""}
      size="sm"
      onDownload={{
        csv: () => onDownload("csv"),
        excel: () => onDownload("excel"),
        pdf: () => onDownload("pdf"),
      }}
    />
  );
}
