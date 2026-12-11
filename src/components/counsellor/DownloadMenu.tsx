"use client";

import { DownloadFormatBar, type DownloadFormatKind } from "@/components/common/DownloadFormatBar";

export type DownloadFormat = DownloadFormatKind;

type DownloadMenuProps = {
  onDownload: (format: DownloadFormat) => void | Promise<void>;
  disabled?: boolean;
  busy?: DownloadFormat | null;
  label?: string;
  className?: string;
  size?: "sm" | "md";
};

/** Single Download dropdown — CSV / Excel / PDF. Shared with Admin / Client via DownloadFormatBar. */
export function DownloadMenu({
  onDownload,
  disabled = false,
  busy = null,
  label = "Download",
  className,
  size = "sm",
}: DownloadMenuProps) {
  return (
    <DownloadFormatBar
      className={className}
      buttonLabel={label}
      disabled={disabled}
      busyKind={busy || ""}
      size={size === "md" ? "default" : "sm"}
      onDownload={{
        csv: () => onDownload("csv"),
        excel: () => onDownload("excel"),
        pdf: () => onDownload("pdf"),
      }}
    />
  );
}
