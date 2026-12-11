"use client";

import { useEffect, useMemo, useState } from "react";
import { Globe } from "lucide-react";
import { getContentRows, type ContentRow } from "@/lib/counsellor-content";
import { LibraryPage } from "./LibraryChrome";
import { LibraryKpiGrid } from "./LibraryKpiGrid";

export function OverseasLibraryView() {
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setRows(getContentRows("overseas"));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      [row.universityName, row.country, row.city, row.careerCluster, row.region].join(" ").toLowerCase().includes(q),
    );
  }, [rows, query]);

  const items = filtered.map((row) => ({
    id: row.id,
    title: row.universityName || "University",
    subtitle: [row.city, row.country].filter(Boolean).join(", ") || "—",
    badge: row.region || row.country || "Overseas",
    mediaKey: row.universityName || row.country || row.id,
    preview: row.careerCluster || row.keyCoursesPrograms,
    meta: [
      { label: "Cluster", value: row.careerCluster },
      { label: "Tuition (USD)", value: row.tuitionFeeUsd },
      { label: "QS rank", value: row.qsWorldRank },
      { label: "English", value: row.englishProficiency },
    ],
    details: [
      { label: "Courses", value: row.keyCoursesPrograms },
      { label: "Intakes", value: row.intakesApplicationWindows },
      { label: "Post-study visa", value: row.postStudyWorkVisa },
      { label: "Note for Indian students", value: row.specialNoteIndianStudents },
      { label: "Website", value: row.collegeWebsite },
    ],
  }));

  return (
    <LibraryPage
      eyebrow="Guidance library"
      title="Overseas College Library"
      description="Overseas college explorer — filter international options and open profiles to support guidance conversations."
      total={rows.length}
      shown={filtered.length}
      search={query}
      onSearch={setQuery}
      searchPlaceholder="Search university, country or cluster…"
    >
      <LibraryKpiGrid items={items} icon={Globe} emptyTitle="No universities found" />
    </LibraryPage>
  );
}
