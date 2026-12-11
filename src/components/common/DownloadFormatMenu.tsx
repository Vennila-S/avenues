"use client";

import { DownloadFormatBar, type DownloadFormatKind } from "@/components/common/DownloadFormatBar";

type Format = DownloadFormatKind;

/** Alias for pages that pass `(format) => …` — same Download dropdown as DownloadFormatBar. */
export function DownloadFormatMenu({
  onDownload,
  label = "Download",
  disabled = false,
  className,
  size = "sm",
}: {
  onDownload: (format: Format) => void | Promise<void>;
  label?: string;
  disabled?: boolean;
  className?: string;
  /** Kept for call-site compat; maps to DownloadFormatBar size. */
  size?: "default" | "sm" | "lg" | "icon";
  variant?: string;
}) {
  return (
    <DownloadFormatBar
      className={className}
      buttonLabel={label}
      disabled={disabled}
      size={size === "default" || size === "lg" ? "default" : "sm"}
      onDownload={{
        csv: () => onDownload("csv"),
        excel: () => onDownload("excel"),
        pdf: () => onDownload("pdf"),
      }}
    />
  );
}
