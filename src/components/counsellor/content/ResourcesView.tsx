"use client";

import { useEffect, useState } from "react";
import { ArrowRight, FileBarChart } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Chip } from "@/components/counsellor/ui";
import { getContentRows, type ContentRow } from "@/lib/counsellor-content";

export function ResourcesView() {
  const [rows, setRows] = useState<ContentRow[]>([]);

  useEffect(() => {
    setRows(getContentRows("resource"));
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Guidance library"
        title="Resources"
        description="Research and guides for your practice — career landscape reports for counselling conversations."
        actions={<Chip tone="ember">{rows.length} guides</Chip>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((row) => (
          <article
            key={row.id}
            className="group overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/40"
          >
            <div className="flex aspect-[16/9] items-center justify-center bg-secondary brand-grain">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-primary">
                <FileBarChart className="h-5 w-5" />
              </span>
            </div>
            <div className="px-4 py-3.5">
              {row.category ? <Chip tone="neutral">{row.category}</Chip> : null}
              <h2 className="mt-2 font-heading text-[14px] font-semibold tracking-tight">{row.title}</h2>
              <p className="mt-1.5 line-clamp-3 text-[11.5px] leading-relaxed text-muted-foreground">
                {row.description}
              </p>
              {row.editionLine ? (
                <p className="mt-2 text-[10.5px] font-medium text-foreground/70">{row.editionLine}</p>
              ) : null}
              <p className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-medium text-primary">
                View guide
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
