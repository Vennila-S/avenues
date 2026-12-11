"use client";

import { useMemo, useState } from "react";
import { listCareerClusters } from "@/lib/careerLibraryHierarchy";
import { CareerFieldCard } from "./CareerFieldCard";
import { CatalogHero } from "./LibraryCatalog";

export function CareerLibraryHome({ basePath }: { basePath: string }) {
  const [query, setQuery] = useState("");
  const clusters = listCareerClusters();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clusters;
    return clusters.filter((c) => c.clusterName.toLowerCase().includes(q) || c.description.toLowerCase().includes(q));
  }, [clusters, query]);

  return (
    <div className="avenues-cl space-y-6">
      <CatalogHero
        title="Career Library"
        description="Browse career fields and roles to support counselling conversations — search, open a field, then use details with your caseload."
        search={query}
        onSearch={setQuery}
        searchPlaceholder="Search career fields…"
        heroKey="career"
      />

      <p className="text-sm text-muted-foreground">
        Showing <span className="font-semibold text-[#1a365d]">{filtered.length}</span> career fields
      </p>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-4">
        {filtered.map((cluster, index) => (
          <CareerFieldCard
            key={cluster.id}
            title={cluster.clusterName}
            image={cluster.clusterImageURL}
            to={`${basePath}/${cluster.id}`}
            index={index}
          />
        ))}
      </div>

      {!filtered.length ? (
        <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No career fields found matching &quot;{query}&quot;
        </p>
      ) : null}
    </div>
  );
}
