"use client";

import { useEffect, useMemo, useState } from "react";
import { Compass } from "lucide-react";
import { getContentRows, type ContentRow } from "@/lib/counsellor-content";
import { LibraryPage } from "./LibraryChrome";
import { LibraryKpiGrid } from "./LibraryKpiGrid";
import { LibraryKpiCard, libraryToneAt } from "@/components/student/LibraryKpiCard";
import { Badge } from "@/components/ui/badge";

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

  const items = filtered.map((row) => ({
    id: row.id,
    title: row.roleName || "Role",
    subtitle: `${row.clusterName || "—"} → ${row.subClusterName || "—"}`,
    badge: row.occupationType || row.clusterName || "Career",
    mediaKey: row.clusterName || row.roleName || row.id,
    preview: row.roleShortDescription || row.roleDescription,
    meta: [
      { label: "RIASEC", value: row.threeRiasecCode },
      {
        label: "Salary",
        value:
          row.salaryMinInr && row.salaryMaxInr
            ? `₹${Number(row.salaryMinInr).toLocaleString("en-IN")}–${Number(row.salaryMaxInr).toLocaleString("en-IN")}`
            : "—",
      },
      { label: "Exams", value: row.commonEntranceExams },
      { label: "Skills", value: row.top5Skills },
    ],
    details: [
      { label: "For you", value: row.forYouDescription },
      { label: "Daily responsibilities", value: row.dailyResponsibilities },
      { label: "Honest truth", value: row.honestTruth },
      { label: "Road map", value: row.roadMap },
      { label: "Certifications", value: row.topExternalCertifications },
      { label: "Description", value: row.roleDescription },
    ],
  }));

  return (
    <LibraryPage
      eyebrow="Libraries · Career Library"
      title="Career Library"
      description="Browse career fields and roles to support counselling conversations — search, open a field, then use details with your caseload."
      total={rows.length}
      shown={filtered.length}
      search={query}
      onSearch={setQuery}
      searchPlaceholder="Search career fields…"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {clusters.slice(0, 8).map(([name, count], index) => (
          <LibraryKpiCard
            key={name}
            className="group"
            tone={libraryToneAt(index)}
            icon={Compass}
            mediaKey={name}
            mediaIndex={index}
            badges={<Badge variant="outline">Cluster</Badge>}
            title={name}
            subtitle={`${count} role${count === 1 ? "" : "s"}`}
          />
        ))}
      </div>

      <LibraryKpiGrid items={items} icon={Compass} emptyTitle="No roles found" emptyDescription="Try another search." />
    </LibraryPage>
  );
}
