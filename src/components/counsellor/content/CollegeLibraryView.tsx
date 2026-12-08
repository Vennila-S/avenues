"use client";

import { useEffect, useMemo, useState } from "react";
import { getContentRows, type ContentRow } from "@/lib/counsellor-content";
import { Chip, EmptyRow, LibraryPage, LibraryRecord, Panel } from "./LibraryChrome";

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
      [row.collegeName, row.state, row.cityDistrict, row.streamsAvailable].join(" ").toLowerCase().includes(q),
    );
  }, [rows, query]);

  return (
    <LibraryPage
      eyebrow="Guidance library"
      title="College Library"
      description="College details for pathway and admissions guidance across your authorised institutions."
      total={rows.length}
      shown={filtered.length}
      search={query}
      onSearch={setQuery}
      searchPlaceholder="Search colleges by name, city, or stream…"
    >
      <div className="flex flex-wrap gap-1.5">
        {["All", "National", "Tier 1", "Tier 2", "Tier 3"].map((tier, index) => (
          <Chip key={tier} tone={index === 0 ? "ember" : "neutral"}>
            {tier}
          </Chip>
        ))}
      </div>

      <Panel eyebrow="Catalogue" title="College records" description="Same fields as the CMC college-details upload.">
        {filtered.length === 0 ? (
          <EmptyRow title="No colleges found" description="Try another search." />
        ) : (
          <div className="space-y-3">
            {filtered.map((row) => (
              <LibraryRecord
                key={row.id}
                title={row.collegeName || "College"}
                badge={row.institutionType || row.naacGrade || "College"}
                meta={[row.cityDistrict, row.state].filter(Boolean).join(", ") || "—"}
                preview={[row.streamsAvailable, row.nirfRanking, row.averageTuitionFees].filter(Boolean).join(" · ")}
                fields={[
                  { label: "Abbreviation", value: row.abbreviation },
                  { label: "Year established", value: row.yearEstablished },
                  { label: "NAAC", value: row.naacGrade },
                  { label: "NIRF", value: row.nirfRanking },
                  { label: "Streams", value: row.streamsAvailable },
                  { label: "Levels", value: row.levelsOffered },
                  { label: "Entrance exams", value: row.acceptedEntranceExams },
                  { label: "Average tuition", value: row.averageTuitionFees },
                  { label: "Placement", value: row.overallPlacement },
                  { label: "Highest CTC", value: row.highestCtc },
                  { label: "Average CTC", value: row.averageCtc },
                  { label: "Top recruiters", value: row.topRecruiters },
                  { label: "Key facilities", value: row.keyFacilities },
                  { label: "Website", value: row.officialWebsite },
                ]}
              />
            ))}
          </div>
        )}
      </Panel>
    </LibraryPage>
  );
}
