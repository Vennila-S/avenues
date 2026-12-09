"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Save,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { Loading } from "@/components/common/Loading";
import { Btn, Chip, EmptyRow, Panel, Segmented, inputCls } from "@/components/counsellor/ui";
import { downloadStudentCareerReport } from "@/lib/careerReportPdf";
import { CAREER_CLUSTER_BY_KEY, resolveStudentCareerReport } from "@/lib/careerReport";
import { cohortShort, scopedStudents } from "@/lib/counsellor";
import {
  MACRO_PROFILE_BY_KEY,
  effectiveMacroOf,
  macroForCluster,
  studentIsAssessed,
} from "@/lib/macroProfiling";
import {
  type EditedCareerPlan,
  addListItem,
  applyTopClusterChange,
  buildUpdatedCareerReport,
  collegeCatalogOptions,
  defaultEditedPlan,
  entranceCatalogOptions,
  removeListItem,
  reorderTopClusters,
  toggleListItem,
} from "@/lib/editReportPlan";
import { cn } from "@/lib/utils";

const STEPS = [
  { key: "student", label: "1 · Student" },
  { key: "clusters", label: "2 · Clusters & macro" },
  { key: "colleges", label: "3 · Colleges" },
  { key: "entrance", label: "4 · Entrance exams" },
  { key: "vocational", label: "5 · Vocational" },
  { key: "softskills", label: "6 · Soft skills" },
  { key: "submit", label: "7 · Submit" },
];

const STEP_KEYS = STEPS.map((step) => step.key);

function EditableChecklist({
  title,
  description,
  selected,
  catalog,
  onToggle,
  onAdd,
  onRemove,
  placeholder,
}: {
  title: string;
  description: string;
  selected: string[];
  catalog: string[];
  onToggle: (value: string) => void;
  onAdd: (value: string) => void;
  onRemove: (value: string) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState("");
  const extras = selected.filter((item) => !catalog.some((row) => row.toLowerCase() === item.toLowerCase()));

  return (
    <Panel eyebrow="Edit list" title={title} description={description}>
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Catalogue</p>
          <div className="max-h-[320px] space-y-1.5 overflow-y-auto pr-1">
            {catalog.length === 0 ? (
              <p className="text-[12px] text-muted-foreground">No catalogue options yet — add custom items on the right.</p>
            ) : (
              catalog.map((item) => {
                const on = selected.some((row) => row.toLowerCase() === item.toLowerCase());
                return (
                  <label
                    key={item}
                    className={cn(
                      "flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-[12px] transition-colors",
                      on ? "border-primary/40 bg-primary/5" : "border-border bg-card hover:border-primary/30",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => onToggle(item)}
                      className="mt-0.5 h-3.5 w-3.5 rounded border-input"
                    />
                    <span>{item}</span>
                  </label>
                );
              })
            )}
          </div>
        </div>

        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Selected ({selected.length})
          </p>
          <div className="mb-3 flex gap-1.5">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  if (!draft.trim()) return;
                  onAdd(draft);
                  setDraft("");
                }
              }}
              placeholder={placeholder}
              className={inputCls}
            />
            <Btn
              variant="outline"
              onClick={() => {
                if (!draft.trim()) return;
                onAdd(draft);
                setDraft("");
              }}
            >
              <Plus className="h-3 w-3" aria-hidden="true" /> Add
            </Btn>
          </div>
          {selected.length === 0 ? (
            <EmptyRow title="Nothing selected" description="Tick catalogue items or add a custom option." />
          ) : (
            <ul className="space-y-1.5">
              {selected.map((item) => (
                <li
                  key={item}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-[12px]"
                >
                  <span className="min-w-0 truncate">
                    {item}
                    {extras.includes(item) && (
                      <Chip tone="violet" className="ml-1.5">
                        Custom
                      </Chip>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemove(item)}
                    className="rounded-md p-1 text-muted-foreground hover:bg-rose-50 hover:text-rose-700"
                    aria-label={`Remove ${item}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Panel>
  );
}

export function EditReportMock() {
  const { user } = useAuth();
  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const [step, setStep] = useState("student");
  const [studentRef, setStudentRef] = useState("");
  const [plan, setPlan] = useState<EditedCareerPlan | null>(null);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  const caseload = useMemo(() => scopedStudents(studentsQ.items, user), [studentsQ.items, user]);
  const assessed = useMemo(() => caseload.filter(studentIsAssessed), [caseload]);
  const student = useMemo(
    () => assessed.find((row) => (row.student_ref || row.id) === studentRef) || null,
    [assessed, studentRef],
  );

  useEffect(() => {
    if (!student) {
      setPlan(null);
      return;
    }
    setPlan(defaultEditedPlan(student));
    // Re-seed when the selected student (or their saved plan) changes.
  }, [student]);

  const report = useMemo(() => (student ? resolveStudentCareerReport(student) : null), [student]);
  const clusters = useMemo(() => {
    if (!report) return [];
    return [...(report.clusterScores || [])].sort((a, b) => b.score - a.score);
  }, [report]);

  const macro = plan?.macro_profile_key
    ? MACRO_PROFILE_BY_KEY[plan.macro_profile_key]
    : student
      ? effectiveMacroOf(student)
      : null;

  const collegeCatalog = useMemo(() => collegeCatalogOptions(), []);
  const examCatalog = useMemo(() => entranceCatalogOptions(), []);
  const vocationalCatalog = useMemo(() => {
    if (!macro) return [];
    return [...macro.vocationalTracks];
  }, [macro?.key]);
  const softSkillCatalog = useMemo(() => {
    if (!macro) return [];
    return [...macro.softSkills];
  }, [macro?.key]);

  const filteredStudents = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return assessed;
    return assessed.filter((row) =>
      `${row.full_name} ${row.student_ref || ""} ${row.school || ""}`.toLowerCase().includes(term),
    );
  }, [assessed, query]);

  const stepIndex = STEP_KEYS.indexOf(step);

  function goNext() {
    if (step === "student" && !student) {
      toast.error("Select a student first");
      return;
    }
    if (step !== "student" && !plan) {
      toast.error("Load a student plan first");
      return;
    }
    const next = STEP_KEYS[stepIndex + 1];
    if (next) setStep(next);
  }

  function goBack() {
    const prev = STEP_KEYS[stepIndex - 1];
    if (prev) setStep(prev);
  }

  function selectStudent(ref: string) {
    setStudentRef(ref);
    setStep("clusters");
  }

  async function submitAndDownload() {
    if (!student?.id || !plan) {
      toast.error("Select a student and complete the plan first");
      return;
    }
    if (!plan.top_cluster_keys.length) {
      toast.error("Keep at least one top cluster");
      return;
    }

    setSaving(true);
    try {
      const edited_career_report = buildUpdatedCareerReport(student, plan);
      const edited_career_plan = {
        ...plan,
        macro_profile_key:
          plan.macro_profile_key || macroForCluster(plan.top_cluster_keys[0])?.key || "",
        updated_at: new Date().toISOString(),
        updated_by: user?.email || user?.full_name || "counsellor",
      };

      const filename = await downloadStudentCareerReport(
        {
          ...student,
          edited_career_plan,
          edited_career_report,
        },
        { variant: "edited" },
      );

      // Keep original career_report untouched; store the counsellor plan on the student profile.
      const docEntry = {
        id: `doc-${Date.now().toString(36)}`,
        kind: "edited_report",
        title: "Edited career action plan",
        filename,
        status: "shared",
        counsellor_name: edited_career_plan.updated_by,
        created_date: edited_career_plan.updated_at,
      };
      const existing = Array.isArray(student.plan_documents) ? student.plan_documents : [];
      await base44.entities.Student.update(student.id, {
        edited_career_plan,
        edited_career_report,
        plan_documents: [docEntry, ...existing].slice(0, 20),
      });

      studentsQ.refresh();
      toast.success(`Edited report saved on student profile · downloaded ${filename}`);
      setStep("submit");
    } catch (error: any) {
      console.error(error);
      toast.error(error?.message || "Could not save and download the report");
    } finally {
      setSaving(false);
    }
  }

  if (studentsQ.loading) return <Loading label="Loading caseload…" />;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Edit report"
        title="Action plan / edit report"
        description="Select a student, adjust top clusters and macro profile, then edit colleges, entrance exams, vocational tracks and soft skills. Submit saves to the student profile and downloads the PDF."
        actions={
          student ? (
            <Chip tone="positive">
              {student.full_name} · {student.student_ref}
            </Chip>
          ) : (
            <Chip tone="caution">No student selected</Chip>
          )
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          options={STEPS}
          value={step}
          onChange={(key) => {
            if (key !== "student" && !student) {
              toast.error("Select a student first");
              return;
            }
            setStep(key);
          }}
        />
        <div className="flex gap-1.5">
          <Btn variant="outline" onClick={goBack} disabled={stepIndex <= 0}>
            <ChevronLeft className="h-3 w-3" aria-hidden="true" /> Back
          </Btn>
          {step !== "submit" ? (
            <Btn onClick={goNext} disabled={step === "student" && !student}>
              Next <ChevronRight className="h-3 w-3" aria-hidden="true" />
            </Btn>
          ) : (
            <Btn onClick={submitAndDownload} disabled={saving || !student || !plan}>
              <Save className="h-3 w-3" aria-hidden="true" />
              {saving ? "Saving…" : "Submit & download PDF"}
            </Btn>
          )}
        </div>
      </div>

      {step === "student" && (
        <Panel
          eyebrow="Step 1"
          title="Select a student"
          description="Only assessed students in your caseload appear here."
          action={
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name or reference"
              className={`${inputCls} h-8 w-[200px]`}
              aria-label="Search students"
            />
          }
        >
          {filteredStudents.length === 0 ? (
            <EmptyRow
              title="No assessed students"
              description="Complete assessments first, then return to build the edited report."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-b border-border text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                    <th className="px-2 py-2 font-semibold">Student</th>
                    <th className="px-2 py-2 font-semibold">Institution</th>
                    <th className="px-2 py-2 font-semibold">Cohort</th>
                    <th className="px-2 py-2 font-semibold">Top cluster</th>
                    <th className="px-2 py-2 font-semibold">Macro</th>
                    <th className="px-2 py-2 font-semibold" aria-label="Select" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {filteredStudents.map((row) => {
                    const ref = row.student_ref || row.id;
                    const rowReport = resolveStudentCareerReport(row);
                    const top = rowReport.clusterScores?.[0];
                    const rowMacro = effectiveMacroOf(row);
                    const active = ref === studentRef;
                    return (
                      <tr key={row.id} className={cn(active && "bg-primary/5")}>
                        <td className="px-2 py-2.5">
                          <p className="text-[12px] font-medium">{row.full_name}</p>
                          <p className="text-[10px] text-muted-foreground">{ref}</p>
                        </td>
                        <td className="px-2 py-2.5 text-[11.5px]">{row.school || "—"}</td>
                        <td className="px-2 py-2.5 text-[11.5px]">{cohortShort(row.cohort)}</td>
                        <td className="px-2 py-2.5 text-[11.5px]">
                          {top ? `${top.label} (${top.score}%)` : "—"}
                        </td>
                        <td className="px-2 py-2.5">
                          <Chip tone={rowMacro ? "info" : "neutral"}>{rowMacro?.shortLabel || "—"}</Chip>
                        </td>
                        <td className="px-2 py-2.5 text-right">
                          <Btn variant={active ? "default" : "outline"} onClick={() => selectStudent(ref)}>
                            {active ? "Selected" : "Select"}
                          </Btn>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {step === "clusters" && student && plan && (
        <div className="space-y-4">
          <Panel
            eyebrow="Step 2"
            title="Cluster scores & macro profile"
            description="Change the top clusters to reshape the macro profile. Soft skills and vocational defaults follow the macro."
            action={
              macro ? (
                <Chip tone="ember">
                  Macro {macro.number} · {macro.shortLabel}
                </Chip>
              ) : null
            }
          >
            {macro && (
              <div className="mb-4 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
                <p className="text-[12.5px] font-semibold text-foreground">
                  {macro.shortLabel} — {macro.label}
                </p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{macro.blurb}</p>
                <p className="mt-2 text-[10.5px] text-muted-foreground">
                  Driven by top cluster:{" "}
                  <span className="font-medium text-foreground">
                    {CAREER_CLUSTER_BY_KEY[plan.top_cluster_keys[0]]?.label || "—"}
                  </span>
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="min-w-0">
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  All assessment clusters
                </p>
                <div className="max-h-[420px] space-y-1 overflow-y-auto pr-1">
                  {clusters.map((row) => {
                    const inTop = plan.top_cluster_keys.includes(row.key);
                    const rank = plan.top_cluster_keys.indexOf(row.key);
                    return (
                      <div
                        key={row.key}
                        className={cn(
                          "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2",
                          inTop ? "border-primary/35 bg-primary/5" : "border-border bg-card",
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[12px] font-medium">{row.label}</p>
                            {inTop && (
                              <Chip tone="positive">
                                <Star className="h-2.5 w-2.5" aria-hidden="true" /> Top #{rank + 1}
                              </Chip>
                            )}
                            {macroForCluster(row.key)?.shortLabel && (
                              <Chip tone="neutral">{macroForCluster(row.key)?.shortLabel}</Chip>
                            )}
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                            <div className="h-full rounded-full bg-primary/80" style={{ width: `${row.score}%` }} />
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="tabular-nums text-[12px] font-semibold">{row.score}%</span>
                          {inTop ? (
                            <Btn variant="outline" onClick={() => setPlan(applyTopClusterChange(plan, row.key, "make_top"))}>
                              Make #1
                            </Btn>
                          ) : (
                            <Btn
                              variant="outline"
                              onClick={() => setPlan(applyTopClusterChange(plan, row.key, "promote"))}
                              disabled={plan.top_cluster_keys.length >= 5}
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" /> Add to top
                            </Btn>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="min-w-0">
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Top clusters (order = preference)
                </p>
                <ol className="space-y-1.5">
                  {plan.top_cluster_keys.map((key, index) => {
                    const score = clusters.find((row) => row.key === key)?.score;
                    return (
                      <li
                        key={key}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-card px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="text-[12px] font-medium">
                            #{index + 1} {CAREER_CLUSTER_BY_KEY[key]?.label || key}
                          </p>
                          <p className="text-[10.5px] text-muted-foreground">
                            {typeof score === "number" ? `${score}%` : "—"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Btn
                            variant="ghost"
                            onClick={() => setPlan(reorderTopClusters(plan, index, index - 1))}
                            disabled={index === 0}
                            aria-label="Move up"
                          >
                            <ArrowUp className="h-3 w-3" aria-hidden="true" />
                          </Btn>
                          <Btn
                            variant="ghost"
                            onClick={() => setPlan(reorderTopClusters(plan, index, index + 1))}
                            disabled={index === plan.top_cluster_keys.length - 1}
                            aria-label="Move down"
                          >
                            <ArrowDown className="h-3 w-3" aria-hidden="true" />
                          </Btn>
                          <Btn
                            variant="outline"
                            onClick={() => setPlan(applyTopClusterChange(plan, key, "demote"))}
                            disabled={plan.top_cluster_keys.length <= 1}
                          >
                            <X className="h-3 w-3" aria-hidden="true" /> Remove
                          </Btn>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </Panel>
        </div>
      )}

      {step === "colleges" && plan && (
        <EditableChecklist
          title="Colleges"
          description="Add, keep or remove college options for this student's edited report."
          selected={plan.colleges}
          catalog={collegeCatalog}
          placeholder="Add a college name"
          onToggle={(value) => setPlan({ ...plan, colleges: toggleListItem(plan.colleges, value) })}
          onAdd={(value) => setPlan({ ...plan, colleges: addListItem(plan.colleges, value) })}
          onRemove={(value) => setPlan({ ...plan, colleges: removeListItem(plan.colleges, value) })}
        />
      )}

      {step === "entrance" && plan && (
        <EditableChecklist
          title="Entrance exams"
          description="Select, add or remove entrance exam options linked to the plan."
          selected={plan.entrance_exams}
          catalog={examCatalog}
          placeholder="Add an entrance exam"
          onToggle={(value) => setPlan({ ...plan, entrance_exams: toggleListItem(plan.entrance_exams, value) })}
          onAdd={(value) => setPlan({ ...plan, entrance_exams: addListItem(plan.entrance_exams, value) })}
          onRemove={(value) => setPlan({ ...plan, entrance_exams: removeListItem(plan.entrance_exams, value) })}
        />
      )}

      {step === "vocational" && plan && (
        <EditableChecklist
          title="Vocational studies"
          description="Tracks follow the macro profile by default — tick to keep, or add custom options."
          selected={plan.vocational}
          catalog={vocationalCatalog}
          placeholder="Add a vocational / skill track"
          onToggle={(value) => setPlan({ ...plan, vocational: toggleListItem(plan.vocational, value) })}
          onAdd={(value) => setPlan({ ...plan, vocational: addListItem(plan.vocational, value) })}
          onRemove={(value) => setPlan({ ...plan, vocational: removeListItem(plan.vocational, value) })}
        />
      )}

      {step === "softskills" && plan && (
        <EditableChecklist
          title="Soft skills"
          description="Behavioral readiness skills for the selected macro. Select, add or remove before submitting."
          selected={plan.soft_skills}
          catalog={softSkillCatalog}
          placeholder="Add a soft skill"
          onToggle={(value) => setPlan({ ...plan, soft_skills: toggleListItem(plan.soft_skills, value) })}
          onAdd={(value) => setPlan({ ...plan, soft_skills: addListItem(plan.soft_skills, value) })}
          onRemove={(value) => setPlan({ ...plan, soft_skills: removeListItem(plan.soft_skills, value) })}
        />
      )}

      {step === "submit" && student && plan && (
        <Panel
          eyebrow="Step 7"
          title="Review, save & download"
          description="Submitting writes this plan onto the student profile and downloads the assessment PDF."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border px-3 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Student</p>
              <p className="mt-1 text-[13px] font-medium">{student.full_name}</p>
              <p className="text-[11px] text-muted-foreground">
                {student.student_ref} · {student.school || "—"}
              </p>
            </div>
            <div className="rounded-xl border border-border px-3 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Macro</p>
              <p className="mt-1 text-[13px] font-medium">{macro ? `${macro.shortLabel} — ${macro.label}` : "—"}</p>
              <p className="text-[11px] text-muted-foreground">
                Top cluster: {CAREER_CLUSTER_BY_KEY[plan.top_cluster_keys[0]]?.label || "—"}
              </p>
            </div>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Top clusters", items: plan.top_cluster_keys.map((key) => CAREER_CLUSTER_BY_KEY[key]?.label || key) },
              { label: "Colleges", items: plan.colleges },
              { label: "Entrance exams", items: plan.entrance_exams },
              { label: "Vocational", items: plan.vocational },
              { label: "Soft skills", items: plan.soft_skills },
            ].map((block) => (
              <div key={block.label} className="rounded-xl border border-border px-3 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {block.label} ({block.items.length})
                </p>
                <ul className="mt-1.5 space-y-1 text-[11.5px] leading-snug">
                  {block.items.length === 0 ? (
                    <li className="text-muted-foreground">None selected</li>
                  ) : (
                    block.items.slice(0, 6).map((item) => <li key={item}>• {item}</li>)
                  )}
                  {block.items.length > 6 && (
                    <li className="text-muted-foreground">+{block.items.length - 6} more</li>
                  )}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap justify-end gap-1.5">
            <Btn variant="outline" onClick={() => setStep("softskills")}>
              <ChevronLeft className="h-3 w-3" aria-hidden="true" /> Back to soft skills
            </Btn>
            <Btn onClick={submitAndDownload} disabled={saving}>
              {saving ? (
                "Saving…"
              ) : (
                <>
                  <Download className="h-3 w-3" aria-hidden="true" /> Submit & download PDF
                </>
              )}
            </Btn>
          </div>

          {student.edited_career_plan?.updated_at && (
            <p className="mt-3 flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
              <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
              Last saved {new Date(student.edited_career_plan.updated_at).toLocaleString("en-IN")}
              {student.edited_career_plan.updated_by ? ` · ${student.edited_career_plan.updated_by}` : ""}
            </p>
          )}
        </Panel>
      )}

      {step !== "student" && !student && (
        <EmptyRow title="Select a student first" description="Go back to step 1 to choose someone from your caseload." />
      )}
    </div>
  );
}
