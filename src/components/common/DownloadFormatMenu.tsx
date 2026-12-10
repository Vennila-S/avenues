"use client";

import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type Format = "pdf" | "excel" | "csv";

export function DownloadFormatMenu({
  onDownload,
  label = "Download",
  disabled = false,
  className,
  size = "sm",
  variant = "outline",
}: {
  onDownload: (format: Format) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
  size?: "default" | "sm" | "lg" | "icon";
  variant?: "default" | "outline" | "secondary" | "ghost" | "destructive" | "link";
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant={variant} size={size} disabled={disabled} className={cn(className)}>
          <Download className="mr-1.5 h-3.5 w-3.5" />
          {label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={() => onDownload("pdf")}>
          <FileText className="mr-2 h-3.5 w-3.5" />
          PDF
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onDownload("excel")}>
          <FileSpreadsheet className="mr-2 h-3.5 w-3.5" />
          Excel
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onDownload("csv")}>
          <Download className="mr-2 h-3.5 w-3.5" />
          CSV
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
