"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Chip, Detail, EmptyRow, Panel, inputCls } from "@/components/counsellor/ui";
import { cn } from "@/lib/utils";

export function LibraryPage({
  eyebrow,
  title,
  description,
  total,
  shown,
  search,
  onSearch,
  searchPlaceholder,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  total: number;
  shown: number;
  search: string;
  onSearch: (value: string) => void;
  searchPlaceholder: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          <Chip tone="ember" className="tabular-nums">
            {shown} shown · {total} total
          </Chip>
        }
      />

      <div className="relative max-w-xl">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={searchPlaceholder}
          className={cn(inputCls, "pl-8")}
        />
      </div>

      {children}
    </div>
  );
}

export function FieldGrid({
  items,
}: {
  items: Array<{ label: string; value?: string }>;
}) {
  const visible = items.filter((item) => String(item.value || "").trim());
  if (!visible.length) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {visible.map((item) => (
        <Detail key={item.label} label={item.label} value={item.value} />
      ))}
    </div>
  );
}

export function LibraryRecord({
  title,
  badge,
  meta,
  preview,
  fields,
  primaryAction,
}: {
  title: string;
  badge?: string;
  meta?: ReactNode;
  preview?: string;
  fields: Array<{ label: string; value?: string }>;
  primaryAction?: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3.5 transition-colors hover:border-primary/35">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-[14px] font-semibold tracking-tight">{title}</h3>
            {badge ? <Chip tone="ember">{badge}</Chip> : null}
          </div>
          {preview ? (
            <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted-foreground">{preview}</p>
          ) : null}
        </div>
        {meta ? <div className="shrink-0 text-right text-[12px] font-medium text-foreground">{meta}</div> : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        {primaryAction}
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/60 px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground hover:border-primary/40 hover:text-primary"
        >
          {open ? (
            <>
              Less <ChevronUp className="h-3 w-3" />
            </>
          ) : (
            <>
              Details <ChevronDown className="h-3 w-3" />
            </>
          )}
        </button>
      </div>

      {open ? (
        <div className="mt-3 border-t border-border/70 pt-3">
          <FieldGrid items={fields} />
        </div>
      ) : null}
    </div>
  );
}

export { EmptyRow, Panel, Chip };
