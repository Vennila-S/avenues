"use client";

import { Link } from "@/lib/router";
import { cn } from "@/lib/utils";
import type { CareerCluster } from "@/lib/careerLibraryHierarchy";

export function CareerSidebar({
  clusters,
  activeId,
  basePath,
}: {
  clusters: CareerCluster[];
  activeId?: string;
  basePath: string;
}) {
  return (
    <aside className="rounded-xl border border-border bg-card p-3 sm:p-4">
      <p className="px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Career Fields</p>
      <nav className="mt-2 max-h-[28rem] space-y-0.5 overflow-y-auto avenues-scroll">
        {clusters.map((cluster) => {
          const active = cluster.id === activeId;
          return (
            <Link
              key={cluster.id}
              to={`${basePath}/${cluster.id}`}
              className={cn(
                "block rounded-lg px-2.5 py-2 text-[12.5px] font-medium transition-colors",
                active
                  ? "bg-[#94c45f] text-[#1a365d]"
                  : "text-foreground/80 hover:bg-[#1a365d]/8 hover:text-[#1a365d]",
              )}
            >
              {cluster.clusterName}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
