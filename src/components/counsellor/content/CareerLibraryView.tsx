"use client";

import { useEffect, useMemo, useState } from "react";
import { getContentRows, type ContentRow } from "@/lib/counsellor-content";
import { EmptyRow, LibraryPage, LibraryRecord, Panel } from "./LibraryChrome";

export function CareerLibraryView() {
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setRows(getContentRows("career"));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      [row.clusterName, row.subClusterName, row.roleName, row.roleShortDescription].join(" ").toLowerCase().includes(q),
    );
  }, [rows, query]);

  const clusters = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((row) => {
      const key = row.clusterName || "Other";
      map.set(key, (map.get(key) || 0) + 1);
    });
    return [...map.entries()];
  }, [filtered]);

  return (
    <LibraryPage
      eyebrow="Guidance library"
      title="Career Library"
      description="Career clusters and occupational roles for pathway conversations with students."
      total={rows.length}
      shown={filtered.length}
      search={query}
      onSearch={setQuery}
      searchPlaceholder="Search career fields or roles…"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {clusters.map(([name, count]) => (
          <div key={name} className="rounded-xl border border-border bg-card px-4 py-3.5">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Cluster</p>
            <p className="mt-1.5 font-heading text-[14px] font-semibold tracking-tight">{name}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {count} role{count === 1 ? "" : "s"}
            </p>
          </div>
        ))}
      </div>

      <Panel eyebrow="Roles" title="Occupational roles" description="Expand a role for salary, roadmap, skills and entrance exams.">
        {filtered.length === 0 ? (
          <EmptyRow title="No roles found" description="Try another search." />
        ) : (
          <div className="space-y-3">
            {filtered.map((row) => (
              <LibraryRecord
                key={row.id}
                title={row.roleName || "Role"}
                badge={row.clusterName || row.occupationType || "Career"}
                meta={
                  row.salaryMinInr && row.salaryMaxInr
                    ? `₹${Number(row.salaryMinInr).toLocaleString("en-IN")}–${Number(row.salaryMaxInr).toLocaleString("en-IN")}`
                    : row.subClusterName || "—"
                }
                preview={row.roleShortDescription || row.roleDescription}
                fields={[
                  { label: "Cluster", value: row.clusterName },
                  { label: "Sub-cluster", value: row.subClusterName },
                  { label: "Occupation type", value: row.occupationType },
                  { label: "RIASEC", value: row.threeRiasecCode },
                  { label: "Role vibe", value: row.roleVibe },
                  { label: "For you", value: row.forYouDescription },
                  { label: "Daily responsibilities", value: row.dailyResponsibilities },
                  { label: "Honest truth", value: row.honestTruth },
                  { label: "Road map", value: row.roadMap },
                  { label: "Common entrance exams", value: row.commonEntranceExams },
                  { label: "Certifications", value: row.topExternalCertifications },
                  { label: "Top skills", value: row.top5Skills },
                  { label: "Description", value: row.roleDescription },
                ]}
              />
            ))}
          </div>
        )}
      </Panel>
    </LibraryPage>
  );
}
