"use client";

import { useEffect, useMemo, useState } from "react";
import { ListChecks } from "lucide-react";
import { getContentRows, type ContentRow } from "@/lib/counsellor-content";
import { LibraryPage } from "./LibraryChrome";
import { LibraryKpiGrid } from "./LibraryKpiGrid";

export function ExamCornerView() {
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setRows(getContentRows("entrance"));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      [row.examName, row.stream, row.level, row.conductingBody, row.state].join(" ").toLowerCase().includes(q),
    );
  }, [rows, query]);

  const items = filtered.map((row) => ({
    id: row.id,
    title: row.examName || "Exam",
    subtitle: row.fullFormDescription || row.conductingBody || "—",
    badge: row.level || "Exam",
    mediaKey: row.examName || row.id,
    preview: row.minimumEligibilityCriteria,
    meta: [
      { label: "Stream", value: row.stream },
      { label: "Body", value: row.conductingBody },
      { label: "Mode", value: row.examMode },
      { label: "Duration", value: row.duration },
    ],
    details: [
      { label: "State", value: row.state },
      { label: "Marks", value: row.marks },
      { label: "Fee (Gen/OBC)", value: row.approxApplicationFeeGenObc },
      { label: "Eligibility", value: row.minimumEligibilityCriteria },
      { label: "Tips", value: row.tipsForCrackingExam },
      { label: "Action plan", value: row.suggestionActionPlan },
      { label: "Website", value: row.officialWebsite },
    ],
  }));

  return (
    <LibraryPage
      eyebrow="Guidance library"
      title="Exam Corner"
      description="Entrance exam directory for counsellor guidance — search exams, open a profile, and share requirements with students."
      total={rows.length}
      shown={filtered.length}
      search={query}
      onSearch={setQuery}
      searchPlaceholder="Search exam, stream or conducting body…"
    >
      <LibraryKpiGrid items={items} icon={ListChecks} emptyTitle="No exams found" />
    </LibraryPage>
  );
}
