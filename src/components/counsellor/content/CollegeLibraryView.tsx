"use client";

import { useEffect, useMemo, useState } from "react";
import { Landmark } from "lucide-react";
import { getContentRows, type ContentRow } from "@/lib/counsellor-content";
import { LibraryPage } from "./LibraryChrome";
import { LibraryKpiGrid } from "./LibraryKpiGrid";

export function CollegeLibraryView() {
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setRows(getContentRows("college"));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      [row.collegeName, row.city, row.cityDistrict, row.state, row.streamsAvailable].join(" ").toLowerCase().includes(q),
    );
  }, [rows, query]);

  const items = filtered.map((row) => ({
    id: row.id,
    title: row.collegeName || "College",
    subtitle: [row.city || row.cityDistrict, row.state].filter(Boolean).join(", ") || "—",
    badge: row.collegeType || row.institutionType || "College",
    mediaKey: row.collegeName || row.id,
    preview: row.streamsAvailable || row.levelsOffered,
    meta: [
      { label: "Type", value: row.collegeType || row.institutionType },
      { label: "Levels", value: row.levelsOffered },
      { label: "Streams", value: row.streamsAvailable },
      { label: "Exams", value: row.acceptedEntranceExams },
    ],
    details: [
      { label: "NAAC", value: row.naacGrade },
      { label: "NIRF", value: row.nirfRanking },
      { label: "City", value: row.city || row.cityDistrict },
      { label: "State", value: row.state },
      { label: "Website", value: row.collegeWebsite || row.website },
    ],
  }));

  return (
    <LibraryPage
      eyebrow="Guidance library"
      title="College Library"
      description="College directory for counselling conversations — browse institutions, open profiles, and match pathways with students."
      total={rows.length}
      shown={filtered.length}
      search={query}
      onSearch={setQuery}
      searchPlaceholder="Search college, city or stream…"
    >
      <LibraryKpiGrid items={items} icon={Landmark} emptyTitle="No colleges found" />
    </LibraryPage>
  );
}
