"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Banknote,
  BookMarked,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  Globe,
  Landmark,
  ListChecks,
  MapPin,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { useStudent } from "@/components/student/StudentProvider";
import { LibraryKpiCard, LibraryMetaGrid, dash, libraryToneAt } from "@/components/student/LibraryKpiCard";
import { PageHeader } from "@/components/common/PageHeader";
import { PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useClientPagination } from "@/hooks/useClientPagination";
import { getContentRows, type ContentRow } from "@/lib/counsellor-content";

const RIASEC_LETTER_MAP: Record<string, string> = {
  R: "Realistic",
  I: "Investigative",
  A: "Artistic",
  S: "Social",
  E: "Enterprising",
  C: "Conventional",
};

function mapCareerRow(row: ContentRow) {
  const code = String(row.threeRiasecCode || "I").trim().toUpperCase();
  const riasec = RIASEC_LETTER_MAP[code[0]] || row.riasec || "Investigative";
  const minSal = Number(row.salaryMinInr);
  const maxSal = Number(row.salaryMaxInr);
  const salaryRange =
    minSal && maxSal
      ? `₹${(minSal / 100000).toFixed(1)}L – ₹${(maxSal / 100000).toFixed(1)}L / yr`
      : dash(row.salaryMinInr);
  return {
    id: row.id,
    title: dash(row.roleName || row.clusterName),
    cluster: dash(row.clusterName),
    subCluster: dash(row.subClusterName),
    riasec,
    stream: dash(row.occupationType),
    tier: row.occupationType === "Future" ? "Future" : row.occupationType === "Traditional" ? "Traditional" : "New Age",
    demand: row.threeRiasecCode ? `RIASEC ${row.threeRiasecCode}` : "—",
    salaryRange,
    summary: dash(row.roleShortDescription || row.roleDescription || row.forYouDescription),
    subjects: row.top5Skills
      ? String(row.top5Skills).split(/[·,;]+/).map((s) => s.trim()).filter(Boolean)
      : [],
    entranceExams: row.commonEntranceExams
      ? String(row.commonEntranceExams).split(/[·,;]+/).map((s) => s.trim()).filter(Boolean)
      : [],
    roadmap: dash(row.roadMap),
  };
}

function EmptyLibrary({ message }: { message: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center text-sm text-muted-foreground">
      {message}
    </p>
  );
}

export function StudentCareersView() {
  const { assessments, logCareerHistory, search: globalSearch } = useStudent();
  const [careerRows, setCareerRows] = useState<ContentRow[]>([]);
  const [collegeRows, setCollegeRows] = useState<ContentRow[]>([]);
  const [query, setQuery] = useState("");
  const [riasecFilter, setRiasecFilter] = useState("All");
  const [tierFilter, setTierFilter] = useState("All");
  const [streamFilter, setStreamFilter] = useState("All");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    setCareerRows(getContentRows("career"));
    setCollegeRows(getContentRows("college"));
  }, []);

  const primaryInterest = assessments[0]?.interest_primary;

  const coursesList = useMemo(() => {
    const out: Array<{ title: string; stream: string; colleges: string[]; exams: string }> = [];
    collegeRows.forEach((col) => {
      const levels = String(col.levelsOffered || col.streamsAvailable || "UG Programme")
        .split(/[,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const streams = String(col.streamsAvailable || "All").split(/[,;]+/).map((s) => s.trim());
      levels.forEach((lvl) => {
        const title = `${lvl} (${streams[0] || "Multidisciplinary"})`;
        const colName = col.collegeName || "Institution";
        const existing = out.find((item) => item.title === title);
        if (existing) {
          if (!existing.colleges.includes(colName)) existing.colleges.push(colName);
        } else {
          out.push({
            title,
            stream: streams[0] || "All",
            colleges: [colName],
            exams: dash(col.acceptedEntranceExams),
          });
        }
      });
    });
    return out;
  }, [collegeRows]);

  const mergedCareers = useMemo(() => careerRows.map(mapCareerRow), [careerRows]);

  const effectiveQuery = (query || globalSearch).trim().toLowerCase();
  const filtered = mergedCareers.filter((c) => {
    const textMatch =
      !effectiveQuery ||
      `${c.title} ${c.cluster} ${c.subCluster} ${c.summary} ${c.stream} ${c.subjects.join(" ")}`.toLowerCase().includes(effectiveQuery);
    const riasecMatch = riasecFilter === "All" || c.riasec === riasecFilter;
    const tierMatch = tierFilter === "All" || c.tier === tierFilter;
    const streamMatch = streamFilter === "All" || c.stream.toLowerCase().includes(streamFilter.toLowerCase());
    return textMatch && riasecMatch && tierMatch && streamMatch;
  });

  const careersPage = useClientPagination(filtered, 12);
  const coursesFiltered = coursesList.filter(
    (c) => !effectiveQuery || `${c.title} ${c.stream} ${c.colleges.join(" ")}`.toLowerCase().includes(effectiveQuery),
  );
  const coursesPage = useClientPagination(coursesFiltered, 12);

  function toggleSave(id: string, title: string, cluster: string) {
    const exists = savedIds.includes(id);
    setSavedIds((prev) => (exists ? prev.filter((item) => item !== id) : [...prev, id]));
    if (!exists) {
      logCareerHistory({ item_type: "Career", title, cluster, action: "Shortlisted from Career Library" });
    }
    toast.success(exists ? `Removed ${title} from shortlist` : `Shortlisted ${title}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore · Career Library"
        title="Career Library"
        description="Explore diverse career paths and discover opportunities that align with your passions and skills."
      />

      <Tabs defaultValue="careers" className="space-y-4">
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="careers">Career fields ({filtered.length})</TabsTrigger>
          <TabsTrigger value="courses">Course explorer ({coursesFiltered.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="careers" className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search career fields…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select
              aria-label="Filter by RIASEC interest"
              value={riasecFilter}
              onChange={(e) => setRiasecFilter(e.target.value)}
              className="h-10 rounded-md border border-input bg-card px-3 text-sm"
            >
              <option value="All">All RIASEC interests</option>
              {["Investigative", "Social", "Artistic", "Enterprising", "Realistic", "Conventional"].map((r) => (
                <option key={r} value={r}>
                  {r} {r === primaryInterest ? "(Your top match)" : ""}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by career tier"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="h-10 rounded-md border border-input bg-card px-3 text-sm"
            >
              <option value="All">All role eras</option>
              <option value="Traditional">Traditional</option>
              <option value="New Age">New Age</option>
              <option value="Future">Future</option>
            </select>
            <select
              aria-label="Filter by stream"
              value={streamFilter}
              onChange={(e) => setStreamFilter(e.target.value)}
              className="h-10 rounded-md border border-input bg-card px-3 text-sm"
            >
              <option value="All">All occupation types</option>
              {["Traditional", "New Age", "Future"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <EmptyLibrary message="No career roles found. Ask Super Admin to upload the career library." />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {careersPage.pageItems.map((career, index) => {
                  const isMatch = primaryInterest && career.riasec === primaryInterest;
                  const saved = savedIds.includes(career.id);
                  const open = expandedId === career.id;
                  return (
                    <LibraryKpiCard
                      key={career.id}
                      className="group"
                      tone={libraryToneAt(index)}
                      icon={Compass}
                      mediaKey={career.cluster}
                      mediaIndex={index}
                      badges={
                        <>
                          <Badge variant="outline">{career.riasec}</Badge>
                          <Badge variant="secondary">{career.tier}</Badge>
                          {isMatch ? <Badge>Top profile match</Badge> : null}
                        </>
                      }
                      title={career.title}
                      subtitle={
                        <span className="leading-relaxed">
                          <span className="font-medium text-foreground/80">{career.cluster}</span>
                          <span className="mx-1.5 text-muted-foreground">→</span>
                          <span>{career.subCluster}</span>
                          <span className="mx-1.5 text-muted-foreground">→</span>
                          <span className="font-medium text-foreground/80">{career.title}</span>
                        </span>
                      }
                      footer={
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                            onClick={() => setExpandedId(open ? null : career.id)}
                          >
                            {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                            {open ? "Hide details" : "View pathway"}
                          </button>
                          <Button
                            size="sm"
                            variant={saved ? "default" : "outline"}
                            onClick={() => toggleSave(career.id, career.title, career.cluster)}
                          >
                            {saved ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Bookmark className="mr-1.5 h-3.5 w-3.5" />}
                            {saved ? "Shortlisted" : "Shortlist"}
                          </Button>
                        </div>
                      }
                    >
                      <p className="text-xs leading-relaxed text-foreground/70">{career.summary}</p>
                      <div className="mt-3">
                        <LibraryMetaGrid
                          items={[
                            { label: "Indicative salary", value: career.salaryRange },
                            { label: "Demand / code", value: career.demand },
                            {
                              label: "Key entrance exams",
                              value: career.entranceExams.length ? career.entranceExams.join(" · ") : "—",
                            },
                            {
                              label: "Core skills",
                              value: career.subjects.length ? career.subjects.slice(0, 4).join(" · ") : "—",
                            },
                          ]}
                        />
                      </div>
                      {open ? (
                        <p className="mt-3 rounded-xl border border-border/50 bg-card/70 p-3 text-xs leading-relaxed text-muted-foreground">
                          <span className="font-semibold text-foreground">Roadmap: </span>
                          {career.roadmap}
                        </p>
                      ) : null}
                    </LibraryKpiCard>
                  );
                })}
              </div>
              <PaginationBar
                page={careersPage.page}
                pageSize={careersPage.pageSize}
                total={careersPage.total}
                onPageChange={careersPage.setPage}
                onPageSizeChange={careersPage.setPageSize}
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="courses" className="space-y-4">
          {coursesFiltered.length === 0 ? (
            <EmptyLibrary message="No courses derived from the college library yet." />
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {coursesPage.pageItems.map((course, index) => (
                  <LibraryKpiCard
                    key={course.title}
                    className="group"
                    tone={libraryToneAt(index + 2)}
                    icon={Landmark}
                    mediaKey={course.stream}
                    mediaIndex={index}
                    badges={<Badge variant="outline">{course.stream} stream</Badge>}
                    title={course.title}
                    footer={
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          logCareerHistory({
                            item_type: "Course",
                            title: course.title,
                            cluster: course.stream,
                            action: "Saved course from Course Explorer",
                          });
                          toast.success(`Saved ${course.title} to your plan`);
                        }}
                      >
                        <Bookmark className="mr-1.5 h-3.5 w-3.5" /> Save course to plan
                      </Button>
                    }
                  >
                    <LibraryMetaGrid
                      items={[
                        { label: "Institutions", value: course.colleges.join(", ") },
                        { label: "Accepted exams", value: course.exams },
                      ]}
                    />
                  </LibraryKpiCard>
                ))}
              </div>
              <PaginationBar
                page={coursesPage.page}
                pageSize={coursesPage.pageSize}
                total={coursesPage.total}
                onPageChange={coursesPage.setPage}
                onPageSizeChange={coursesPage.setPageSize}
              />
            </>
          )}
        </TabsContent>

      </Tabs>
    </div>
  );
}

export function StudentCollegesView() {
  const { search: globalSearch } = useStudent();
  const [domesticRows, setDomesticRows] = useState<ContentRow[]>([]);
  const [overseasRows, setOverseasRows] = useState<ContentRow[]>([]);
  const [tab, setTab] = useState<"domestic" | "overseas">("domestic");
  const [query, setQuery] = useState("");
  const [streamFilter, setStreamFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    setDomesticRows(getContentRows("college"));
    setOverseasRows(getContentRows("overseas"));
  }, []);

  const effectiveQuery = (query || globalSearch).trim().toLowerCase();
  const filteredDomestic = domesticRows.filter((col) => {
    const textOk =
      !effectiveQuery ||
      `${col.collegeName || ""} ${col.cityDistrict || ""} ${col.state || ""} ${col.streamsAvailable || ""} ${col.acceptedEntranceExams || ""}`
        .toLowerCase()
        .includes(effectiveQuery);
    const streamOk = streamFilter === "All" || String(col.streamsAvailable || "").toLowerCase().includes(streamFilter.toLowerCase());
    const typeOk = typeFilter === "All" || String(col.institutionType || "") === typeFilter;
    return textOk && streamOk && typeOk;
  });

  const filteredOverseas = overseasRows.filter((ov) => {
    return (
      !effectiveQuery ||
      `${ov.universityName || ""} ${ov.country || ""} ${ov.city || ""} ${ov.careerCluster || ""} ${ov.keyCoursesPrograms || ""}`
        .toLowerCase()
        .includes(effectiveQuery)
    );
  });

  const domesticPage = useClientPagination(filteredDomestic, 12);
  const overseasPage = useClientPagination(filteredOverseas, 12);
  const instTypes = [...new Set(domesticRows.map((d) => d.institutionType).filter(Boolean))];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore · Domestic & overseas college library"
        title="Colleges, universities & overseas institutions"
        description="CMC-style college library: domestic institutions plus overseas universities with tuition, ranks and PSW pathways."
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as "domestic" | "overseas")} className="space-y-4">
        <TabsList>
          <TabsTrigger value="domestic" className="gap-1.5">
            <Landmark className="h-3.5 w-3.5" /> Domestic colleges ({filteredDomestic.length})
          </TabsTrigger>
          <TabsTrigger value="overseas" className="gap-1.5">
            <Globe className="h-3.5 w-3.5" /> Overseas universities ({filteredOverseas.length})
          </TabsTrigger>
        </TabsList>

        <div className="flex flex-wrap gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search college, university, course, city or country…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {tab === "domestic" && (
            <>
              <select
                aria-label="Filter by stream"
                value={streamFilter}
                onChange={(e) => setStreamFilter(e.target.value)}
                className="h-10 rounded-md border border-input bg-card px-3 text-sm"
              >
                <option value="All">All streams</option>
                {["Science", "Arts", "Commerce", "Engineering", "Vocational"].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by institution type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-10 rounded-md border border-input bg-card px-3 text-sm"
              >
                <option value="All">All institution types</option>
                {instTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <TabsContent value="domestic" className="space-y-4">
          {filteredDomestic.length === 0 ? (
            <EmptyLibrary message="No domestic colleges available yet." />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {domesticPage.pageItems.map((col, index) => {
                  const open = expandedId === col.id;
                  return (
                    <LibraryKpiCard
                      key={col.id}
                      className="group"
                      tone={libraryToneAt(index)}
                      icon={Landmark}
                      mediaKey={col.collegeName || col.cityDistrict || col.id}
                      mediaIndex={index}
                      badges={<Badge variant="outline">{dash(col.institutionType)}</Badge>}
                      title={
                        <>
                          {dash(col.collegeName)}
                          {col.abbreviation && col.abbreviation !== "—" ? ` (${col.abbreviation})` : ""}
                        </>
                      }
                      subtitle={
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {dash(col.cityDistrict)}, {dash(col.state)}
                        </span>
                      }
                      footer={
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                          onClick={() => setExpandedId(open ? null : col.id)}
                        >
                          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          {open ? "Hide details" : "More details"}
                        </button>
                      }
                    >
                      <LibraryMetaGrid
                        items={[
                          { label: "NAAC", value: col.naacGrade },
                          { label: "NIRF", value: col.nirfRanking },
                          { label: "Accepted entrance", value: col.acceptedEntranceExams },
                          { label: "Average tuition", value: col.averageTuitionFees },
                        ]}
                      />
                      {open ? (
                        <div className="mt-3 space-y-2">
                          <LibraryMetaGrid
                            items={[
                              { label: "Levels", value: col.levelsOffered },
                              { label: "Streams", value: col.streamsAvailable },
                              { label: "Placement", value: col.overallPlacement },
                              { label: "Facilities", value: col.keyFacilities },
                            ]}
                          />
                          {col.officialWebsite ? (
                            <a
                              href={col.officialWebsite}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                            >
                              Official website <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : null}
                        </div>
                      ) : null}
                    </LibraryKpiCard>
                  );
                })}
              </div>
              <PaginationBar
                page={domesticPage.page}
                pageSize={domesticPage.pageSize}
                total={domesticPage.total}
                onPageChange={domesticPage.setPage}
                onPageSizeChange={domesticPage.setPageSize}
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="overseas" className="space-y-4">
          {filteredOverseas.length === 0 ? (
            <EmptyLibrary message="No overseas universities uploaded yet." />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {overseasPage.pageItems.map((ov, index) => (
                  <LibraryKpiCard
                    key={ov.id}
                    className="group"
                    tone={libraryToneAt(index + 1)}
                    icon={Globe}
                    mediaKey={ov.universityName || ov.country || ov.id}
                    mediaIndex={index}
                    badges={
                      <>
                        <Badge variant="outline">{dash(ov.region)}</Badge>
                        {ov.qsWorldRank && ov.qsWorldRank !== "—" ? (
                          <Badge variant="secondary">QS #{ov.qsWorldRank}</Badge>
                        ) : null}
                      </>
                    }
                    title={dash(ov.universityName)}
                    subtitle={
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {dash(ov.city)}, {dash(ov.country)} · {dash(ov.careerCluster)}
                      </span>
                    }
                    footer={
                      ov.collegeWebsite ? (
                        <a
                          href={ov.collegeWebsite}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          University website <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground">Website —</span>
                      )
                    }
                  >
                    <LibraryMetaGrid
                      items={[
                        { label: "Key courses", value: ov.keyCoursesPrograms },
                        { label: "Tuition / cost", value: ov.annualTuitionUsd || ov.totalCostPerYearInr },
                        { label: "English", value: ov.englishProficiency },
                        { label: "Post-study work", value: ov.postStudyWorkVisa },
                      ]}
                    />
                  </LibraryKpiCard>
                ))}
              </div>
              <PaginationBar
                page={overseasPage.page}
                pageSize={overseasPage.pageSize}
                total={overseasPage.total}
                onPageChange={overseasPage.setPage}
                onPageSizeChange={overseasPage.setPageSize}
              />
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function StudentExamsView() {
  const { search: globalSearch } = useStudent();
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("All");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    setRows(getContentRows("entrance"));
  }, []);

  const effectiveQuery = (query || globalSearch).trim().toLowerCase();
  const filtered = rows.filter((ex) => {
    const textOk =
      !effectiveQuery ||
      `${ex.examName || ""} ${ex.fullFormDescription || ""} ${ex.stream || ""} ${ex.conductingBody || ""}`
        .toLowerCase()
        .includes(effectiveQuery);
    const levelOk = level === "All" || String(ex.level || "").toLowerCase().includes(level.toLowerCase());
    return textOk && levelOk;
  });

  const pageState = useClientPagination(filtered, 12);
  const levels = [...new Set(rows.map((r) => r.level).filter(Boolean))];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore · Entrance exams"
        title="Entrance examinations directory"
        description="CMC-style exam corner: eligibility, pattern, fees and windows — empty fields show as —."
      />

      <div className="flex flex-wrap gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search exam name, stream or conducting body…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter by exam level"
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="All">All levels</option>
          {levels.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyLibrary message="No entrance exams uploaded yet." />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pageState.pageItems.map((ex, index) => {
              const open = expandedId === ex.id;
              return (
                <LibraryKpiCard
                  key={ex.id}
                  className="group"
                  tone={libraryToneAt(index)}
                  icon={ListChecks}
                  mediaKey={ex.examName || ex.id}
                  mediaIndex={index}
                  badges={
                    <>
                      <Badge>{dash(ex.level)}</Badge>
                      <Badge variant="outline">{dash(ex.state)}</Badge>
                    </>
                  }
                  title={dash(ex.examName)}
                  subtitle={dash(ex.fullFormDescription)}
                  footer={
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        onClick={() => setExpandedId(open ? null : ex.id)}
                      >
                        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        {open ? "Collapse" : "Expand"}
                      </button>
                      {ex.officialWebsite ? (
                        <a
                          href={ex.officialWebsite}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          Official portal <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>
                  }
                >
                  <LibraryMetaGrid
                    items={[
                      { label: "Application window", value: ex.tentativeApplicationSchedule },
                      { label: "Exam window", value: ex.tentativeExamSchedule },
                      { label: "Mode", value: ex.examMode },
                      { label: "App fee", value: ex.approxApplicationFeeGenObc },
                    ]}
                  />
                  {open ? (
                    <div className="mt-3 space-y-2">
                      <LibraryMetaGrid
                        items={[
                          { label: "Conducting body", value: ex.conductingBody },
                          { label: "Stream", value: ex.stream },
                          { label: "Eligibility", value: ex.minimumEligibilityCriteria },
                          { label: "Duration", value: ex.duration },
                          { label: "Pattern", value: ex.breakdown },
                          { label: "Marks", value: ex.marks },
                          { label: "Syllabus", value: ex.syllabus },
                          { label: "Purpose", value: ex.testPurposeSummary },
                        ]}
                      />
                      <p className="rounded-xl border border-border/50 bg-card/70 p-3 text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground">Tips: </span>
                        {dash(ex.tipsForCrackingExam)}
                      </p>
                    </div>
                  ) : null}
                </LibraryKpiCard>
              );
            })}
          </div>
          <PaginationBar
            page={pageState.page}
            pageSize={pageState.pageSize}
            total={pageState.total}
            onPageChange={pageState.setPage}
            onPageSizeChange={pageState.setPageSize}
          />
        </div>
      )}
    </div>
  );
}

export function StudentScholarshipsView() {
  const { search: globalSearch } = useStudent();
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [category, setCategory] = useState("All");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    setRows(getContentRows("scholarship"));
  }, []);

  const effectiveQuery = (query || globalSearch).trim().toLowerCase();
  const filtered = rows.filter((s) => {
    const textOk =
      !effectiveQuery ||
      `${s.scholarshipName || ""} ${s.description || ""} ${s.eligibility || ""}`.toLowerCase().includes(effectiveQuery);
    const typeOk = typeFilter === "All" || s.meritNeedReservation === typeFilter;
    const catOk = category === "All" || s.category === category;
    return textOk && typeOk && catOk;
  });

  const pageState = useClientPagination(filtered, 12);
  const types = [...new Set(rows.map((s) => s.meritNeedReservation).filter(Boolean))];
  const cats = [...new Set(rows.map((s) => s.category).filter(Boolean))];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore · Financial aid"
        title="Scholarships & student support"
        description="CMC-style scholarship cards: amount, eligibility and documents — missing fields show as —."
      />

      <div className="flex flex-wrap gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search scholarship or eligibility…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter by type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="All">All basis</option>
          {types.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by scholarship category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="All">All categories</option>
          {cats.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyLibrary message="No scholarships uploaded yet." />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pageState.pageItems.map((s, index) => {
              const open = expandedId === s.id;
              return (
                <LibraryKpiCard
                  key={s.id}
                  className="group"
                  tone={libraryToneAt(index + 3)}
                  icon={Banknote}
                  mediaKey={s.scholarshipName || s.id}
                  mediaIndex={index}
                  badges={
                    <>
                      <Badge>{dash(s.meritNeedReservation)}</Badge>
                      <Badge variant="outline">{dash(s.category)}</Badge>
                    </>
                  }
                  title={dash(s.scholarshipName)}
                  subtitle={dash(s.description)}
                  footer={
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        onClick={() => setExpandedId(open ? null : s.id)}
                      >
                        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        {open ? "Collapse" : "Expand"}
                      </button>
                      {s.link ? (
                        <a
                          href={s.link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          Apply / portal <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>
                  }
                >
                  <p className="font-heading text-lg font-semibold text-foreground">{dash(s.amount)}</p>
                  <div className="mt-3">
                    <LibraryMetaGrid
                      items={[
                        { label: "Due date", value: s.dueDate },
                        { label: "Gender", value: s.gender },
                        { label: "Chance", value: s.chance },
                        { label: "Eligibility", value: s.eligibility },
                      ]}
                    />
                  </div>
                  {open ? (
                    <p className="mt-3 rounded-xl border border-border/50 bg-card/70 p-3 text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">Documents: </span>
                      {dash(s.documents)}
                    </p>
                  ) : null}
                </LibraryKpiCard>
              );
            })}
          </div>
          <PaginationBar
            page={pageState.page}
            pageSize={pageState.pageSize}
            total={pageState.total}
            onPageChange={pageState.setPage}
            onPageSizeChange={pageState.setPageSize}
          />
        </div>
      )}
    </div>
  );
}

export function StudentResourcesView() {
  const { search: globalSearch } = useStudent();
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");

  useEffect(() => {
    setRows(getContentRows("resource"));
  }, []);

  const effectiveQuery = (query || globalSearch).trim().toLowerCase();
  const filtered = rows.filter((r) => {
    const textOk =
      !effectiveQuery ||
      `${r.title || ""} ${r.description || ""} ${r.category || ""}`.toLowerCase().includes(effectiveQuery);
    const catOk = cat === "All" || r.category === cat;
    return textOk && catOk;
  });

  const pageState = useClientPagination(filtered, 12);
  const cats = [...new Set(rows.map((r) => r.category).filter(Boolean))];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore · Resources"
        title="Guides & career resources"
        description="Landscape reports and prep guides — same catalogue structure as CMC partner Resources."
      />

      <div className="flex flex-wrap gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search guides and resources…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select
          aria-label="Filter by resource category"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="All">All categories</option>
          {cats.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyLibrary message="No resources uploaded yet." />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pageState.pageItems.map((res, index) => (
              <LibraryKpiCard
                key={res.id}
                className="group"
                tone={libraryToneAt(index)}
                icon={BookMarked}
                mediaKey={res.title || res.id}
                mediaIndex={index}
                badges={<Badge variant="outline">{dash(res.category)}</Badge>}
                title={dash(res.title)}
                subtitle={dash(res.editionLine)}
              >
                <p className="text-xs leading-relaxed text-foreground/70">{dash(res.description)}</p>
              </LibraryKpiCard>
            ))}
          </div>
          <PaginationBar
            page={pageState.page}
            pageSize={pageState.pageSize}
            total={pageState.total}
            onPageChange={pageState.setPage}
            onPageSizeChange={pageState.setPageSize}
          />
        </div>
      )}
    </div>
  );
}
