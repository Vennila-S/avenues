"use client";

import { useEffect, useMemo, useState } from "react";
import { Banknote, ExternalLink } from "lucide-react";
import { getContentRows, type ContentRow } from "@/lib/counsellor-content";
import { LibraryPage } from "./LibraryChrome";
import { LibraryKpiGrid } from "./LibraryKpiGrid";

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
    return rows.filter((row) =>
      [row.scholarshipName, row.category, row.meritNeedReservation, row.eligibility].join(" ").toLowerCase().includes(q),
    );
  }, [rows, query]);

  const items = filtered.map((row) => ({
    id: row.id,
    title: row.scholarshipName || "Scholarship",
    subtitle: row.description || "—",
    badge: row.meritNeedReservation || "Scholarship",
    mediaKey: row.scholarshipName || row.id,
    preview: row.eligibility,
    meta: [
      { label: "Amount", value: row.amount },
      { label: "Category", value: row.category },
      { label: "Due date", value: row.dueDate },
      { label: "Chance", value: row.chance },
    ],
    details: [
      { label: "Gender", value: row.gender },
      { label: "Eligibility", value: row.eligibility },
      { label: "Documents", value: row.documents },
      { label: "Link", value: row.link },
      { label: "Description", value: row.description },
    ],
    action: row.link ? (
      <button
        type="button"
        onClick={() => openLink(row.link)}
        className="inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1.5 text-[11px] font-medium text-primary-foreground hover:bg-primary/90"
      >
        Apply <ExternalLink className="h-3 w-3" />
      </button>
    ) : null,
  }));

  return (
    <LibraryPage
      eyebrow="Guidance library"
      title="Scholarships"
      description="Scholarship directory for your caseload — search opportunities, open eligibility details, and guide students to fits."
      total={rows.length}
      shown={filtered.length}
      search={query}
      onSearch={setQuery}
      searchPlaceholder="Search by scholarship name…"
    >
      <LibraryKpiGrid items={items} icon={Banknote} emptyTitle="No scholarships found" />
    </LibraryPage>
  );
}
