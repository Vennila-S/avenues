"use client";

import { useEffect, useMemo, useState } from "react";
import { Banknote, BookOpen, Bookmark, Check, Compass, Download, ExternalLink, Globe, History, Landmark, ListChecks, MapPin, Search } from "lucide-react";
import { toast } from "sonner";
import { useStudent } from "@/components/student/StudentProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf } from "@/lib/reportExports";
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
      : row.salaryMinInr || "Varies by role";
  return {
    id: row.id,
    title: row.roleName || row.clusterName || "Career role",
    cluster: row.clusterName || row.subClusterName || "Career Cluster",
    riasec,
    stream: row.occupationType || "All Streams",
    tier: row.occupationType === "Future" ? "Future" : row.occupationType === "Traditional" ? "Traditional" : "New Age",
    demand: row.threeRiasecCode ? `RIASEC ${row.threeRiasecCode}` : "Growing",
    salaryRange,
    summary: row.roleShortDescription || row.roleDescription || row.forYouDescription || "",
    subjects: row.top5Skills
      ? String(row.top5Skills).split(/[·,;]+/).map((s) => s.trim()).filter(Boolean)
      : ["Core skills"],
    entranceExams: row.commonEntranceExams
      ? String(row.commonEntranceExams).split(/[·,;]+/).map((s) => s.trim()).filter(Boolean)
      : ["CUET / Merit"],
  };
}

export function StudentCareersView() {
  const { assessments, careerHistory, logCareerHistory, search: globalSearch } = useStudent();
  const [careerRows, setCareerRows] = useState<ContentRow[]>([]);
  const [collegeRows, setCollegeRows] = useState<ContentRow[]>([]);
  const [query, setQuery] = useState("");
  const [riasecFilter, setRiasecFilter] = useState("All");
  const [tierFilter, setTierFilter] = useState("All");
  const [streamFilter, setStreamFilter] = useState("All");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [histQuery, setHistQuery] = useState("");
  const [histType, setHistType] = useState("all");
  const [histFrom, setHistFrom] = useState("");
  const [histTo, setHistTo] = useState("");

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
            exams: col.acceptedEntranceExams || "Merit / CUET",
          });
        }
      });
    });
    return out;
  }, [collegeRows]);

  const filteredHistory = useMemo(() => {
    const q = histQuery.trim().toLowerCase();
    return (careerHistory || []).filter((h: any) => {
      const qOk = !q || `${h.title} ${h.cluster} ${h.action} ${h.item_type}`.toLowerCase().includes(q);
      const tOk = histType === "all" || h.item_type === histType;
      const fOk = !histFrom || String(h.date || "") >= histFrom;
      const toOk = !histTo || String(h.date || "") <= histTo;
      return qOk && tOk && fOk && toOk;
    });
  }, [careerHistory, histQuery, histType, histFrom, histTo]);

  const mergedCareers = useMemo(() => careerRows.map(mapCareerRow), [careerRows]);

  const effectiveQuery = (query || globalSearch).trim().toLowerCase();
  const filtered = mergedCareers.filter((c) => {
    const textMatch =
      !effectiveQuery ||
      `${c.title} ${c.cluster} ${c.summary} ${c.stream} ${c.subjects.join(" ")}`.toLowerCase().includes(effectiveQuery);
    const riasecMatch = riasecFilter === "All" || c.riasec === riasecFilter;
    const tierMatch = tierFilter === "All" || c.tier === tierFilter;
    const streamMatch = streamFilter === "All" || c.stream.toLowerCase().includes(streamFilter.toLowerCase());
    return textMatch && riasecMatch && tierMatch && streamMatch;
  });

  function toggleSave(id: string, title: string, cluster: string) {
    const exists = savedIds.includes(id);
    setSavedIds((prev) => (exists ? prev.filter((item) => item !== id) : [...prev, id]));
    if (!exists) {
      logCareerHistory({ item_type: "Career", title, cluster, action: "Shortlisted from Virtual Career Library" });
    }
    toast.success(exists ? `Removed ${title} from shortlist` : `Shortlisted ${title} and saved to Career History`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore · Virtual career library"
        title="Career pathways, courses & history"
        description="Explore Traditional, New Age and Future career roles, compare undergraduate/vocational courses, and review your Career History."
      />

      <Tabs defaultValue="careers" className="space-y-4">
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="careers">Careers & Categories ({filtered.length})</TabsTrigger>
          <TabsTrigger value="courses">Course Explorer ({coursesList.length})</TabsTrigger>
          <TabsTrigger value="history">Career History ({careerHistory.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="careers" className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search career, cluster, subject or exam…"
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
              <option value="All">All streams</option>
              {["Science", "Arts", "Commerce", "Vocational"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((career) => {
              const isMatch = primaryInterest && career.riasec === primaryInterest;
              const saved = savedIds.includes(career.id);
              return (
                <article key={career.id} className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline">{career.riasec}</Badge>
                          <Badge variant="secondary">{career.tier}</Badge>
                          {isMatch && <Badge>Top profile match</Badge>}
                        </div>
                        <h2 className="mt-2 font-heading text-base font-semibold">{career.title}</h2>
                        <p className="text-xs text-muted-foreground">{career.cluster} · {career.stream} stream</p>
                      </div>
                      <Compass className="h-5 w-5 shrink-0 text-primary" />
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{career.summary}</p>

                    <dl className="mt-4 grid gap-2 rounded-xl bg-secondary/40 p-3 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Subjects to keep open</dt>
                        <dd className="mt-0.5 font-medium">{career.subjects.join(", ")}</dd>
                      </div>
                      <div>
                        <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Indicative salary</dt>
                        <dd className="mt-0.5 font-medium text-primary">{career.salaryRange}</dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Key entrance exams</dt>
                        <dd className="mt-0.5">{career.entranceExams.join(" · ")}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3">
                    <span className="text-[11px] text-muted-foreground">Demand: {career.demand}</span>
                    <Button size="sm" variant={saved ? "default" : "outline"} onClick={() => toggleSave(career.id, career.title, career.cluster)}>
                      {saved ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Bookmark className="mr-1.5 h-3.5 w-3.5" />}
                      {saved ? "Shortlisted" : "Shortlist"}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="courses" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {coursesList
              .filter((c) => !effectiveQuery || `${c.title} ${c.stream} ${c.colleges.join(" ")}`.toLowerCase().includes(effectiveQuery))
              .map((course) => (
                <article key={course.title} className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 text-xs">
                  <div>
                    <Badge variant="outline">{course.stream} stream</Badge>
                    <h3 className="mt-2 font-heading text-sm font-semibold">{course.title}</h3>
                    <p className="mt-1.5 text-muted-foreground">
                      <strong>Institutions:</strong> {course.colleges.join(", ")}
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      <strong>Accepted exams:</strong> {course.exams}
                    </p>
                  </div>
                  <div className="mt-4 border-t border-border/70 pt-3">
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
                        toast.success(`Saved ${course.title} to Career History`);
                      }}
                    >
                      <Bookmark className="mr-1.5 h-3.5 w-3.5" /> Save course to plan
                    </Button>
                  </div>
                </article>
              ))}
          </div>
        </TabsContent>

        <TabsContent value="history">
          <SectionCard
            title={`Career exploration & shortlist history (${filteredHistory.length})`}
            description="Tracks careers shortlisted, courses saved and scenarios simulated"
            action={
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadTableCsv(
                      "career-exploration-history",
                      [
                        { key: "date", label: "Date" },
                        { key: "item_type", label: "Category" },
                        { key: "title", label: "Title" },
                        { key: "cluster", label: "Cluster / Stream" },
                        { key: "action", label: "Action" },
                      ],
                      filteredHistory,
                    )
                  }
                >
                  <Download className="mr-1 h-3.5 w-3.5" /> CSV
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadTableExcel(
                      "career-exploration-history",
                      "Career History",
                      [
                        { key: "date", label: "Date" },
                        { key: "item_type", label: "Category" },
                        { key: "title", label: "Title" },
                        { key: "cluster", label: "Cluster / Stream" },
                        { key: "action", label: "Action" },
                      ],
                      filteredHistory,
                    )
                  }
                >
                  Excel
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadTablePdf(
                      "career-exploration-history",
                      "Student Career Exploration History",
                      "Careers shortlisted, courses saved & scenarios simulated",
                      [
                        { key: "date", label: "Date" },
                        { key: "item_type", label: "Category" },
                        { key: "title", label: "Title" },
                        { key: "action", label: "Action" },
                      ],
                      filteredHistory,
                    )
                  }
                >
                  PDF
                </Button>
              </div>
            }
          >
            <div className="space-y-4">
              <FilterBar
                searchValue={histQuery}
                onSearchChange={setHistQuery}
                searchPlaceholder="Search career, course or simulation…"
                selects={[
                  {
                    key: "item_type",
                    label: "Category",
                    value: histType,
                    onChange: setHistType,
                    options: [
                      { value: "Career", label: "Career" },
                      { value: "Course", label: "Course" },
                      { value: "Simulation", label: "Simulation" },
                    ],
                  },
                ]}
                dateRange={{
                  from: histFrom,
                  to: histTo,
                  onFromChange: setHistFrom,
                  onToChange: setHistTo,
                }}
                onClearAll={() => {
                  setHistQuery("");
                  setHistType("all");
                  setHistFrom("");
                  setHistTo("");
                }}
                filteredCount={filteredHistory.length}
                totalCount={careerHistory.length}
              />

              {filteredHistory.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Shortlist careers, save courses or run a career simulation to record entries here.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-xs">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="py-2.5">Date</th>
                        <th>Category</th>
                        <th>Item Title</th>
                        <th>Cluster / Stream</th>
                        <th>Action Recorded</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredHistory.map((row: any) => (
                        <tr key={row.id} className="border-b last:border-0">
                          <td className="py-2.5 text-muted-foreground">{row.date}</td>
                          <td><Badge variant="outline" className="gap-1"><History className="h-3 w-3" /> {row.item_type}</Badge></td>
                          <td className="font-medium">{row.title}</td>
                          <td className="text-muted-foreground">{row.cluster}</td>
                          <td className="text-muted-foreground">{row.action}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </SectionCard>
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

  const instTypes = [...new Set(domesticRows.map((d) => d.institutionType).filter(Boolean))];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore · Domestic & overseas college library"
        title="Colleges, universities & overseas institutions"
        description="Showing institutions and overseas universities uploaded by Super Admin — compare streams, entrance exams, tuition fees and courses."
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as "domestic" | "overseas")} className="space-y-4">
        <TabsList>
          <TabsTrigger value="domestic" className="gap-1.5">
            <Landmark className="h-3.5 w-3.5" /> Domestic Colleges ({filteredDomestic.length})
          </TabsTrigger>
          <TabsTrigger value="overseas" className="gap-1.5">
            <Globe className="h-3.5 w-3.5" /> Overseas Universities ({filteredOverseas.length})
          </TabsTrigger>
        </TabsList>

        <div className="flex flex-wrap gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search college, university, course, city or country…" value={query} onChange={(e) => setQuery(e.target.value)} />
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
                  <option key={s} value={s}>{s}</option>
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
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </>
          )}
        </div>

        <TabsContent value="domestic">
          {filteredDomestic.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-8 text-center text-xs text-muted-foreground">
              No domestic colleges available yet. Ask Super Admin to upload colleges in Content &amp; Questions.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredDomestic.map((col) => (
                <article key={col.id} className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge variant="outline">{col.institutionType || "Institution"}</Badge>
                      <h2 className="mt-2 font-heading text-base font-semibold">
                        {col.collegeName} {col.abbreviation ? `(${col.abbreviation})` : ""}
                      </h2>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5" /> {col.cityDistrict || "—"}, {col.state || "India"}
                      </p>
                    </div>
                    <Landmark className="h-5 w-5 shrink-0 text-primary" />
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    {col.keyFacilities || col.highlights || `NAAC: ${col.naacGrade || "—"} · NIRF: ${col.nirfRanking || "—"}`}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {String(col.levelsOffered || col.streamsAvailable || "")
                      .split(/[,;]+/)
                      .map((c) => c.trim())
                      .filter(Boolean)
                      .map((course) => (
                        <Badge key={course} variant="secondary" className="text-[11px] font-normal">
                          {course}
                        </Badge>
                      ))}
                  </div>

                  <dl className="mt-4 grid gap-2 border-t border-border/70 pt-3 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Accepted entrance</dt>
                      <dd className="mt-0.5 font-medium">{col.acceptedEntranceExams || "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Average tuition</dt>
                      <dd className="mt-0.5 font-medium">{col.averageTuitionFees || "—"}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="overseas">
          {filteredOverseas.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-8 text-center text-xs text-muted-foreground">
              No overseas universities uploaded yet. Super Admin can add or bulk-upload them in Content &amp; Questions.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredOverseas.map((ov) => (
                <article key={ov.id} className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="outline">{ov.region || "Global"}</Badge>
                        {ov.qsWorldRank && <Badge variant="secondary">QS Rank #{ov.qsWorldRank}</Badge>}
                      </div>
                      <h2 className="mt-2 font-heading text-base font-semibold">{ov.universityName}</h2>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5" /> {ov.city || "—"}, {ov.country || "—"} · {ov.careerCluster || ""}
                      </p>
                    </div>
                    <Globe className="h-5 w-5 shrink-0 text-primary" />
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    <strong>Key courses:</strong> {ov.keyCoursesPrograms || "—"}
                  </p>
                  <dl className="mt-4 grid gap-2 border-t border-border/70 pt-3 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Est. Tuition / Cost</dt>
                      <dd className="mt-0.5 font-medium">{ov.annualTuitionUsd || ov.totalCostPerYearInr || "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">English &amp; PSWV</dt>
                      <dd className="mt-0.5 font-medium">{ov.englishProficiency || "IELTS/TOEFL"} · {ov.postStudyWorkVisa || "—"}</dd>
                    </div>
                  </dl>
                  {ov.collegeWebsite && (
                    <div className="mt-3 flex justify-end">
                      <a href={ov.collegeWebsite} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                        University website <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </article>
              ))}
            </div>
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

  const levels = [...new Set(rows.map((r) => r.level).filter(Boolean))];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore · Entrance exams"
        title="Entrance examinations directory"
        description="Track eligibility, exam pattern and application windows for exams published by Super Admin."
      />

      <div className="flex flex-wrap gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search exam name, stream or conducting body…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select
          aria-label="Filter by exam level"
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="All">All levels</option>
          {levels.map((lvl) => (
            <option key={lvl} value={lvl}>{lvl}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-xs text-muted-foreground">
          No entrance exams uploaded yet.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((ex) => (
            <article key={ex.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge>{ex.level || "UG"}</Badge>
                    <Badge variant="outline">{ex.state || "National"}</Badge>
                  </div>
                  <h2 className="mt-2 font-heading text-base font-semibold">{ex.examName}</h2>
                  <p className="text-xs text-muted-foreground">{ex.fullFormDescription}</p>
                </div>
                <ListChecks className="h-5 w-5 shrink-0 text-primary" />
              </div>

              <dl className="mt-4 space-y-2 rounded-xl bg-secondary/40 p-3 text-xs">
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Eligibility</dt>
                  <dd className="mt-0.5">{ex.minimumEligibilityCriteria || "—"}</dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Exam pattern &amp; duration</dt>
                  <dd className="mt-0.5">{ex.breakdown || "—"} {ex.marks ? `· ${ex.marks} marks` : ""} · {ex.duration || ""}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2 pt-1">
                  <span><strong>Window:</strong> {ex.tentativeExamSchedule || ex.tentativeApplicationSchedule || "—"}</span>
                  <span><strong>Stream:</strong> {ex.stream || "All"}</span>
                </div>
              </dl>

              {ex.officialWebsite && (
                <div className="mt-3 flex justify-end">
                  <a
                    href={ex.officialWebsite}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Official portal <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </article>
          ))}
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

  const types = [...new Set(rows.map((s) => s.meritNeedReservation).filter(Boolean))];
  const cats = [...new Set(rows.map((s) => s.category).filter(Boolean))];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore · Financial aid"
        title="Scholarships & student support"
        description="Explore scholarships published by Super Admin for Meghalaya, North East Region and national portals."
      />

      <div className="flex flex-wrap gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search scholarship or eligibility…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select
          aria-label="Filter by type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="All">All basis</option>
          {types.map((t) => (
            <option key={t} value={t}>{t}</option>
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
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-xs text-muted-foreground">
          No scholarships uploaded yet.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((s) => (
            <article key={s.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge>{s.meritNeedReservation || "Scholarship"}</Badge>
                    <Badge variant="outline">{s.category || "All"}</Badge>
                  </div>
                  <h2 className="mt-2 font-heading text-base font-semibold">{s.scholarshipName}</h2>
                  <p className="text-xs text-muted-foreground">{s.description}</p>
                </div>
                <Banknote className="h-5 w-5 shrink-0 text-primary" />
              </div>

              <p className="mt-3 text-sm font-semibold text-primary">{s.amount}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{s.eligibility}</p>

              <div className="mt-3 rounded-xl bg-secondary/40 p-3 text-xs">
                <p className="font-medium">Due date: {s.dueDate || "Check portal"}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">Documents: {s.documents || "—"}</p>
              </div>
            </article>
          ))}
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

  const cats = [...new Set(rows.map((r) => r.category).filter(Boolean))];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore · Vocational & skill tracks"
        title="Skills & learning resources"
        description="Explore skill modules and career preparation guides published by Super Admin."
      />

      <div className="flex flex-wrap gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search skill course or guide…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select
          aria-label="Filter by resource category"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="All">All categories</option>
          {cats.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-xs text-muted-foreground">
          No skill resources uploaded yet.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((res) => (
            <article key={res.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Badge variant="outline">{res.category || "Resource"}</Badge>
                  <h2 className="mt-2 font-heading text-base font-semibold">{res.title}</h2>
                  <p className="text-xs text-muted-foreground">{res.editionLine || "2026 Edition"}</p>
                </div>
                <BookOpen className="h-5 w-5 shrink-0 text-primary" />
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{res.description}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
