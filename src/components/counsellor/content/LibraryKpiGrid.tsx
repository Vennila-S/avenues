"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { LibraryKpiCard, LibraryMetaGrid, dash, libraryToneAt } from "@/components/student/LibraryKpiCard";
import { PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { useClientPagination } from "@/hooks/useClientPagination";
import { EmptyRow } from "@/components/counsellor/ui";

export type LibraryKpiItem = {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  mediaKey?: string;
  meta: Array<{ label: string; value?: string | number | null }>;
  preview?: string;
  details?: Array<{ label: string; value?: string | number | null }>;
  action?: ReactNode;
};

export function LibraryKpiGrid({
  items,
  icon,
  emptyTitle = "No records found",
  emptyDescription = "Try another search.",
  pageSize = 12,
}: {
  items: LibraryKpiItem[];
  icon?: any;
  emptyTitle?: string;
  emptyDescription?: string;
  pageSize?: number;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const page = useClientPagination(items, pageSize);

  if (!items.length) {
    return <EmptyRow title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {page.pageItems.map((item, index) => {
          const open = expandedId === item.id;
          return (
            <LibraryKpiCard
              key={item.id}
              className="group"
              tone={libraryToneAt(index)}
              icon={icon}
              mediaKey={item.mediaKey || item.title}
              mediaIndex={index}
              badges={item.badge ? <Badge variant="outline">{item.badge}</Badge> : null}
              title={item.title}
              subtitle={item.subtitle}
              footer={
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    onClick={() => setExpandedId(open ? null : item.id)}
                  >
                    {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    {open ? "Hide details" : "View details"}
                  </button>
                  {item.action}
                </div>
              }
            >
              {item.preview ? <p className="text-xs leading-relaxed text-foreground/70">{item.preview}</p> : null}
              <div className={item.preview ? "mt-3" : undefined}>
                <LibraryMetaGrid items={item.meta} />
              </div>
              {open && item.details?.length ? (
                <div className="mt-3">
                  <LibraryMetaGrid items={item.details.map((d) => ({ label: d.label, value: dash(d.value) }))} />
                </div>
              ) : null}
            </LibraryKpiCard>
          );
        })}
      </div>
      <PaginationBar
        page={page.page}
        pageSize={page.pageSize}
        total={page.total}
        onPageChange={page.setPage}
        onPageSizeChange={page.setPageSize}
      />
    </div>
  );
}
