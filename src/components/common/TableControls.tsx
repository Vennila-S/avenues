"use client";

import { useState } from "react";
import { ArrowUpDown, ChevronLeft, ChevronRight, Filter, RotateCcw, Search, X } from "lucide-react";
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

export type DatePresetKey =
  | "all"
  | "today"
  | "yesterday"
  | "this_week"
  | "this_month"
  | "prev_month"
  | "this_quarter"
  | "this_year"
  | "prev_year"
  | "custom";

export function computeDatePresetRange(preset: DatePresetKey): { from: string; to: string } {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const y = now.getFullYear();
  const m = now.getMonth();

  if (preset === "all") return { from: "", to: "" };
  if (preset === "today") {
    const t = fmt(now);
    return { from: t, to: t };
  }
  if (preset === "yesterday") {
    const d = new Date(now);
    d.setDate(d.getDate() - 1);
    const s = fmt(d);
    return { from: s, to: s };
  }
  if (preset === "this_week") {
    const day = now.getDay();
    const diff = day === 0 ? 6 : day - 1;
    const start = new Date(now);
    start.setDate(now.getDate() - diff);
    return { from: fmt(start), to: fmt(now) };
  }
  if (preset === "this_month") {
    return { from: fmt(new Date(y, m, 1)), to: fmt(new Date(y, m + 1, 0)) };
  }
  if (preset === "prev_month") {
    return { from: fmt(new Date(y, m - 1, 1)), to: fmt(new Date(y, m, 0)) };
  }
  if (preset === "this_quarter") {
    const qStart = Math.floor(m / 3) * 3;
    return { from: fmt(new Date(y, qStart, 1)), to: fmt(new Date(y, qStart + 3, 0)) };
  }
  if (preset === "this_year") {
    return { from: `${y}-01-01`, to: `${y}-12-31` };
  }
  if (preset === "prev_year") {
    return { from: `${y - 1}-01-01`, to: `${y - 1}-12-31` };
  }
  return { from: "", to: "" };
}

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
  const [preset, setPreset] = useState<DatePresetKey>("all");
  const [mobileExpanded, setMobileExpanded] = useState(false);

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
      onClear: () => {
        setPreset("all");
        dateRange.onFromChange("");
      },
    });
  }
  if (dateRange?.to) {
    activeChips.push({
      key: "date-to",
      text: `To: ${dateRange.to}`,
      onClear: () => {
        setPreset("all");
        dateRange.onToChange("");
      },
    });
  }

  function applyPreset(next: DatePresetKey) {
    setPreset(next);
    if (!dateRange || next === "custom") return;
    const range = computeDatePresetRange(next);
    dateRange.onFromChange(range.from);
    dateRange.onToChange(range.to);
  }

  return (
    <div className="space-y-3 rounded-xl border border-border bg-secondary/20 p-3.5">
      <div className="flex flex-wrap items-center gap-2 sm:hidden">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-9 bg-background pl-8 text-xs"
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        <Button type="button" size="sm" variant="outline" onClick={() => setMobileExpanded((v) => !v)} className="h-9">
          <Filter className="mr-1.5 h-3.5 w-3.5" />
          Filters {activeChips.length > 0 ? `(${activeChips.length})` : ""}
        </Button>
      </div>

      <div className={`${mobileExpanded ? "grid" : "hidden sm:grid"} gap-2 sm:grid-cols-2 lg:grid-cols-4`}>
        <div className="relative hidden sm:block sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-9 bg-background pl-8 text-xs"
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
            className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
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
          <>
            <select
              aria-label="Date preset"
              value={preset}
              onChange={(e) => applyPreset(e.target.value as DatePresetKey)}
              className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
            >
              <option value="all">{dateRange.label || "Date"}: All dates</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="this_week">This week</option>
              <option value="this_month">This month</option>
              <option value="prev_month">Previous month</option>
              <option value="this_quarter">This quarter</option>
              <option value="this_year">This year</option>
              <option value="prev_year">Previous year</option>
              <option value="custom">Custom date range</option>
            </select>

            {(preset === "custom" || dateRange.from || dateRange.to) && (
              <div className="flex items-center gap-1.5 sm:col-span-2 lg:col-span-2">
                <Input
                  aria-label="Start date"
                  type="date"
                  value={dateRange.from}
                  onChange={(e) => {
                    setPreset("custom");
                    dateRange.onFromChange(e.target.value);
                  }}
                  className="h-9 bg-background text-xs"
                />
                <span className="text-xs text-muted-foreground">to</span>
                <Input
                  aria-label="End date"
                  type="date"
                  value={dateRange.to}
                  onChange={(e) => {
                    setPreset("custom");
                    dateRange.onToChange(e.target.value);
                  }}
                  className="h-9 bg-background text-xs"
                />
              </div>
            )}
          </>
        )}

        {sort && (
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Sort by"
              value={sort.value}
              onChange={(e) => sort.onChange(e.target.value)}
              className="h-9 flex-1 rounded-md border border-input bg-background px-2.5 text-xs"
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
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setPreset("all");
              onClearAll();
            }}
            className="h-7 px-2 text-xs"
          >
            <RotateCcw className="mr-1 h-3 w-3" /> Clear all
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

  const pageNumbers: number[] = [];
  for (let i = Math.max(1, safePage - 2); i <= Math.min(totalPages, safePage + 2); i++) {
    pageNumbers.push(i);
  }

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3 text-xs text-muted-foreground">
      <span>
        {total === 0 ? "0 records" : `${start}–${end} of ${total} records`}
      </span>
      <div className="flex flex-wrap items-center gap-2">
        {onPageSizeChange && (
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground"
          >
            {[10, 25, 50, 100].map((n) => (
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
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          {pageNumbers.map((num) => (
            <Button
              key={num}
              type="button"
              size="sm"
              variant={num === safePage ? "default" : "outline"}
              className="h-8 min-w-8 px-2 text-xs"
              onClick={() => onPageChange(num)}
            >
              {num}
            </Button>
          ))}
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 px-2"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            aria-label="Next page"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
