"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Banknote,
  BookOpen,
  Briefcase,
  Download,
  Globe,
  Landmark,
  Languages,
  ListChecks,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  CONTENT_KIND_META,
  clearUploadedContent,
  deleteContentRow,
  downloadContentTemplate,
  exportCurrentContent,
  getContentRows,
  hasUploadedContent,
  makeRowId,
  parseContentCsv,
  saveUploadedContent,
  upsertContentRow,
  type ContentRow,
  type CounsellorContentKind,
} from "@/lib/counsellor-content";
import {
  CORE_QUESTION_LANGUAGES,
  deleteBankQuestion,
  downloadQuestionTemplate,
  exportLanguageQuestionsCsv,
  getAllConfiguredLanguages,
  getQuestionsForLanguage,
  parseQuestionBankCsv,
  resetQuestionBankToDefault,
  saveQuestionsForLanguage,
  upsertBankQuestion,
  type BankQuestion,
} from "@/lib/questionBank";

const CONTENT_TABS: Array<{ key: CounsellorContentKind; label: string; icon: any }> = [
  { key: "career", label: "Career Library", icon: Briefcase },
  { key: "college", label: "College Library", icon: Landmark },
  { key: "overseas", label: "Overseas Colleges", icon: Globe },
  { key: "entrance", label: "Entrance Exams", icon: ListChecks },
  { key: "scholarship", label: "Scholarships", icon: Banknote },
  { key: "resource", label: "Skills & Resources", icon: BookOpen },
];

export default function SuperAdminContentView() {
  const { mutate } = useSuperAdmin();
  const [activeTab, setActiveTab] = useState<CounsellorContentKind | "questions">("career");

  // Content library state
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [isCustomStore, setIsCustomStore] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editModal, setEditModal] = useState<{ mode: "add" | "edit"; draft: ContentRow } | null>(null);
  const [bulkPreview, setBulkPreview] = useState<{ rows: ContentRow[]; mode: "replace" | "append" } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Language-wise Assessment Questions state
  const [selectedLang, setSelectedLang] = useState("English");
  const [customLangInput, setCustomLangInput] = useState("");
  const [languages, setLanguages] = useState<string[]>([...CORE_QUESTION_LANGUAGES]);
  const [questions, setQuestions] = useState<BankQuestion[]>([]);
  const [qTypeFilter, setQTypeFilter] = useState("all");
  const [qQuery, setQQuery] = useState("");
  const [qPage, setQPage] = useState(1);
  const [qPageSize, setQPageSize] = useState(10);
  const [qModal, setQModal] = useState<{ mode: "add" | "edit"; draft: BankQuestion } | null>(null);
  const [qBulkPreview, setQBulkPreview] = useState<{ grouped: Record<string, BankQuestion[]>; mode: "replace" | "append" } | null>(null);
  const qFileRef = useRef<HTMLInputElement>(null);

  const currentKind: CounsellorContentKind = activeTab === "questions" ? "career" : activeTab;
  const meta = CONTENT_KIND_META[currentKind];

  const loadContent = useCallback(() => {
    setRows(getContentRows(currentKind));
    setIsCustomStore(hasUploadedContent(currentKind));
  }, [currentKind]);

  const loadQuestions = useCallback(() => {
    setLanguages(getAllConfiguredLanguages());
    setQuestions(getQuestionsForLanguage(selectedLang));
  }, [selectedLang]);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      meta.fields.some((f) => String(row[f.key] || "").toLowerCase().includes(q)),
    );
  }, [rows, query, meta]);

  const pagedRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);

  const filteredQuestions = useMemo(() => {
    const q = qQuery.trim().toLowerCase();
    return questions.filter((item) => {
      const tOk = qTypeFilter === "all" || item.section === qTypeFilter;
      const qOk =
        !q ||
        `${item.qNo} ${item.title} ${item.prompt} ${item.dimension} ${item.optionA} ${item.optionB}`
          .toLowerCase()
          .includes(q);
      return tOk && qOk;
    });
  }, [questions, qTypeFilter, qQuery]);

  const pagedQuestions = filteredQuestions.slice((qPage - 1) * qPageSize, qPage * qPageSize);

  function openAddContent() {
    const blank: ContentRow = { id: makeRowId(currentKind, rows.length + 1) };
    meta.fields.forEach((f) => {
      blank[f.key] = "";
    });
    setEditModal({ mode: "add", draft: blank });
  }

  function handleSaveContent(e: React.FormEvent) {
    e.preventDefault();
    if (!editModal) return;
    const titleVal = String(editModal.draft[meta.titleKey] || "").trim();
    if (!titleVal) {
      toast.error(`${meta.fields[0]?.label || "Title"} is required`);
      return;
    }
    const next = upsertContentRow(currentKind, editModal.draft);
    setRows(next);
    setIsCustomStore(true);
    mutate(
      editModal.mode === "add" ? `Added ${meta.title} entry` : `Updated ${meta.title} entry`,
      titleVal,
      `Visible across Student Explore & Counsellor ${meta.title} (${next.length} active entries)`,
      () => {},
    );
    setEditModal(null);
    toast.success(`${titleVal} saved & published to Student & Counsellor portals`);
  }

  function handleDeleteContent(row: ContentRow) {
    const titleVal = row[meta.titleKey] || row.id;
    const next = deleteContentRow(currentKind, row.id);
    setRows(next);
    setIsCustomStore(true);
    mutate(
      `Deleted ${meta.title} entry`,
      titleVal,
      `Removed from Student & Counsellor catalogues (${next.length} remaining)`,
      () => {},
    );
    toast.success(`Removed ${titleVal}`);
  }

  function handleClearAllContent() {
    saveUploadedContent(currentKind, []);
    setRows([]);
    setIsCustomStore(true);
    setPage(1);
    mutate(
      `Cleared ${meta.title} catalogue`,
      meta.title,
      "Set uploaded catalogue to 0 entries — Student & Counsellor now show only newly uploaded items",
      () => {},
    );
    toast.success(`${meta.title} cleared — upload or add items individually to publish`);
  }

  function handleResetContent() {
    clearUploadedContent(currentKind);
    loadContent();
    setPage(1);
    toast.success(`Restored built-in seed ${meta.title}`);
  }

  async function handleContentCsvPicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const parsed = await parseContentCsv(currentKind, file);
      if (!parsed.length) {
        toast.error("No valid rows found in CSV. Download the template and verify column headers.");
        return;
      }
      setBulkPreview({ rows: parsed, mode: "replace" });
    } catch {
      toast.error("Could not parse CSV file.");
    }
  }

  function confirmBulkContentUpload() {
    if (!bulkPreview) return;
    const next =
      bulkPreview.mode === "replace"
        ? bulkPreview.rows
        : [...bulkPreview.rows, ...rows];
    saveUploadedContent(currentKind, next);
    setRows(next);
    setIsCustomStore(true);
    setPage(1);
    mutate(
      `Bulk uploaded ${meta.title}`,
      `${bulkPreview.rows.length} row(s) (${bulkPreview.mode})`,
      `Published ${next.length} total row(s) to Student & Counsellor ${meta.title}`,
      () => {},
    );
    setBulkPreview(null);
    toast.success(`Published ${next.length} ${meta.title} item(s) across Student & Counsellor portals`);
  }

  function openAddQuestion() {
    const nextNo = (questions[questions.length - 1]?.qNo || questions.length) + 1;
    setQModal({
      mode: "add",
      draft: {
        id: `${selectedLang.toLowerCase()}-q-${Date.now()}`,
        qNo: nextNo,
        language: selectedLang,
        section: "multi_dimensional",
        sectionLabel: "Part 1 · Personality, Learning & Motivation",
        dimension: "EI",
        title: "",
        prompt: "",
        optionA: "",
        aTrait: "E",
        aWeight: 1,
        optionB: "",
        bTrait: "I",
        bWeight: 1,
        optionC: "",
        optionD: "",
        correctOption: undefined,
      },
    });
  }

  function handleSaveQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!qModal) return;
    const d = qModal.draft;
    if (!d.prompt.trim()) {
      toast.error("Question prompt is required");
      return;
    }
    const next = upsertBankQuestion(d.language || selectedLang, {
      ...d,
      sectionLabel:
        d.section === "riasec"
          ? "Part 2 · RIASEC Interests"
          : d.section === "aptitude"
            ? "Part 3 · Aptitude Abilities"
            : "Part 1 · Personality, Learning & Motivation",
    });
    setQuestions(next);
    setLanguages(getAllConfiguredLanguages());
    mutate(
      qModal.mode === "add" ? "Added assessment question" : "Updated assessment question",
      `${d.language} · Q${d.qNo}`,
      `${d.section} (${d.dimension}): ${d.prompt.slice(0, 70)}`,
      () => {},
    );
    setQModal(null);
    toast.success(`Saved Q${d.qNo} (${d.language}) to Assessment Question Bank`);
  }

  function handleDeleteQuestion(q: BankQuestion) {
    const next = deleteBankQuestion(selectedLang, q.id);
    setQuestions(next);
    mutate("Deleted assessment question", `${selectedLang} · Q${q.qNo}`, q.prompt.slice(0, 70), () => {});
    toast.success(`Deleted Q${q.qNo} (${selectedLang})`);
  }

  async function handleQuestionCsvPicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const grouped = await parseQuestionBankCsv(file, selectedLang);
      const total = Object.values(grouped).reduce((sum, list) => sum + list.length, 0);
      if (!total) {
        toast.error("No valid question rows found. Download the Question Template CSV first.");
        return;
      }
      setQBulkPreview({ grouped, mode: "replace" });
    } catch {
      toast.error("Could not parse questions CSV file.");
    }
  }

  function confirmQuestionBulk() {
    if (!qBulkPreview) return;
    let totalImported = 0;
    const langsAffected: string[] = [];
    Object.entries(qBulkPreview.grouped).forEach(([lang, list]) => {
      langsAffected.push(`${lang} (${list.length})`);
      totalImported += list.length;
      if (qBulkPreview.mode === "replace") {
        saveQuestionsForLanguage(lang, list);
      } else {
        const existing = getQuestionsForLanguage(lang);
        saveQuestionsForLanguage(lang, [...existing, ...list]);
      }
    });
    if (langsAffected.length && !qBulkPreview.grouped[selectedLang]) {
      setSelectedLang(Object.keys(qBulkPreview.grouped)[0]);
    }
    loadQuestions();
    setQPage(1);
    mutate(
      "Bulk uploaded assessment questions",
      langsAffected.join(", "),
      `${totalImported} question(s) uploaded (${qBulkPreview.mode}) across language bank(s)`,
      () => {},
    );
    setQBulkPreview(null);
    toast.success(`Uploaded ${totalImported} question(s): ${langsAffected.join(", ")}`);
  }

  function handleAddLanguage() {
    const clean = customLangInput.trim();
    if (!clean) return;
    if (!languages.includes(clean)) {
      saveQuestionsForLanguage(clean, []);
      setLanguages(getAllConfiguredLanguages());
    }
    setSelectedLang(clean);
    setCustomLangInput("");
    toast.success(`Selected language "${clean}" — upload or add questions individually`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super admin · Libraries & assessment question bank"
        title="Content libraries & language-wise assessment upload"
        description="Upload Career Library, Domestic & Overseas Colleges, Entrance Exams, Scholarships, Skills and Language-wise Assessment Questions individually or in bulk. Only items published here appear in Student and Counsellor portals."
      />

      <Tabs
        value={activeTab}
        onValueChange={(v) => {
          setActiveTab(v as any);
          setQuery("");
          setPage(1);
        }}
        className="space-y-4"
      >
        <TabsList className="h-auto flex-wrap justify-start">
          {CONTENT_TABS.map((t) => {
            const Icon = t.icon;
            return (
              <TabsTrigger key={t.key} value={t.key} className="gap-1.5">
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </TabsTrigger>
            );
          })}
          <TabsTrigger value="questions" className="gap-1.5">
            <Languages className="h-3.5 w-3.5" /> Assessment Questions (Language-wise)
          </TabsTrigger>
        </TabsList>

        {CONTENT_TABS.map((tab) => (
          <TabsContent key={tab.key} value={tab.key}>
            <SectionCard
              title={`${meta.title} (${rows.length})`}
              description={`${meta.description} · ${isCustomStore ? "Showing uploaded / Super Admin-managed entries only" : "Built-in seed active — upload or edit to override"}`}
              action={
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => downloadContentTemplate(currentKind)}>
                    <Download className="mr-1 h-3.5 w-3.5" /> Template CSV
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => exportCurrentContent(currentKind, rows)}>
                    <Download className="mr-1 h-3.5 w-3.5" /> Export ({rows.length})
                  </Button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={handleContentCsvPicked}
                  />
                  <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
                    <Upload className="mr-1 h-3.5 w-3.5" /> Bulk upload CSV
                  </Button>
                  <Button size="sm" onClick={openAddContent}>
                    <Plus className="mr-1 h-3.5 w-3.5" /> Add individual
                  </Button>
                  {rows.length > 0 && (
                    <Button size="sm" variant="ghost" className="text-rose-700" onClick={handleClearAllContent}>
                      Clear all
                    </Button>
                  )}
                  {isCustomStore && (
                    <Button size="sm" variant="ghost" onClick={handleResetContent}>
                      <RotateCcw className="mr-1 h-3.5 w-3.5" /> Restore seed
                    </Button>
                  )}
                </div>
              }
            >
              <div className="space-y-4">
                <FilterBar
                  searchValue={query}
                  onSearchChange={(v) => {
                    setQuery(v);
                    setPage(1);
                  }}
                  searchPlaceholder={`Search ${meta.title.toLowerCase()} across all fields…`}
                  onClearAll={() => {
                    setQuery("");
                    setPage(1);
                  }}
                  filteredCount={filteredRows.length}
                  totalCount={rows.length}
                />

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-xs">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        {meta.fields.slice(0, 5).map((f) => (
                          <th key={f.key} className="py-2.5 pr-3">{f.label}</th>
                        ))}
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedRows.map((row) => (
                        <tr key={row.id} className="border-b last:border-0">
                          {meta.fields.slice(0, 5).map((f, idx) => (
                            <td key={f.key} className={`py-2.5 pr-3 ${idx === 0 ? "font-semibold" : "text-muted-foreground"} max-w-[220px] truncate`}>
                              {row[f.key] || "—"}
                            </td>
                          ))}
                          <td className="py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setEditModal({ mode: "edit", draft: { ...row } })}
                              >
                                <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-rose-700"
                                onClick={() => handleDeleteContent(row)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {pagedRows.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-muted-foreground">
                            No {meta.title.toLowerCase()} records uploaded. Add an entry individually or upload a CSV file above.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  page={page}
                  pageSize={pageSize}
                  total={filteredRows.length}
                  onPageChange={setPage}
                  onPageSizeChange={(sz) => {
                    setPageSize(sz);
                    setPage(1);
                  }}
                />
              </div>
            </SectionCard>
          </TabsContent>
        ))}

        {/* LANGUAGE-WISE ASSESSMENT QUESTIONS TAB */}
        <TabsContent value="questions">
          <SectionCard
            title={`Assessment question bank · ${selectedLang} (${questions.length} questions)`}
            description="Upload language-specific psychometric questions (Multi-dimensional MBTI/VARK/Motivation, RIASEC, Aptitude). Student assessments load only the questions uploaded here for the chosen language."
            action={
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="outline" onClick={() => downloadQuestionTemplate(selectedLang)}>
                  <Download className="mr-1 h-3.5 w-3.5" /> Template CSV
                </Button>
                <Button size="sm" variant="outline" onClick={() => exportLanguageQuestionsCsv(selectedLang)}>
                  <Download className="mr-1 h-3.5 w-3.5" /> Export {selectedLang} ({questions.length})
                </Button>
                <input
                  ref={qFileRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={handleQuestionCsvPicked}
                />
                <Button size="sm" variant="outline" onClick={() => qFileRef.current?.click()}>
                  <Upload className="mr-1 h-3.5 w-3.5" /> Bulk upload CSV
                </Button>
                <Button size="sm" onClick={openAddQuestion}>
                  <Plus className="mr-1 h-3.5 w-3.5" /> Add question
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    resetQuestionBankToDefault();
                    loadQuestions();
                    toast.success("Restored default 106 English questions");
                  }}
                >
                  <RotateCcw className="mr-1 h-3.5 w-3.5" /> Reset defaults
                </Button>
              </div>
            }
          >
            <div className="space-y-4">
              {/* Language Selector + Add Custom Language */}
              <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-secondary/30 p-3.5 text-xs">
                <div className="space-y-1">
                  <Label>Select Assessment Language</Label>
                  <select
                    aria-label="Assessment language"
                    className="h-9 rounded-md border border-input bg-background px-3 text-xs font-medium"
                    value={selectedLang}
                    onChange={(e) => {
                      setSelectedLang(e.target.value);
                      setQPage(1);
                    }}
                  >
                    {languages.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang} ({getQuestionsForLanguage(lang).length} Qs)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end gap-2">
                  <div className="space-y-1">
                    <Label>Add another language</Label>
                    <Input
                      className="h-9 w-44"
                      placeholder="e.g. Jaintia, Nepali"
                      value={customLangInput}
                      onChange={(e) => setCustomLangInput(e.target.value)}
                    />
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={handleAddLanguage}>
                    <Plus className="mr-1 h-3.5 w-3.5" /> Add language
                  </Button>
                </div>
                {questions.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="ml-auto text-rose-700"
                    onClick={() => {
                      saveQuestionsForLanguage(selectedLang, []);
                      loadQuestions();
                      toast.success(`Cleared ${selectedLang} question bank`);
                    }}
                  >
                    Clear {selectedLang}
                  </Button>
                )}
              </div>

              <FilterBar
                searchValue={qQuery}
                onSearchChange={(v) => {
                  setQQuery(v);
                  setQPage(1);
                }}
                searchPlaceholder={`Search ${selectedLang} questions by prompt, Q No. or dimension…`}
                selects={[
                  {
                    key: "type",
                    label: "Type",
                    value: qTypeFilter,
                    onChange: (v) => {
                      setQTypeFilter(v);
                      setQPage(1);
                    },
                    options: [
                      { value: "multi_dimensional", label: "Multi-dimensional (MBTI/VARK/Mot)" },
                      { value: "riasec", label: "RIASEC Interests" },
                      { value: "aptitude", label: "Aptitude (MCQ)" },
                    ],
                  },
                ]}
                onClearAll={() => {
                  setQQuery("");
                  setQTypeFilter("all");
                  setQPage(1);
                }}
                filteredCount={filteredQuestions.length}
                totalCount={questions.length}
              />

              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="py-2.5 pr-3">Q#</th>
                      <th className="pr-3">Type</th>
                      <th className="pr-3">Dimension</th>
                      <th className="pr-3">Question Prompt</th>
                      <th className="pr-3">Option A / B</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedQuestions.map((q) => (
                      <tr key={q.id} className="border-b last:border-0">
                        <td className="py-2.5 pr-3 font-semibold">{q.qNo}</td>
                        <td className="pr-3"><Badge variant="outline">{q.section.replace("_", " ")}</Badge></td>
                        <td className="pr-3">{q.dimension}</td>
                        <td className="max-w-[320px] pr-3">
                          {q.title && <p className="font-semibold">{q.title}</p>}
                          <p className="truncate text-muted-foreground">{q.prompt}</p>
                        </td>
                        <td className="max-w-[220px] truncate pr-3 text-muted-foreground">
                          A: {q.optionA} · B: {q.optionB}
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button size="sm" variant="ghost" onClick={() => setQModal({ mode: "edit", draft: { ...q } })}>
                              <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                            </Button>
                            <Button size="sm" variant="ghost" className="text-rose-700" onClick={() => handleDeleteQuestion(q)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {pagedQuestions.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-muted-foreground">
                          No questions uploaded yet for <strong>{selectedLang}</strong>. Click <strong>Add question</strong> or <strong>Bulk upload CSV</strong> above.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                page={qPage}
                pageSize={qPageSize}
                total={filteredQuestions.length}
                onPageChange={setQPage}
                onPageSizeChange={(sz) => {
                  setQPageSize(sz);
                  setQPage(1);
                }}
              />
            </div>
          </SectionCard>
        </TabsContent>
      </Tabs>

      {/* Individual Content Row Add/Edit Modal */}
      <Dialog open={!!editModal} onOpenChange={(v) => !v && setEditModal(null)}>
        <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editModal?.mode === "add" ? `Add ${meta.title} item` : `Edit ${meta.title} item`}</DialogTitle>
            <DialogDescription>
              Saved records are immediately published to Student Explore &amp; Counsellor Guidance Libraries.
            </DialogDescription>
          </DialogHeader>
          {editModal && (
            <form onSubmit={handleSaveContent} className="grid gap-3 text-xs sm:grid-cols-2">
              {meta.fields.map((f) => {
                const val = editModal.draft[f.key] || "";
                const isLong =
                  f.key.toLowerCase().includes("description") ||
                  f.key.toLowerCase().includes("summary") ||
                  f.key.toLowerCase().includes("eligibility") ||
                  f.key.toLowerCase().includes("roadmap") ||
                  f.key.toLowerCase().includes("syllabus") ||
                  f.key.toLowerCase().includes("responsibilities") ||
                  f.key.toLowerCase().includes("note") ||
                  f.key.toLowerCase().includes("plan");
                return (
                  <div key={f.key} className={`space-y-1 ${isLong ? "sm:col-span-2" : ""}`}>
                    <Label>
                      {f.label} {f.key === meta.titleKey ? "*" : ""}
                    </Label>
                    {isLong ? (
                      <Textarea
                        rows={2}
                        required={f.key === meta.titleKey}
                        value={val}
                        onChange={(e) =>
                          setEditModal({ ...editModal, draft: { ...editModal.draft, [f.key]: e.target.value } })
                        }
                      />
                    ) : (
                      <Input
                        required={f.key === meta.titleKey}
                        value={val}
                        onChange={(e) =>
                          setEditModal({ ...editModal, draft: { ...editModal.draft, [f.key]: e.target.value } })
                        }
                      />
                    )}
                  </div>
                );
              })}
              <DialogFooter className="sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setEditModal(null)}>Cancel</Button>
                <Button type="submit">Save &amp; publish</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Bulk Content CSV Preview Modal */}
      <Dialog open={!!bulkPreview} onOpenChange={(v) => !v && setBulkPreview(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Confirm bulk {meta.title} upload ({bulkPreview?.rows.length || 0} rows)</DialogTitle>
            <DialogDescription>
              Choose whether to replace existing entries (strictly show only uploaded rows) or append to current entries.
            </DialogDescription>
          </DialogHeader>
          {bulkPreview && (
            <div className="space-y-3 text-xs">
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={bulkPreview.mode === "replace" ? "default" : "outline"}
                  onClick={() => setBulkPreview({ ...bulkPreview, mode: "replace" })}
                >
                  Replace catalogue (Show only uploaded)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={bulkPreview.mode === "append" ? "default" : "outline"}
                  onClick={() => setBulkPreview({ ...bulkPreview, mode: "append" })}
                >
                  Append to existing ({rows.length})
                </Button>
              </div>
              <div className="max-h-48 overflow-auto rounded-lg border p-2">
                {bulkPreview.rows.slice(0, 8).map((r, i) => (
                  <p key={i} className="border-b py-1 last:border-0">
                    <strong>{i + 1}.</strong> {r[meta.titleKey]}
                  </p>
                ))}
                {bulkPreview.rows.length > 8 && (
                  <p className="pt-1 text-muted-foreground">…and {bulkPreview.rows.length - 8} more row(s)</p>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkPreview(null)}>Cancel</Button>
            <Button onClick={confirmBulkContentUpload}>Confirm &amp; publish</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Individual Question Add / Edit Modal */}
      <Dialog open={!!qModal} onOpenChange={(v) => !v && setQModal(null)}>
        <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{qModal?.mode === "add" ? "Add assessment question" : `Edit Q${qModal?.draft.qNo}`}</DialogTitle>
            <DialogDescription>Saved into the {selectedLang} assessment bank used by Student Assessments.</DialogDescription>
          </DialogHeader>
          {qModal && (
            <form onSubmit={handleSaveQuestion} className="grid gap-3 text-xs sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Question No. *</Label>
                <Input type="number" required value={qModal.draft.qNo} onChange={(e) => setQModal({ ...qModal, draft: { ...qModal.draft, qNo: Number(e.target.value) || 1 } })} />
              </div>
              <div className="space-y-1">
                <Label>Language *</Label>
                <Input required value={qModal.draft.language} onChange={(e) => setQModal({ ...qModal, draft: { ...qModal.draft, language: e.target.value } })} />
              </div>
              <div className="space-y-1">
                <Label>Question Type *</Label>
                <select
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                  value={qModal.draft.section}
                  onChange={(e) => setQModal({ ...qModal, draft: { ...qModal.draft, section: e.target.value as any } })}
                >
                  <option value="multi_dimensional">Multi-dimensional (MBTI / VARK / Mot)</option>
                  <option value="riasec">RIASEC Interest</option>
                  <option value="aptitude">Aptitude Ability (MCQ)</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Dimension / Trait Category *</Label>
                <Input required placeholder="EI, SN, Investigative, Verbal Ability..." value={qModal.draft.dimension} onChange={(e) => setQModal({ ...qModal, draft: { ...qModal.draft, dimension: e.target.value } })} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label>Scenario Title</Label>
                <Input value={qModal.draft.title} onChange={(e) => setQModal({ ...qModal, draft: { ...qModal.draft, title: e.target.value } })} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label>Question Prompt *</Label>
                <Textarea rows={2} required value={qModal.draft.prompt} onChange={(e) => setQModal({ ...qModal, draft: { ...qModal.draft, prompt: e.target.value } })} />
              </div>
              <div className="space-y-1">
                <Label>Option A Text *</Label>
                <Input required value={qModal.draft.optionA} onChange={(e) => setQModal({ ...qModal, draft: { ...qModal.draft, optionA: e.target.value } })} />
              </div>
              <div className="space-y-1">
                <Label>Option A Trait / Code</Label>
                <Input placeholder="E, S, Visual, VA..." value={qModal.draft.aTrait} onChange={(e) => setQModal({ ...qModal, draft: { ...qModal.draft, aTrait: e.target.value } })} />
              </div>
              <div className="space-y-1">
                <Label>Option B Text *</Label>
                <Input required value={qModal.draft.optionB} onChange={(e) => setQModal({ ...qModal, draft: { ...qModal.draft, optionB: e.target.value } })} />
              </div>
              <div className="space-y-1">
                <Label>Option B Trait / Code</Label>
                <Input placeholder="I, N, Auditory, VA..." value={qModal.draft.bTrait} onChange={(e) => setQModal({ ...qModal, draft: { ...qModal.draft, bTrait: e.target.value } })} />
              </div>
              {qModal.draft.section === "aptitude" && (
                <>
                  <div className="space-y-1">
                    <Label>Option C Text</Label>
                    <Input value={qModal.draft.optionC || ""} onChange={(e) => setQModal({ ...qModal, draft: { ...qModal.draft, optionC: e.target.value } })} />
                  </div>
                  <div className="space-y-1">
                    <Label>Option D Text</Label>
                    <Input value={qModal.draft.optionD || ""} onChange={(e) => setQModal({ ...qModal, draft: { ...qModal.draft, optionD: e.target.value } })} />
                  </div>
                  <div className="space-y-1">
                    <Label>Correct Answer Option</Label>
                    <select
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                      value={qModal.draft.correctOption || "A"}
                      onChange={(e) => setQModal({ ...qModal, draft: { ...qModal.draft, correctOption: e.target.value as any } })}
                    >
                      <option value="A">Option A</option>
                      <option value="B">Option B</option>
                      <option value="C">Option C</option>
                      <option value="D">Option D</option>
                    </select>
                  </div>
                </>
              )}
              <DialogFooter className="sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setQModal(null)}>Cancel</Button>
                <Button type="submit">Save question</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Bulk Questions CSV Preview Modal */}
      <Dialog open={!!qBulkPreview} onOpenChange={(v) => !v && setQBulkPreview(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Confirm language-wise question upload</DialogTitle>
            <DialogDescription>Detected language groups in uploaded CSV:</DialogDescription>
          </DialogHeader>
          {qBulkPreview && (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap gap-2">
                {Object.entries(qBulkPreview.grouped).map(([lang, list]) => (
                  <Badge key={lang} variant="secondary">{lang}: {list.length} question(s)</Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={qBulkPreview.mode === "replace" ? "default" : "outline"}
                  onClick={() => setQBulkPreview({ ...qBulkPreview, mode: "replace" })}
                >
                  Replace language bank(s)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={qBulkPreview.mode === "append" ? "default" : "outline"}
                  onClick={() => setQBulkPreview({ ...qBulkPreview, mode: "append" })}
                >
                  Append to language bank(s)
                </Button>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setQBulkPreview(null)}>Cancel</Button>
            <Button onClick={confirmQuestionBulk}>Import questions</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
