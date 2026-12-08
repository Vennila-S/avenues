"use client";

import { useEffect, useMemo, useState } from "react";
import { getContentRows, type ContentRow } from "@/lib/counsellor-content";
import { Chip, EmptyRow, LibraryPage, LibraryRecord, Panel } from "./LibraryChrome";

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
      [row.universityName, row.country, row.city, row.careerCluster].join(" ").toLowerCase().includes(q),
    );
  }, [rows, query]);

  const clusters = useMemo(
    () => [...new Set(rows.map((row) => row.careerCluster).filter(Boolean))],
    [rows],
  );

  return (
    <LibraryPage
      eyebrow="Guidance library"
      title="Overseas College Library"
      description="Overseas universities for study-abroad guidance — costs, rankings, visas and intakes."
      total={rows.length}
      shown={filtered.length}
      search={query}
      onSearch={setQuery}
      searchPlaceholder="Search university name, country or city…"
    >
      {clusters.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {clusters.map((name) => (
            <Chip key={name} tone="info">
              {name}
            </Chip>
          ))}
        </div>
      ) : null}

      <Panel eyebrow="Catalogue" title="Universities" description="Same fields as the CMC overseas college library upload.">
        {filtered.length === 0 ? (
          <EmptyRow title="No universities found" description="Try another search." />
        ) : (
          <div className="space-y-3">
            {filtered.map((row) => (
              <LibraryRecord
                key={row.id}
                title={row.universityName || "University"}
                badge={row.country || row.region || "Overseas"}
                meta={row.qsWorldRank ? `QS #${row.qsWorldRank}` : [row.city, row.country].filter(Boolean).join(", ") || "—"}
                preview={[row.annualTuitionUsd, row.totalCostPerYearUsd, row.keyCoursesPrograms]
                  .filter(Boolean)
                  .join(" · ")}
                fields={[
                  { label: "Career cluster", value: row.careerCluster },
                  { label: "Region", value: row.region },
                  { label: "Country", value: row.country },
                  { label: "City", value: row.city },
                  { label: "QS world rank", value: row.qsWorldRank },
                  { label: "Annual tuition (USD)", value: row.annualTuitionUsd },
                  { label: "Total cost / year (USD)", value: row.totalCostPerYearUsd },
                  { label: "Total cost / year (INR)", value: row.totalCostPerYearInr },
                  { label: "Scholarships & aid", value: row.scholarshipsFinancialAid },
                  { label: "Key courses", value: row.keyCoursesPrograms },
                  { label: "Post-study work visa", value: row.postStudyWorkVisa },
                  { label: "English proficiency", value: row.englishProficiency },
                  { label: "Intakes", value: row.intakesApplicationWindows },
                  { label: "Note for Indian students", value: row.specialNoteIndianStudents },
                  { label: "Website", value: row.collegeWebsite },
                ]}
              />
            ))}
          </div>
        )}
      </Panel>
    </LibraryPage>
  );
}
