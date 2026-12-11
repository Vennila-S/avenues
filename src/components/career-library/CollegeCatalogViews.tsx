"use client";

import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { getContentRows, type ContentRow } from "@/lib/counsellor-content";
import { libraryVisualFor } from "@/lib/libraryVisuals";
import {
  CatalogDetailCard,
  CatalogDetailShell,
  CatalogHero,
  CatalogCardGrid,
  CatalogMetaGrid,
} from "./LibraryCatalog";

function collegeTitle(row: ContentRow) {
  return row.collegeName || row.universityName || "Institution";
}

type ScopeFilter = "all" | "domestic" | "overseas";

/** Home = all colleges/universities as image cards (Career Library style), not only 2 category tiles. */
export function CollegeCatalogHome({ basePath }: { basePath: string }) {
  const [domestic, setDomestic] = useState<ContentRow[]>([]);
  const [overseas, setOverseas] = useState<ContentRow[]>([]);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<ScopeFilter>("all");

  useEffect(() => {
    setDomestic(getContentRows("college"));
    setOverseas(getContentRows("overseas"));
  }, []);

  const combined = useMemo(() => {
    const d = domestic.map((row) => ({ row, scope: "domestic" as const }));
    const o = overseas.map((row) => ({ row, scope: "overseas" as const }));
    if (scope === "domestic") return d;
    if (scope === "overseas") return o;
    return [...d, ...o];
  }, [domestic, overseas, scope]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return combined;
    return combined.filter(({ row }) =>
      [
        row.collegeName,
        row.universityName,
        row.city,
        row.cityDistrict,
        row.state,
        row.country,
        row.streamsAvailable,
        row.careerCluster,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [combined, query]);

  const chip = (active: boolean) =>
    active
      ? "rounded-full bg-[#94c45f] px-3 py-1.5 text-xs font-semibold text-[#1a365d]"
      : "rounded-full border border-white/35 bg-white/15 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/25";

  return (
    <div className="avenues-cl space-y-6">
      <CatalogHero
        title="College Library"
        description="College directory for counselling conversations — browse India and overseas institutions, then open profiles for guidance."
        search={query}
        onSearch={setQuery}
        searchPlaceholder="Search college, university, city or country…"
        heroKey="college"
        trailing={
          <>
            <button type="button" className={chip(scope === "all")} onClick={() => setScope("all")}>
              All ({domestic.length + overseas.length})
            </button>
            <button type="button" className={chip(scope === "domestic")} onClick={() => setScope("domestic")}>
              India ({domestic.length})
            </button>
            <button type="button" className={chip(scope === "overseas")} onClick={() => setScope("overseas")}>
              Overseas ({overseas.length})
            </button>
          </>
        }
      />

      <CatalogCardGrid
        items={filtered.map(({ row, scope: itemScope }, index) => ({
          id: `${itemScope}:${row.id}`,
          title: collegeTitle(row),
          imageURL: libraryVisualFor(collegeTitle(row), index + (itemScope === "overseas" ? 20 : 0)).image,
          subtitle: itemScope === "domestic" ? row.cityDistrict || row.city || row.state : row.country || row.city,
        }))}
        hrefFor={(item) => {
          const [itemScope, realId] = item.id.split(":");
          return `${basePath}/${itemScope}/${realId}`;
        }}
        emptyLabel="No institutions found"
      />
    </div>
  );
}

export function CollegeCatalogList({
  basePath,
  scope,
  pathMode = "scoped",
  domesticHref,
  overseasHref,
  homeHref,
}: {
  basePath: string;
  scope: "domestic" | "overseas";
  pathMode?: "scoped" | "direct";
  domesticHref?: string;
  overseasHref?: string;
  homeHref?: string;
}) {
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [domesticCount, setDomesticCount] = useState(0);
  const [overseasCount, setOverseasCount] = useState(0);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setRows(getContentRows(scope === "domestic" ? "college" : "overseas"));
    setDomesticCount(getContentRows("college").length);
    setOverseasCount(getContentRows("overseas").length);
  }, [scope]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      [
        row.collegeName,
        row.universityName,
        row.city,
        row.cityDistrict,
        row.state,
        row.country,
        row.streamsAvailable,
        row.careerCluster,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [rows, query]);

  const title = scope === "domestic" ? "India College Library" : "Overseas College Library";
  const description =
    scope === "domestic"
      ? "Browse domestic colleges and universities with streams, exams and rankings."
      : "Browse overseas universities with tuition, ranks and study pathways.";

  const chip = (active: boolean) =>
    active
      ? "rounded-full bg-[#94c45f] px-3 py-1.5 text-xs font-semibold text-[#1a365d]"
      : "rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium hover:border-[#94c45f]";

  const indiaLink = domesticHref || `${basePath}/domestic`;
  const overseasLink = overseasHref || `${basePath}/overseas`;
  const allLink = homeHref || basePath;

  return (
    <div className="avenues-cl space-y-6">
      <CatalogHero
        title={title}
        description={description}
        search={query}
        onSearch={setQuery}
        searchPlaceholder={scope === "domestic" ? "Search college, city or stream…" : "Search university, country or cluster…"}
        heroKey="college"
      />
      <div className="flex flex-wrap gap-2">
        <Link to={indiaLink} className={chip(scope === "domestic")}>
          India ({scope === "domestic" ? filtered.length : domesticCount})
        </Link>
        <Link to={overseasLink} className={chip(scope === "overseas")}>
          Overseas ({scope === "overseas" ? filtered.length : overseasCount})
        </Link>
        <Link to={allLink} className={chip(false)}>
          All libraries
        </Link>
      </div>

      <CatalogCardGrid
        items={filtered.map((row, index) => ({
          id: row.id,
          title: collegeTitle(row),
          imageURL: libraryVisualFor(collegeTitle(row), index + (scope === "overseas" ? 20 : 0)).image,
          subtitle: row.city || row.country || row.state,
        }))}
        hrefFor={(item) =>
          pathMode === "direct" ? `${basePath}/${item.id}` : `${basePath}/${scope}/${item.id}`
        }
        emptyLabel="No institutions found"
      />
    </div>
  );
}

export function CollegeCatalogDetail({
  basePath,
  scope,
  id,
  pathMode = "scoped",
}: {
  basePath: string;
  scope: "domestic" | "overseas";
  id: string;
  pathMode?: "scoped" | "direct";
}) {
  const [row, setRow] = useState<ContentRow | null>(null);

  useEffect(() => {
    const rows = getContentRows(scope === "domestic" ? "college" : "overseas");
    setRow(rows.find((r) => r.id === id) || null);
  }, [scope, id]);

  if (!row) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
        <p className="font-heading text-lg font-semibold">Institution not found</p>
      </div>
    );
  }

  const title = collegeTitle(row);
  const image = libraryVisualFor(title, 2).image;
  const listPath = pathMode === "direct" ? basePath : `${basePath}/${scope}`;

  return (
    <CatalogDetailShell
      backTo={listPath}
      backLabel="Back"
      crumbs={[
        { label: scope === "domestic" ? "India College Library" : "Overseas College Library", to: listPath },
        { label: title },
      ]}
      title={title}
      image={image}
      eyebrow="College Library"
      subtitle={
        scope === "domestic"
          ? [row.cityDistrict || row.city, row.state].filter(Boolean).join(", ")
          : [row.city, row.country].filter(Boolean).join(", ")
      }
    >
      <CatalogDetailCard title="Overview">
        <CatalogMetaGrid
          items={
            scope === "domestic"
              ? [
                  { label: "Type", value: row.collegeType || row.institutionType },
                  { label: "Streams", value: row.streamsAvailable },
                  { label: "Levels", value: row.levelsOffered },
                  { label: "Entrance exams", value: row.acceptedEntranceExams },
                  { label: "NAAC", value: row.naacGrade },
                  { label: "NIRF", value: row.nirfRanking },
                  { label: "Website", value: row.collegeWebsite || row.website },
                ]
              : [
                  { label: "Career cluster", value: row.careerCluster },
                  { label: "Tuition (USD)", value: row.tuitionFeeUsd },
                  { label: "QS rank", value: row.qsWorldRank },
                  { label: "English", value: row.englishProficiency },
                  { label: "Courses", value: row.keyCoursesPrograms },
                  { label: "Intakes", value: row.intakesApplicationWindows },
                  { label: "Post-study visa", value: row.postStudyWorkVisa },
                  { label: "Website", value: row.collegeWebsite },
                ]
          }
        />
      </CatalogDetailCard>
      {row.specialNoteIndianStudents ? (
        <CatalogDetailCard title="Note for Indian students">{row.specialNoteIndianStudents}</CatalogDetailCard>
      ) : null}
    </CatalogDetailShell>
  );
}
