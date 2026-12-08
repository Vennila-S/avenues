"use client";

import { ArrowUpDown, ChevronLeft, ChevronRight, RotateCcw, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type SelectFilterConfig = {
  key: string;
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
};

export type SortOption = {
  value: string;
  label: string;
};

export function FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search…",
  selects = [],
  dateRange,
  sort,
  onClearAll,
  filteredCount,
  totalCount,
}: {
  searchValue: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  selects?: SelectFilterConfig[];
  dateRange?: {
    from: string;
    to: string;
    onFromChange: (val: string) => void;
    onToChange: (val: string) => void;
    label?: string;
  };
  sort?: {
    value: string;
    dir: "asc" | "desc";
    options: SortOption[];
    onChange: (value: string) => void;
    onToggleDir: () => void;
  };
  onClearAll: () => void;
  filteredCount: number;
  totalCount: number;
}) {
  const activeChips: Array<{ key: string; text: string; onClear: () => void }> = [];
  if (searchValue.trim()) {
    activeChips.push({
      key: "search",
      text: `Search: "${searchValue.trim()}"`,
      onClear: () => onSearchChange(""),
    });
  }
  selects.forEach((s) => {
    if (s.value && s.value !== "all" && s.value !== "All") {
      const found = s.options.find((o) => o.value === s.value);
      activeChips.push({
        key: s.key,
        text: `${s.label}: ${found?.label || s.value}`,
        onClear: () => s.onChange("all"),
      });
    }
  });
  if (dateRange?.from) {
    activeChips.push({
      key: "date-from",
      text: `From: ${dateRange.from}`,
      onClear: () => dateRange.onFromChange(""),
    });
  }
  if (dateRange?.to) {
    activeChips.push({
      key: "date-to",
      text: `To: ${dateRange.to}`,
      onClear: () => dateRange.onToChange(""),
    });
  }

  return (
    <div className="avenues-surface-soft space-y-3 p-3.5 sm:p-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-9 bg-card pl-8 text-xs"
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        {selects.map((sel) => (
          <select
            key={sel.key}
            aria-label={sel.label}
            value={sel.value}
            onChange={(e) => sel.onChange(e.target.value)}
            className="h-9 rounded-xl border border-input/90 bg-card px-2.5 text-xs shadow-[var(--surface-shadow-sm)] transition-[border-color,box-shadow] duration-200 focus:outline-none focus:ring-2 focus:ring-ring/25"
          >
            <option value="all">All {sel.label.toLowerCase()}</option>
            {sel.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ))}

        {dateRange && (
          <div className="flex items-center gap-1.5 sm:col-span-2 lg:col-span-2">
            <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
              {dateRange.label || "Date:"}
            </span>
            <Input
              aria-label="Start date"
              type="date"
              value={dateRange.from}
              onChange={(e) => dateRange.onFromChange(e.target.value)}
              className="h-9 bg-background text-xs"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              aria-label="End date"
              type="date"
              value={dateRange.to}
              onChange={(e) => dateRange.onToChange(e.target.value)}
              className="h-9 bg-background text-xs"
            />
          </div>
        )}

        {sort && (
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Sort by"
              value={sort.value}
              onChange={(e) => sort.onChange(e.target.value)}
            className="h-9 flex-1 rounded-xl border border-input/90 bg-card px-2.5 text-xs shadow-[var(--surface-shadow-sm)] transition-[border-color,box-shadow] duration-200 focus:outline-none focus:ring-2 focus:ring-ring/25"
          >
              {sort.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Sort: {opt.label}
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={sort.onToggleDir}
              title={`Direction: ${sort.dir === "asc" ? "Ascending" : "Descending"}`}
              className="h-9 px-2.5 text-xs"
            >
              <ArrowUpDown className="mr-1 h-3.5 w-3.5" />
              {sort.dir === "asc" ? "Asc" : "Desc"}
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-medium text-muted-foreground">
            Showing <strong className="text-foreground">{filteredCount}</strong> of{" "}
            <strong className="text-foreground">{totalCount}</strong> records
          </span>
          {activeChips.map((chip) => (
            <Badge key={chip.key} variant="secondary" className="gap-1 pr-1 text-[11px] font-normal">
              {chip.text}
              <button
                type="button"
                aria-label={`Remove ${chip.text}`}
                onClick={chip.onClear}
                className="rounded-full p-0.5 hover:bg-background"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>

        {activeChips.length > 0 && (
          <Button type="button" size="sm" variant="ghost" onClick={onClearAll} className="h-7 px-2 text-xs">
            <RotateCcw className="mr-1 h-3 w-3" /> Clear all filters
          </Button>
        )}
      </div>
    </div>
  );
}

export function PaginationBar({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(total, safePage * pageSize);

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3 text-xs text-muted-foreground">
      <span>
        {total === 0 ? "0 records" : `${start}–${end} of ${total} records`}
      </span>
      <div className="flex items-center gap-2">
        {onPageSizeChange && (
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            className="h-8 rounded-lg border border-input/90 bg-card px-2 text-xs text-foreground shadow-[var(--surface-shadow-sm)]"
          >
            {[8, 15, 25, 50].map((n) => (
              <option key={n} value={n}>
                {n} / page
              </option>
            ))}
          </select>
        )}
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 px-2"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <span className="px-2 font-medium text-foreground">
            Page {safePage} of {totalPages}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 px-2"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
