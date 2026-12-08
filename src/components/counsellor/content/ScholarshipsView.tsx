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

export function ScholarshipsView() {
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setRows(getContentRows("scholarship"));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => (row.scholarshipName || "").toLowerCase().includes(q));
  }, [rows, query]);

  return (
    <LibraryPage
      eyebrow="Guidance library"
      title="Scholarships"
      description="Funding opportunities for your caseload. Expand a record for eligibility, documents and due dates."
      total={rows.length}
      shown={filtered.length}
      search={query}
      onSearch={setQuery}
      searchPlaceholder="Search by scholarship name…"
    >
      <Panel
        eyebrow="Catalogue"
        title="Scholarship records"
        description="Same fields as the CMC scholarship upload template."
      >
        {filtered.length === 0 ? (
          <EmptyRow title="No scholarships found" description="Try another search, or ask admin to upload the catalogue." />
        ) : (
          <div className="space-y-3">
            {filtered.map((row) => (
              <LibraryRecord
                key={row.id}
                title={row.scholarshipName || "Untitled"}
                badge={row.meritNeedReservation || "Scholarship"}
                meta={row.amount || "—"}
                preview={row.description}
                primaryAction={
                  row.link ? (
                    <button
                      type="button"
                      onClick={() => openLink(row.link)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1.5 text-[11px] font-medium text-primary-foreground hover:bg-primary/90"
                    >
                      Apply / More details <ExternalLink className="h-3 w-3" />
                    </button>
                  ) : null
                }
                fields={[
                  { label: "Category", value: row.category },
                  { label: "Eligibility", value: row.eligibility },
                  { label: "Gender", value: row.gender },
                  { label: "Chance", value: row.chance },
                  { label: "Due date", value: row.dueDate },
                  { label: "Documents", value: row.documents },
                  { label: "Link", value: row.link },
                  { label: "Description", value: row.description },
                ]}
              />
            ))}
          </div>
        )}
      </Panel>
    </LibraryPage>
  );
}
