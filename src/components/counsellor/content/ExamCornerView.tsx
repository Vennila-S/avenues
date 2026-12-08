"use client";

import { useEffect, useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { getContentRows, type ContentRow } from "@/lib/counsellor-content";
import { EmptyRow, LibraryPage, LibraryRecord, Panel } from "./LibraryChrome";

function openLink(link?: string) {
  const url = link?.trim();
  if (!url) return;
  window.open(url.startsWith("http") ? url : `https://${url}`, "_blank", "noopener,noreferrer");
}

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
      [row.examName, row.stream, row.conductingBody, row.testPurposeSummary].join(" ").toLowerCase().includes(q),
    );
  }, [rows, query]);

  return (
    <LibraryPage
      eyebrow="Guidance library"
      title="Exam Corner"
      description="Entrance exams with schedules, syllabus, fees and action plans for counselling conversations."
      total={rows.length}
      shown={filtered.length}
      search={query}
      onSearch={setQuery}
      searchPlaceholder="Search exams by name, stream, body, or summary…"
    >
      <Panel eyebrow="Catalogue" title="Entrance exams" description="Same fields as the CMC entrance-exam upload template.">
        {filtered.length === 0 ? (
          <EmptyRow title="No exams found" description="Try another search." />
        ) : (
          <div className="space-y-3">
            {filtered.map((row) => (
              <LibraryRecord
                key={row.id}
                title={row.examName || "Untitled exam"}
                badge={row.stream || row.level || row.state || "Entrance exam"}
                meta={row.duration || row.examMode || "—"}
                preview={row.testPurposeSummary}
                primaryAction={
                  row.officialWebsite ? (
                    <button
                      type="button"
                      onClick={() => openLink(row.officialWebsite)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1.5 text-[11px] font-medium text-primary-foreground hover:bg-primary/90"
                    >
                      Official site <ExternalLink className="h-3 w-3" />
                    </button>
                  ) : null
                }
                fields={[
                  { label: "Full form / description", value: row.fullFormDescription },
                  { label: "What it's for", value: row.testPurposeSummary },
                  { label: "Stream", value: row.stream },
                  { label: "Level", value: row.level },
                  { label: "Conducting body", value: row.conductingBody },
                  { label: "State", value: row.state },
                  { label: "Application schedule", value: row.tentativeApplicationSchedule },
                  { label: "Exam schedule", value: row.tentativeExamSchedule },
                  { label: "Exam mode", value: row.examMode },
                  { label: "Duration", value: row.duration },
                  { label: "Syllabus", value: row.syllabus },
                  { label: "Breakdown / pattern", value: row.breakdown },
                  { label: "Marks", value: row.marks },
                  { label: "Minimum eligibility", value: row.minimumEligibilityCriteria },
                  { label: "Application fee (Gen/OBC)", value: row.approxApplicationFeeGenObc },
                  { label: "Tips for cracking the exam", value: row.tipsForCrackingExam },
                  { label: "Suggestion / action plan", value: row.suggestionActionPlan },
                  { label: "Official website", value: row.officialWebsite },
                ]}
              />
            ))}
          </div>
        )}
      </Panel>
    </LibraryPage>
  );
}
