"use client";

import { useEffect, useMemo, useState } from "react";
import { BookMarked } from "lucide-react";
import { getContentRows, type ContentRow } from "@/lib/counsellor-content";
import { LibraryPage } from "./LibraryChrome";
import { LibraryKpiGrid } from "./LibraryKpiGrid";

export function ResourcesView() {
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setRows(getContentRows("resource"));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      [row.title, row.description, row.category, row.editionLine].join(" ").toLowerCase().includes(q),
    );
  }, [rows, query]);

  const items = filtered.map((row) => ({
    id: row.id,
    title: row.title || "Resource",
    subtitle: row.editionLine || "—",
    badge: row.category || "Resource",
    mediaKey: row.title || row.id,
    preview: row.description,
    meta: [
      { label: "Category", value: row.category },
      { label: "Edition", value: row.editionLine },
      { label: "Slug", value: row.slug },
    ],
    details: [{ label: "Description", value: row.description }],
  }));

  return (
    <LibraryPage
      eyebrow="Guidance library"
      title="Resources"
      description="Career landscape guides and prep resources — browse and open materials you can use in sessions with students."
      total={rows.length}
      shown={filtered.length}
      search={query}
      onSearch={setQuery}
      searchPlaceholder="Search guides and resources…"
    >
      <LibraryKpiGrid items={items} icon={BookMarked} emptyTitle="No resources found" />
    </LibraryPage>
  );
}