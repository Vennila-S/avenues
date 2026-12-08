"use client";

import { useMemo, useState } from "react";
import { Banknote, BookOpen, Bookmark, Check, Compass, Download, ExternalLink, History, Landmark, ListChecks, MapPin, Search } from "lucide-react";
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
import {
  CAREER_LIBRARY,
  COLLEGE_LIBRARY,
  ENTRANCE_EXAMS,
  SCHOLARSHIPS_LIST,
  SKILL_RESOURCES,
} from "@/lib/studentCatalog";

export function StudentCareersView() {
  const { pathways, assessments, careerHistory, logCareerHistory, search: globalSearch } = useStudent();
  const [query, setQuery] = useState("");
  const [riasecFilter, setRiasecFilter] = useState("All");
  const [tierFilter, setTierFilter] = useState("All");
  const [streamFilter, setStreamFilter] = useState("All");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [histQuery, setHistQuery] = useState("");
  const [histType, setHistType] = useState("all");
  const [histFrom, setHistFrom] = useState("");
  const [histTo, setHistTo] = useState("");

  const primaryInterest = assessments[0]?.interest_primary;

  const coursesList = useMemo(() => {
    const out: Array<{ title: string; stream: string; colleges: string[]; exams: string }> = [];
    COLLEGE_LIBRARY.forEach((col) => {
      col.courses.forEach((course) => {
        const existing = out.find((item) => item.title === course);
        if (existing) {
          if (!existing.colleges.includes(col.name)) existing.colleges.push(col.name);
        } else {
          out.push({
            title: course,
            stream: col.streams[0] || "All",
            colleges: [col.name],
            exams: col.entranceAccepted,
          });
        }
      });
    });
    return out;
  }, []);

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

  const mergedCareers = useMemo(() => {
    const custom = (pathways || []).map((p: any) => ({
      id: p.id,
      title: p.title,
      cluster: p.cluster || "General",
      riasec: (p.cluster || "Investigative") as any,
      stream: p.stream || "All Streams",
      tier: "Traditional" as const,
      demand: p.demand || "high",
      salaryRange: "Varies by track",
      summary: p.summary || "Career pathway configured for EKH-IYEP cohorts.",
      subjects: p.subjects ? String(p.subjects).split(",").map((s: string) => s.trim()) : ["Core stream subjects"],
      entranceExams: p.entrance_exams ? String(p.entrance_exams).split(",").map((s: string) => s.trim()) : ["CUET"],
      colleges: ["Regional & National Institutions"],
      skills: ["Communication", "Problem solving"],
    }));

    const existingTitles = new Set(CAREER_LIBRARY.map((c) => c.title.toLowerCase()));
    return [...CAREER_LIBRARY, ...custom.filter((c) => !existingTitles.has(c.title.toLowerCase()))];
  }, [pathways]);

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
  const [query, setQuery] = useState("");
  const [streamFilter, setStreamFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  const effectiveQuery = (query || globalSearch).trim().toLowerCase();
  const filtered = COLLEGE_LIBRARY.filter((col) => {
    const textOk =
      !effectiveQuery ||
      `${col.name} ${col.city} ${col.courses.join(" ")} ${col.entranceAccepted}`.toLowerCase().includes(effectiveQuery);
    const streamOk = streamFilter === "All" || col.streams.includes(streamFilter);
    const typeOk = typeFilter === "All" || col.type === typeFilter;
    return textOk && streamOk && typeOk;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore · College library"
        title="Colleges, universities & institutes"
        description="Compare Meghalaya and regional institutions by stream, courses offered, accepted entrance exams and indicative annual fees."
      />

      <div className="flex flex-wrap gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search college, course or city…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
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
          {["Central University", "Institute of National Importance", "Government", "Government Aided"].map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((col) => (
          <article key={col.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <Badge variant="outline">{col.type}</Badge>
                <h2 className="mt-2 font-heading text-base font-semibold">{col.name}</h2>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" /> {col.city}, {col.state}
                </p>
              </div>
              <Landmark className="h-5 w-5 shrink-0 text-primary" />
            </div>

            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{col.highlights}</p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {col.courses.map((course) => (
                <Badge key={course} variant="secondary" className="text-[11px] font-normal">
                  {course}
                </Badge>
              ))}
            </div>

            <dl className="mt-4 grid gap-2 border-t border-border/70 pt-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Accepted entrance</dt>
                <dd className="mt-0.5 font-medium">{col.entranceAccepted}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Annual fee range</dt>
                <dd className="mt-0.5 font-medium">{col.annualFeeRange}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </div>
  );
}

export function StudentExamsView() {
  const { search: globalSearch } = useStudent();
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("All");

  const effectiveQuery = (query || globalSearch).trim().toLowerCase();
  const filtered = ENTRANCE_EXAMS.filter((ex) => {
    const textOk =
      !effectiveQuery ||
      `${ex.name} ${ex.fullName} ${ex.category} ${ex.stream}`.toLowerCase().includes(effectiveQuery);
    const levelOk = level === "All" || ex.level === level;
    return textOk && levelOk;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore · Entrance exams"
        title="Entrance examinations directory"
        description="Track eligibility, exam pattern and typical application windows for national and North East regional tests."
      />

      <div className="flex flex-wrap gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search exam name, stream or category…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select
          aria-label="Filter by exam level"
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="All">All levels</option>
          <option value="National">National</option>
          <option value="State / Regional">State / Regional</option>
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((ex) => (
          <article key={ex.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge>{ex.level}</Badge>
                  <Badge variant="outline">{ex.category}</Badge>
                </div>
                <h2 className="mt-2 font-heading text-base font-semibold">{ex.name}</h2>
                <p className="text-xs text-muted-foreground">{ex.fullName}</p>
              </div>
              <ListChecks className="h-5 w-5 shrink-0 text-primary" />
            </div>

            <dl className="mt-4 space-y-2 rounded-xl bg-secondary/40 p-3 text-xs">
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Eligibility</dt>
                <dd className="mt-0.5">{ex.eligibility}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Exam pattern</dt>
                <dd className="mt-0.5">{ex.pattern}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 pt-1">
                <span><strong>Window:</strong> {ex.examWindow}</span>
                <span><strong>Stream:</strong> {ex.stream}</span>
              </div>
            </dl>

            <div className="mt-3 flex justify-end">
              <a
                href={ex.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Official portal <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function StudentScholarshipsView() {
  const { search: globalSearch } = useStudent();
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState("All");
  const [category, setCategory] = useState("All");

  const effectiveQuery = (query || globalSearch).trim().toLowerCase();
  const filtered = SCHOLARSHIPS_LIST.filter((s) => {
    const textOk = !effectiveQuery || `${s.name} ${s.provider} ${s.eligibility}`.toLowerCase().includes(effectiveQuery);
    const regionOk = region === "All" || s.region === region;
    const catOk = category === "All" || s.category === category;
    return textOk && regionOk && catOk;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore · Financial aid"
        title="Scholarships & student support"
        description="Discover Meghalaya state, North East Region (Ishan Uday) and National Scholarship Portal opportunities."
      />

      <div className="flex flex-wrap gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search scholarship or provider…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select
          aria-label="Filter by region"
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="All">All regions</option>
          <option value="Meghalaya">Meghalaya</option>
          <option value="North East Region">North East Region</option>
          <option value="All India">All India</option>
        </select>
        <select
          aria-label="Filter by scholarship category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="All">All categories</option>
          <option value="Merit">Merit</option>
          <option value="Reservation">Reservation</option>
          <option value="Merit+Need">Merit + Need</option>
          <option value="Merit+Reservation">Merit + Reservation</option>
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((s) => (
          <article key={s.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge>{s.region}</Badge>
                  <Badge variant="outline">{s.category}</Badge>
                </div>
                <h2 className="mt-2 font-heading text-base font-semibold">{s.name}</h2>
                <p className="text-xs text-muted-foreground">{s.provider}</p>
              </div>
              <Banknote className="h-5 w-5 shrink-0 text-primary" />
            </div>

            <p className="mt-3 text-sm font-semibold text-primary">{s.amount}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{s.eligibility}</p>

            <div className="mt-3 rounded-xl bg-secondary/40 p-3 text-xs">
              <p className="font-medium">Typical deadline: {s.deadline}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Documents: {s.documents.join(", ")}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function StudentResourcesView() {
  const { search: globalSearch } = useStudent();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");

  const effectiveQuery = (query || globalSearch).trim().toLowerCase();
  const filtered = SKILL_RESOURCES.filter((r) => {
    const textOk = !effectiveQuery || `${r.title} ${r.provider} ${r.outcome}`.toLowerCase().includes(effectiveQuery);
    const catOk = cat === "All" || r.category === cat;
    return textOk && catOk;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore · Vocational & skill tracks"
        title="Skills & learning resources"
        description="Explore NSQF vocational training, Meghalaya Skill Mission courses, digital literacy and career preparation guides."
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
          <option value="Vocational & NSQF">Vocational & NSQF</option>
          <option value="Digital & AI Skills">Digital & AI Skills</option>
          <option value="Healthcare & Community">Healthcare & Community</option>
          <option value="Entrepreneurship">Entrepreneurship</option>
          <option value="Career Guides">Career Guides</option>
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((res) => (
          <article key={res.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <Badge variant="outline">{res.category}</Badge>
                <h2 className="mt-2 font-heading text-base font-semibold">{res.title}</h2>
                <p className="text-xs text-muted-foreground">{res.provider}</p>
              </div>
              <BookOpen className="h-5 w-5 shrink-0 text-primary" />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{res.outcome}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
              <span>{res.duration} · {res.mode}</span>
              <span>{res.level}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
