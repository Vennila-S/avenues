"use client";

import { useEffect, useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { getContentRows, type ContentRow, type CounsellorContentKind } from "@/lib/counsellor-content";
import { libraryVisualFor } from "@/lib/libraryVisuals";
import {
  CatalogCardGrid,
  CatalogDetailCard,
  CatalogDetailShell,
  CatalogHero,
  CatalogMetaGrid,
} from "./LibraryCatalog";

type FlatKind = "entrance" | "scholarship" | "resource";

const COPY: Record<
  FlatKind,
  { title: string; description: string; searchPlaceholder: string; eyebrow: string; empty: string }
> = {
  entrance: {
    title: "Entrance Exams",
    description: "Entrance exam directory for counsellor guidance — search exams, open a profile, and share requirements with students.",
    searchPlaceholder: "Search exam, stream or conducting body…",
    eyebrow: "Exam Corner",
    empty: "No entrance exams found",
  },
  scholarship: {
    title: "Scholarships",
    description: "Scholarship directory for your caseload — search opportunities, open eligibility details, and guide students to fits.",
    searchPlaceholder: "Search scholarship or eligibility…",
    eyebrow: "Financial Aid",
    empty: "No scholarships found",
  },
  resource: {
    title: "Resources",
    description: "Career landscape guides and prep resources — browse and open materials you can use in sessions with students.",
    searchPlaceholder: "Search guides and resources…",
    eyebrow: "Resources",
    empty: "No resources found",
  },
};

function titleOf(kind: FlatKind, row: ContentRow) {
  if (kind === "entrance") return row.examName || "Exam";
  if (kind === "scholarship") return row.scholarshipName || "Scholarship";
  return row.title || "Resource";
}

function searchText(kind: FlatKind, row: ContentRow) {
  if (kind === "entrance") {
    return [row.examName, row.fullFormDescription, row.stream, row.conductingBody, row.level, row.state].join(" ");
  }
  if (kind === "scholarship") {
    return [row.scholarshipName, row.description, row.eligibility, row.category, row.meritNeedReservation].join(" ");
  }
  return [row.title, row.description, row.category, row.editionLine].join(" ");
}

export function FlatCatalogHome({
  kind,
  basePath,
}: {
  kind: FlatKind;
  basePath: string;
}) {
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [query, setQuery] = useState("");
  const copy = COPY[kind];

  useEffect(() => {
    setRows(getContentRows(kind as CounsellorContentKind));
  }, [kind]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => searchText(kind, row).toLowerCase().includes(q));
  }, [rows, query, kind]);

  return (
    <div className="avenues-cl space-y-6">
      <CatalogHero
        title={copy.title}
        description={copy.description}
        search={query}
        onSearch={setQuery}
        searchPlaceholder={copy.searchPlaceholder}
        heroKey={kind === "entrance" ? "entrance" : kind === "scholarship" ? "scholarship" : "resource"}
      />
      <CatalogCardGrid
        items={filtered.map((row) => ({
          id: row.id,
          title: titleOf(kind, row),
          imageKey: titleOf(kind, row),
        }))}
        hrefFor={(item) => `${basePath}/${item.id}`}
        emptyLabel={copy.empty}
      />
    </div>
  );
}

export function FlatCatalogDetail({
  kind,
  basePath,
  id,
}: {
  kind: FlatKind;
  basePath: string;
  id: string;
}) {
  const [row, setRow] = useState<ContentRow | null>(null);
  const copy = COPY[kind];

  useEffect(() => {
    const rows = getContentRows(kind as CounsellorContentKind);
    setRow(rows.find((r) => r.id === id) || null);
  }, [kind, id]);

  if (!row) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
        <p className="font-heading text-lg font-semibold">Record not found</p>
      </div>
    );
  }

  const title = titleOf(kind, row);
  const image = libraryVisualFor(title, 3).image;

  return (
    <CatalogDetailShell
      backTo={basePath}
      backLabel={`Back to ${copy.title}`}
      crumbs={[{ label: copy.title, to: basePath }, { label: title }]}
      title={title}
      image={image}
      eyebrow={copy.eyebrow}
      subtitle={
        kind === "entrance"
          ? row.fullFormDescription || row.conductingBody
          : kind === "scholarship"
            ? row.description
            : row.editionLine || row.category
      }
    >
      {kind === "entrance" ? (
        <>
          <CatalogDetailCard title="Exam profile">
            <CatalogMetaGrid
              items={[
                { label: "Level", value: row.level },
                { label: "Stream", value: row.stream },
                { label: "Conducting body", value: row.conductingBody },
                { label: "State", value: row.state },
                { label: "Mode", value: row.examMode },
                { label: "Duration", value: row.duration },
                { label: "Marks", value: row.marks },
                { label: "Application fee", value: row.approxApplicationFeeGenObc },
                { label: "Eligibility", value: row.minimumEligibilityCriteria },
                { label: "Website", value: row.officialWebsite },
              ]}
            />
          </CatalogDetailCard>
          {row.tipsForCrackingExam ? <CatalogDetailCard title="Tips">{row.tipsForCrackingExam}</CatalogDetailCard> : null}
          {row.suggestionActionPlan ? (
            <CatalogDetailCard title="Action plan">{row.suggestionActionPlan}</CatalogDetailCard>
          ) : null}
        </>
      ) : null}

      {kind === "scholarship" ? (
        <>
          <CatalogDetailCard title="Scholarship profile">
            <CatalogMetaGrid
              items={[
                { label: "Amount", value: row.amount },
                { label: "Basis", value: row.meritNeedReservation },
                { label: "Category", value: row.category },
                { label: "Gender", value: row.gender },
                { label: "Chance", value: row.chance },
                { label: "Due date", value: row.dueDate },
                { label: "Eligibility", value: row.eligibility },
                { label: "Documents", value: row.documents },
              ]}
            />
          </CatalogDetailCard>
          {row.description ? <CatalogDetailCard title="About">{row.description}</CatalogDetailCard> : null}
          {row.link ? (
            <CatalogDetailCard title="Apply">
              <a
                href={row.link.startsWith("http") ? row.link : `https://${row.link}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#1a365d] hover:underline"
              >
                Open official link <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </CatalogDetailCard>
          ) : null}
        </>
      ) : null}

      {kind === "resource" ? (
        <>
          <CatalogDetailCard title="Guide overview">
            <CatalogMetaGrid
              items={[
                { label: "Category", value: row.category },
                { label: "Edition", value: row.editionLine },
                { label: "Slug", value: row.slug },
              ]}
            />
          </CatalogDetailCard>
          {row.description ? <CatalogDetailCard title="Summary">{row.description}</CatalogDetailCard> : null}
        </>
      ) : null}
    </CatalogDetailShell>
  );
}
