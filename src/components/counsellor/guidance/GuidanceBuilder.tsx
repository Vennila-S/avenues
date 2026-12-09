import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Check as CheckIcon, Download, FileText, Loader2, Save, Share2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Btn, Chip, Detail, Field, Panel, inputCls, selectCls, textareaCls } from "@/components/counsellor/ui";
import { PathwayPlanEditor } from "@/components/counsellor/guidance/PathwayPlanEditor";
import { StreamExplorationEditor } from "@/components/counsellor/guidance/StreamExplorationEditor";
import { useSync } from "@/components/counsellor/SyncStatus";
import { cohortLabel, fmtDate, labelFor, todayISO, toneFor } from "@/lib/counsellor";
import { appendCounsellorAudit, notifyStudentFromPortal } from "@/lib/demoStoreOps";
import {
  resolveStudentCareerReport,
  streamExplorationOptions,
  subjectExplorationOptions,
  topClusterPathwayPlans,
  type SelectedPathwayPlan,
  type SelectedStreamOption,
  type SelectedSubjectOption,
} from "@/lib/careerReport";
import { downloadPathwayPlanPdf } from "@/lib/pathwayPlanPdf";
import { downloadStreamExplorationPdf } from "@/lib/streamExplorationPdf";

function reportDefaults(student: Record<string, any>, record: Record<string, any> | null | undefined) {
  const report = resolveStudentCareerReport({
    ...student,
    grade: student.grade,
    cohort: student.cohort,
  });
  const selectedPathways = topClusterPathwayPlans(
    report.clusterScores || [],
    report.recommendedStreamKey === "arts_humanities" ? "arts" : "undecided",
    record?.selected_pathways || null,
  );
  const selectedStreams = streamExplorationOptions(
    report.streamRecommendations,
    record?.selected_streams || null,
  );
  const selectedSubjects = subjectExplorationOptions(
    report.subjectScores,
    record?.selected_subjects || null,
  );
  const primary = report.streamRecommendations?.find((s) => s.status === "primary");
  const backup = report.streamRecommendations?.find((s) => s.status === "backup");
  const secondary = (report.clusterScores || [])
    .slice(1, 4)
    .map((c) => c.label)
    .join(", ");
  const chosen = selectedPathways.filter((row) => row.selected);
  const chosenStreams = selectedStreams.filter((row) => row.selected);

  return {
    report,
    selectedPathways,
    selectedStreams,
    selectedSubjects,
    primary_profile: record?.primary_profile || student.interest_cluster || chosen[0]?.clusterLabel || primary?.title || "",
    secondary_profiles: record?.secondary_profiles || student.secondary_clusters || secondary,
    stream_recommendations:
      record?.stream_recommendations ||
      chosenStreams.map((row) => `${row.title} (${row.statusLabel})`).join(" · ") ||
      [primary?.title && `Primary: ${primary.title}`, backup?.title && `Backup: ${backup.title}`]
        .filter(Boolean)
        .join(" · "),
    assessment_summary:
      record?.assessment_summary ||
      (student.cohort === "ix_x"
        ? `Stream mapping from assessment: primary ${primary?.title || "—"}, backup ${backup?.title || "—"}. Top subjects: ${(report.subjectScores || [])
            .slice()
            .sort((a, b) => b.score - a.score)
            .slice(0, 5)
            .map((s) => `${s.subject} (${s.score}%)`)
            .join("; ")}.`
        : `Top clusters: ${(report.clusterScores || [])
            .slice(0, 5)
            .map((c) => `${c.label} (${c.score}%)`)
            .join("; ")}. Pathway options are fetched from the assessment report (entrance exams + roadmaps).`),
  };
}

const STREAM_SECTIONS = [
  { key: "student", label: "Student & context" },
  { key: "reflection", label: "Reflection" },
  { key: "assessment", label: "Strengths & assessment" },
  { key: "streams", label: "Choose streams" },
  { key: "subjects", label: "Subjects to explore" },
  { key: "stream_edit", label: "Edit streams & subjects" },
  { key: "stream_preferences", label: "Stream preferences" },
  { key: "stream_review", label: "Review exploration" },
  { key: "next", label: "Next steps & follow-up" },
];

/** Pathway plan sections only (requirement: develop career action plans). Early context steps removed. */
const PATHWAY_SECTIONS = [
  { key: "select", label: "Choose pathways" },
  { key: "edit", label: "Edit pathways" },
  { key: "preferences", label: "Preferences" },
  { key: "review", label: "Review plan" },
  { key: "cost", label: "Duration & cost" },
  { key: "scholarships", label: "Scholarships & support" },
  { key: "steps", label: "Immediate next steps" },
  { key: "barriers", label: "Barriers & support" },
  { key: "acknowledgement", label: "Acknowledgement" },
  { key: "counsellor", label: "Counsellor details" },
];

function Text({ label, k, form, set, placeholder, hint, span }) {
  return (
    <Field label={label} hint={hint} className={span ? "sm:col-span-2" : ""}>
      <textarea
        value={form[k] || ""}
        onChange={(event) => set(k, event.target.value)}
        placeholder={placeholder}
        className={`${textareaCls} min-h-[62px]`}
      />
    </Field>
  );
}

function Line({ label, k, form, set, placeholder, type = "text", span }) {
  return (
    <Field label={label} className={span ? "sm:col-span-2" : ""}>
      <input
        type={type}
        value={form[k] || ""}
        onChange={(event) => set(k, event.target.value)}
        placeholder={placeholder}
        className={inputCls}
      />
    </Field>
  );
}

function Check({ label, k, form, set }) {
  return (
    <label className="inline-flex items-center gap-1.5 text-[11.5px]">
      <input
        type="checkbox"
        checked={Boolean(form[k])}
        onChange={(event) => set(k, event.target.checked)}
        className="h-3.5 w-3.5 rounded border-input"
      />
      {label}
    </label>
  );
}

export function GuidanceBuilder({ student, record, user, onSaved }) {
  const kind = student.cohort === "ix_x" ? "stream_exploration" : "pathway_plan";
  const sections = kind === "stream_exploration" ? STREAM_SECTIONS : PATHWAY_SECTIONS;
  const { online, saveDraft } = useSync();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [recordId, setRecordId] = useState(record?.id || null);
  const [status, setStatus] = useState(record?.status || "draft");

  const seeded = useMemo(() => reportDefaults(student, record), [student, record]);
  const [selectedPathways, setSelectedPathways] = useState<SelectedPathwayPlan[]>(() => seeded.selectedPathways);
  const [selectedStreams, setSelectedStreams] = useState<SelectedStreamOption[]>(() => seeded.selectedStreams);
  const [selectedSubjects, setSelectedSubjects] = useState<SelectedSubjectOption[]>(() => seeded.selectedSubjects);
  const [downloading, setDownloading] = useState(false);

  const [form, setForm] = useState(() => ({
    stated_interests: record?.stated_interests || student.stated_interests || "",
    career_aspirations: record?.career_aspirations || student.career_aspirations || "",
    personal_preferences: record?.personal_preferences || student.personal_considerations || "",
    academic_context: record?.academic_context || student.academic_context || "",
    student_questions: record?.student_questions || student.student_questions || "",
    assessment_summary: seeded.assessment_summary,
    primary_profile: seeded.primary_profile,
    secondary_profiles: seeded.secondary_profiles,
    aptitude_strengths: record?.aptitude_strengths || "",
    personality_preferences: record?.personality_preferences || "",
    assessment_limitations: record?.assessment_limitations || "",
    further_exploration: record?.further_exploration || "",
    exploration_themes:
      record?.exploration_themes ||
      (kind === "stream_exploration"
        ? seeded.selectedStreams
            .filter((s) => s.selected)
            .map((s) => s.title)
            .join(", ")
        : seeded.selectedPathways
            .slice(0, 3)
            .map((p) => p.clusterLabel)
            .join(", ")),
    subjects_current:
      record?.subjects_current ||
      seeded.selectedSubjects
        .filter((s) => s.selected)
        .slice(0, 6)
        .map((s) => s.subject)
        .join(", ") ||
      student.preferred_subjects ||
      "",
    combinations_to_explore:
      record?.combinations_to_explore ||
      seeded.selectedStreams
        .filter((s) => s.selected)
        .map((s) => `${s.title}: ${s.subjects.join(", ")}`)
        .join(" | "),
    stream_discussion: record?.stream_discussion || "",
    stream_recommendations: seeded.stream_recommendations,
    immediate_next_steps: record?.immediate_next_steps || "",
    duration_estimate: record?.duration_estimate || "",
    cost_estimate: record?.cost_estimate || "",
    cost_source: record?.cost_source || "",
    cost_accessed: record?.cost_accessed || "",
    cost_notes: record?.cost_notes || "",
    scholarship_1_name: record?.scholarship_1_name || "",
    scholarship_1_type: record?.scholarship_1_type || "",
    scholarship_1_eligibility: record?.scholarship_1_eligibility || "",
    scholarship_1_source: record?.scholarship_1_source || "",
    scholarship_2_name: record?.scholarship_2_name || "",
    scholarship_2_type: record?.scholarship_2_type || "",
    scholarship_2_eligibility: record?.scholarship_2_eligibility || "",
    scholarship_2_source: record?.scholarship_2_source || "",
    step_1_action: record?.step_1_action || "",
    step_1_owner: record?.step_1_owner || "",
    step_1_target: record?.step_1_target || "",
    step_1_status: record?.step_1_status || "not_started",
    step_2_action: record?.step_2_action || "",
    step_2_owner: record?.step_2_owner || "",
    step_2_target: record?.step_2_target || "",
    step_2_status: record?.step_2_status || "not_started",
    step_3_action: record?.step_3_action || "",
    step_3_owner: record?.step_3_owner || "",
    step_3_target: record?.step_3_target || "",
    step_3_status: record?.step_3_status || "not_started",
    barrier_accessibility: record?.barrier_accessibility || student.accessibility_support || "",
    barrier_financial: record?.barrier_financial || "",
    barrier_educational: record?.barrier_educational || "",
    barrier_guidance: record?.barrier_guidance || "",
    barrier_family: record?.barrier_family || "",
    barrier_referral: record?.barrier_referral || "",
    barrier_follow_up: record?.barrier_follow_up || "",
    plan_discussed: Boolean(record?.plan_discussed),
    plan_shared: Boolean(record?.plan_shared),
    student_confirmation: record?.student_confirmation || "",
    acknowledged_on: record?.acknowledged_on || "",
    accessible_copy: Boolean(record?.accessible_copy),
    student_acknowledged: Boolean(record?.student_acknowledged),
    follow_up_date: record?.follow_up_date || "",
    session_date: record?.session_date || todayISO(),
    action_status: record?.action_status || "not_started",
  }));

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const chosenPathways = useMemo(
    () => selectedPathways.filter((row) => row.selected).sort((a, b) => a.preference - b.preference),
    [selectedPathways],
  );
  const chosenStreams = useMemo(
    () => selectedStreams.filter((row) => row.selected).sort((a, b) => a.preference - b.preference),
    [selectedStreams],
  );
  const chosenSubjects = useMemo(
    () => selectedSubjects.filter((row) => row.selected).sort((a, b) => b.score - a.score),
    [selectedSubjects],
  );

  const payload = useMemo(
    () => ({
      ...form,
      kind,
      selected_pathways: selectedPathways,
      pathways: chosenPathways,
      selected_streams: selectedStreams,
      selected_subjects: selectedSubjects,
      top_clusters: (seeded.report.clusterScores || []).slice(0, 5).map((c) => c.label),
      recommended_stream: chosenStreams[0]?.title || form.stream_recommendations,
      backup_stream: chosenStreams[1]?.title || "",
      primary_profile:
        kind === "stream_exploration" ? chosenStreams[0]?.title || form.primary_profile : chosenPathways[0]?.title || form.primary_profile,
      stream_recommendations: chosenStreams.map((row) => `${row.title} (${row.statusLabel})`).join(" · ") || form.stream_recommendations,
      subjects_current: chosenSubjects.map((row) => row.subject).join(", ") || form.subjects_current,
      combinations_to_explore:
        chosenStreams.map((row) => `${row.title}: ${row.subjects.join(", ")}`).join(" | ") || form.combinations_to_explore,
      option_1_name: kind === "stream_exploration" ? chosenStreams[0]?.title || "" : chosenPathways[0]?.title || "",
      option_1_description:
        kind === "stream_exploration" ? chosenStreams[0]?.careers || "" : chosenPathways[0]?.summary || "",
      option_1_relevance:
        kind === "stream_exploration"
          ? chosenStreams[0]?.statusLabel || ""
          : chosenPathways[0]?.score != null
            ? `${chosenPathways[0].score}% cluster fit`
            : "",
      option_2_name: kind === "stream_exploration" ? chosenStreams[1]?.title || "" : chosenPathways[1]?.title || "",
      option_2_description:
        kind === "stream_exploration" ? chosenStreams[1]?.careers || "" : chosenPathways[1]?.summary || "",
      option_2_relevance:
        kind === "stream_exploration"
          ? chosenStreams[1]?.statusLabel || ""
          : chosenPathways[1]?.score != null
            ? `${chosenPathways[1].score}% cluster fit`
            : "",
      option_3_name: kind === "stream_exploration" ? chosenStreams[2]?.title || "" : chosenPathways[2]?.title || "",
      option_3_description:
        kind === "stream_exploration" ? chosenStreams[2]?.careers || "" : chosenPathways[2]?.summary || "",
      option_3_relevance:
        kind === "stream_exploration"
          ? chosenStreams[2]?.statusLabel || ""
          : chosenPathways[2]?.score != null
            ? `${chosenPathways[2].score}% cluster fit`
            : "",
      entry_subjects:
        kind === "stream_exploration"
          ? chosenSubjects.map((row) => `${row.subject} (${row.score}%)`).join(" · ")
          : chosenPathways.map((row) => `${row.title}: ${row.subjects}`).join(" | "),
      entry_exams: chosenPathways.map((row) => `${row.title}: ${row.entrance_exams}`).join(" | "),
      entry_qualifications: chosenPathways.map((row) => row.entry_qualifications).filter(Boolean).join(" | "),
      entry_eligibility: chosenPathways.map((row) => row.entry_eligibility).filter(Boolean).join(" | "),
      student_ref: student.student_ref || student.id,
      student_name: student.full_name,
      institution: student.school || "",
      district: student.district || "East Khasi Hills",
      block: student.block || "",
      cohort: student.cohort,
      class_year: student.grade || "",
      counsellor_name: user?.full_name || "Career counsellor",
      counsellor_ref: user?.email || "",
      counsellor_institution: user?.data?.institution || student.school || "",
      prepared_on: record?.prepared_on || todayISO(),
      updated_on: todayISO(),
      version: record?.version || 1,
      career_report: seeded.report,
    }),
    [
      form,
      kind,
      student,
      user,
      record,
      selectedPathways,
      chosenPathways,
      selectedStreams,
      selectedSubjects,
      chosenStreams,
      chosenSubjects,
      seeded.report,
    ],
  );

  async function save(nextStatus) {
    if (["shared", "acknowledged"].includes(nextStatus || "")) {
      if (kind === "pathway_plan" && !chosenPathways.length) {
        toast.error("Select at least one pathway from the top 5 clusters before sharing.");
        return;
      }
      if (kind === "stream_exploration" && !chosenStreams.length && !chosenSubjects.length) {
        toast.error("Select at least one stream or subject from the assessment report before sharing.");
        return;
      }
    }
    setSaving(true);
    const actionSteps = [
      form.step_1_action
        ? { step: form.step_1_action, timeline: form.step_1_target || "2–4 weeks", done: form.step_1_status === "completed" }
        : null,
      form.step_2_action
        ? { step: form.step_2_action, timeline: form.step_2_target || "1–2 months", done: form.step_2_status === "completed" }
        : null,
      form.step_3_action
        ? { step: form.step_3_action, timeline: form.step_3_target || "2–3 months", done: form.step_3_status === "completed" }
        : null,
    ].filter(Boolean);
    const summaryText =
      form.assessment_summary ||
      `Recommended ${labelFor(kind)} (${chosenPathways.map((p) => p.title).join(", ") || chosenStreams.map((s) => s.title).join(", ") || "Custom plan"})`;

    const body = {
      ...payload,
      status: nextStatus || status,
      summary: summaryText,
      ...(actionSteps.length ? { action_steps: actionSteps } : {}),
      recommended_courses: chosenPathways.map((p) => p.title).filter(Boolean),
    };
    try {
      if (!online) {
        saveDraft(`guidance-${student.student_ref}`, `${labelFor(kind)} · ${student.full_name}`, body);
        toast.success("Your draft has been saved on this device and is waiting to sync.");
        setSaving(false);
        return;
      }
      if (recordId) {
        await base44.entities.GuidanceRecord.update(recordId, body);
      } else {
        const created = await base44.entities.GuidanceRecord.create(body);
        setRecordId(created.id);
      }
      if (nextStatus) setStatus(nextStatus);
      if (student.id) {
        await base44.entities.Student.update(student.id, { pathway_status: nextStatus || status });
      }
      if (nextStatus === "shared" && student.student_ref) {
        notifyStudentFromPortal(
          student.student_ref,
          `${labelFor(kind)} Shared`,
          `${payload.counsellor_name} shared your updated pathway & next-step milestones. Open Counselling to track progress.`,
          "counselling",
        );
      }
      toast.success(
        nextStatus === "shared"
          ? "Plan marked as shared with the student"
          : nextStatus === "acknowledged"
            ? "Student acknowledgement recorded"
            : "Guidance record saved",
      );
      appendCounsellorAudit(
        payload.counsellor_name,
        "Saved guidance & action plan",
        `${student.student_ref} (${student.full_name})`,
        `${labelFor(kind)} · Status: ${body.status}`,
        { district: student.district, institution: student.school, status: body.status },
      );
      onSaved?.();
    } catch (error) {
      saveDraft(`guidance-${student.student_ref}`, `${labelFor(kind)} · ${student.full_name}`, body);
      toast.error(error?.message || "The record could not be saved. A draft is held on this device.");
    } finally {
      setSaving(false);
    }
  }

  async function savePlanOnStudentProfile(filename: string, planKind: string) {
    if (!student?.id) return;
    const entry = {
      id: `doc-${Date.now().toString(36)}`,
      kind: planKind,
      title: planKind === "stream_exploration" ? "Stream & subject exploration PDF" : "Career pathway plan PDF",
      filename,
      status,
      counsellor_name: payload.counsellor_name,
      created_date: new Date().toISOString(),
    };
    const existing = Array.isArray(student.plan_documents) ? student.plan_documents : [];
    await base44.entities.Student.update(student.id, {
      plan_documents: [entry, ...existing].slice(0, 20),
      ...(planKind === "pathway_plan" ? { pathway_status: status || "shared" } : {}),
    });
  }

  async function downloadPlan() {
    if (downloading) return;
    setDownloading(true);
    try {
      let filename = "";
      if (kind === "stream_exploration") {
        filename = await downloadStreamExplorationPdf({
          student,
          streams: selectedStreams,
          subjects: selectedSubjects,
          counsellorName: payload.counsellor_name,
          status,
          nextSteps: form.immediate_next_steps,
        });
        await savePlanOnStudentProfile(filename, "stream_exploration");
      } else {
        if (!chosenPathways.length) {
          toast.error("Select at least one pathway before downloading the plan PDF.");
          setDownloading(false);
          return;
        }
        filename = await downloadPathwayPlanPdf({
          student,
          pathways: selectedPathways,
          counsellorName: payload.counsellor_name,
          status,
          planExtras: {
            duration_estimate: form.duration_estimate,
            cost_estimate: form.cost_estimate,
            cost_notes: form.cost_notes,
            immediate_next_steps: [
              form.step_1_action,
              form.step_2_action,
              form.step_3_action,
            ]
              .filter(Boolean)
              .join("; ") || form.immediate_next_steps,
            scholarships: [form.scholarship_1_name, form.scholarship_2_name].filter(Boolean).join("; "),
          },
        });
        await savePlanOnStudentProfile(filename, "pathway_plan");
        // Keep guidance record in sync without a second toast.
        try {
          const body = { ...payload, status: status || "draft", selected_pathways: selectedPathways };
          if (recordId) await base44.entities.GuidanceRecord.update(recordId, body);
          else {
            const created = await base44.entities.GuidanceRecord.create(body);
            setRecordId(created.id);
          }
        } catch {
          // Profile save already succeeded; draft sync can retry via Save draft.
        }
      }
      toast.success(`Downloaded ${filename} · saved on student profile`);
      appendCounsellorAudit(
        payload.counsellor_name,
        "Saved guidance & action plan",
        `${student.student_ref} (${student.full_name})`,
        `${labelFor(kind)} · Status: ${body.status}`,
        { district: student.district, institution: student.school, status: body.status },
      );
      onSaved?.();
    } catch (error) {
      console.error(error);
      toast.error(error?.message || "Could not download the PDF.");
    } finally {
      setDownloading(false);
    }
  }

  const current = sections[step];

  return (
    <div className="grid gap-4 lg:grid-cols-[190px_1fr]">
      <aside className="lg:sticky lg:top-16 lg:self-start">
        <div className="rounded-lg border border-border bg-card px-2.5 py-2">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {kind === "stream_exploration" ? "Exploration record" : "Pathway plan"}
          </p>
          <p className="mt-0.5 text-[11px] font-medium">{cohortLabel(student.cohort)}</p>
          <p className="text-[10px] text-muted-foreground">{sections.length} sections</p>
        </div>
        <ol className="mt-2 space-y-0.5">
          {sections.map((section, index) => (
            <li key={section.key}>
              <button
                type="button"
                onClick={() => setStep(index)}
                className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11px] transition-colors ${
                  index === step ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-secondary"
                }`}
              >
                <span className="w-3.5 shrink-0 text-[9.5px] tabular-nums">{index + 1}</span>
                <span className="truncate">{section.label}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="mt-2 rounded-lg border border-border bg-secondary/40 px-2.5 py-2">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Status</p>
          <div className="mt-1">
            <Chip tone={toneFor(status)} dot>
              {labelFor(status)}
            </Chip>
          </div>
          <p className="mt-1 text-[9.5px] leading-snug text-muted-foreground">
            Version {payload.version} · updated {fmtDate(payload.updated_on)}
          </p>
        </div>
      </aside>

      <div className="space-y-3">
        {kind === "stream_exploration" && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10.5px] leading-relaxed text-amber-900">
            This is exploratory stream and subject guidance. It is not a final stream determination, and the student is not
            required to follow it.
          </div>
        )}

        <Panel
          eyebrow={`Section ${step + 1} of ${sections.length}`}
          title={current.label}
          action={
            <Btn variant="outline" onClick={() => save(null)} disabled={saving}>
              <Save className="h-3 w-3" aria-hidden="true" /> {saving ? "Saving…" : "Save draft"}
            </Btn>
          }
        >
          {kind === "stream_exploration" && current.key === "student" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Detail label="Student reference" value={student.student_ref} />
              <Detail label="Student name" value={student.full_name} />
              <Detail label="Institution" value={student.school || "—"} />
              <Detail label="District / block" value={`${student.district || "East Khasi Hills"} · ${student.block || "—"}`} />
              <Detail label="Cohort" value={cohortLabel(student.cohort)} />
              <Detail label="Class / year" value={student.grade || "—"} />
            </div>
          )}

          {kind === "stream_exploration" && current.key === "reflection" && (
            <div className="grid gap-2 sm:grid-cols-2">
              <Text label="Stated interests" k="stated_interests" form={form} set={set} />
              <Text label="Career aspirations" k="career_aspirations" form={form} set={set} />
              <Text label="Personal preferences" k="personal_preferences" form={form} set={set} />
              <Text label="Academic context" k="academic_context" form={form} set={set} />
              <Text label="Student's own career questions" k="student_questions" form={form} set={set} span />
            </div>
          )}

          {kind === "stream_exploration" && current.key === "assessment" && (
            <div className="space-y-2">
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[10px] leading-relaxed text-amber-900">
                Assessment results are indicative guidance only. Interpret them with the student&apos;s interests, aspirations,
                academic context and circumstances.
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Text label="Assessment findings" k="assessment_summary" form={form} set={set} span />
                <Text label="Primary interest profile" k="primary_profile" form={form} set={set} />
                <Text label="Secondary interest areas" k="secondary_profiles" form={form} set={set} />
                <Text label="Aptitude strengths" k="aptitude_strengths" form={form} set={set} />
                <Text label="Personality preferences" k="personality_preferences" form={form} set={set} />
                <Text label="Assessment limitations" k="assessment_limitations" form={form} set={set} />
                <Text label="Areas requiring further exploration" k="further_exploration" form={form} set={set} />
              </div>
            </div>
          )}

          {(current.key === "streams" ||
            current.key === "subjects" ||
            current.key === "stream_edit" ||
            current.key === "stream_preferences" ||
            current.key === "stream_review") && (
            <StreamExplorationEditor
              mode={
                current.key === "streams"
                  ? "streams"
                  : current.key === "subjects"
                    ? "subjects"
                    : current.key === "stream_edit"
                      ? "edit"
                      : current.key === "stream_preferences"
                        ? "preferences"
                        : "review"
              }
              streams={selectedStreams}
              subjects={selectedSubjects}
              onStreamsChange={setSelectedStreams}
              onSubjectsChange={setSelectedSubjects}
            />
          )}

          {current.key === "next" && (
            <div className="grid gap-2 sm:grid-cols-2">
              <Text label="Immediate next steps" k="immediate_next_steps" form={form} set={set} span />
              <Line label="Follow-up date" k="follow_up_date" form={form} set={set} type="date" />
              <div className="flex items-end">
                <Check label="Guidance acknowledged by student" k="student_acknowledged" form={form} set={set} />
              </div>
            </div>
          )}

          {(current.key === "select" ||
            current.key === "edit" ||
            current.key === "preferences" ||
            current.key === "review") && (
            <PathwayPlanEditor
              mode={current.key}
              pathways={selectedPathways}
              onChange={setSelectedPathways}
            />
          )}

          {current.key === "cost" && (
            <div className="grid gap-2 sm:grid-cols-2">
              <Line label="Expected duration" k="duration_estimate" form={form} set={set} placeholder="e.g. 3 years" />
              <Line label="Estimated cost" k="cost_estimate" form={form} set={set} placeholder="Record as an estimate" />
              <Line label="Source" k="cost_source" form={form} set={set} />
              <Line label="Information accessed on" k="cost_accessed" form={form} set={set} type="date" />
              <Text label="Relevant considerations" k="cost_notes" form={form} set={set} span />
              <p className="text-[10px] leading-snug text-muted-foreground sm:col-span-2">
                Do not state fees or admission requirements as verified unless checked against an official source. Estimated
                values stay labelled as estimates.
              </p>
            </div>
          )}

          {current.key === "scholarships" && (
            <div className="space-y-3">
              {[1, 2].map((index) => (
                <div key={index} className="rounded-lg border border-border p-2.5">
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Scholarship / support {index}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Line label="Name" k={`scholarship_${index}_name`} form={form} set={set} />
                    <Line label="Support type" k={`scholarship_${index}_type`} form={form} set={set} />
                    <Line label="Eligibility" k={`scholarship_${index}_eligibility`} form={form} set={set} />
                    <Line label="Official source" k={`scholarship_${index}_source`} form={form} set={set} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {current.key === "steps" && (
            <div className="space-y-2">
              {[1, 2, 3].map((index) => (
                <div key={index} className="grid gap-2 rounded-lg border border-border p-2.5 sm:grid-cols-4">
                  <Line label="Action" k={`step_${index}_action`} form={form} set={set} />
                  <Line label="Responsible" k={`step_${index}_owner`} form={form} set={set} />
                  <Line label="Target date" k={`step_${index}_target`} form={form} set={set} type="date" />
                  <Field label="Status">
                    <select
                      value={form[`step_${index}_status`]}
                      onChange={(event) => set(`step_${index}_status`, event.target.value)}
                      className={selectCls}
                    >
                      <option value="not_started">Not started</option>
                      <option value="in_progress">In progress</option>
                      <option value="done">Done</option>
                    </select>
                  </Field>
                </div>
              ))}
            </div>
          )}

          {current.key === "barriers" && (
            <div className="grid gap-2 sm:grid-cols-2">
              <Text label="Accessibility requirements" k="barrier_accessibility" form={form} set={set} />
              <Text label="Financial barriers" k="barrier_financial" form={form} set={set} />
              <Text label="Educational barriers" k="barrier_educational" form={form} set={set} />
              <Text label="Guidance requirements" k="barrier_guidance" form={form} set={set} />
              <Text label="Family / institutional support needs" k="barrier_family" form={form} set={set} />
              <Text label="Referral requirements" k="barrier_referral" form={form} set={set} />
              <Text label="Follow-up needs" k="barrier_follow_up" form={form} set={set} />
              <p className="text-[10px] leading-snug text-muted-foreground sm:col-span-2">
                Record only what is needed to arrange support. Do not infer sensitive personal characteristics.
              </p>
            </div>
          )}

          {current.key === "acknowledgement" && (
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex flex-col gap-2 sm:col-span-2">
                <Check label="Plan discussed with the student" k="plan_discussed" form={form} set={set} />
                <Check label="Plan shared with the student" k="plan_shared" form={form} set={set} />
                <Check label="Accessible copy provided" k="accessible_copy" form={form} set={set} />
                <Check label="Student acknowledgement recorded" k="student_acknowledged" form={form} set={set} />
              </div>
              <Line label="Date of acknowledgement" k="acknowledged_on" form={form} set={set} type="date" />
              <Text label="Student confirmation" k="student_confirmation" form={form} set={set} />
              <p className="text-[10px] leading-snug text-muted-foreground sm:col-span-2">
                Acknowledgement means the student received or discussed the plan — not that they must accept every
                recommendation.
              </p>
            </div>
          )}

          {current.key === "counsellor" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Detail label="Counsellor" value={payload.counsellor_name} />
              <Detail label="Counsellor reference" value={payload.counsellor_ref || "—"} />
              <Detail label="Institution" value={payload.counsellor_institution || "—"} />
              <Detail label="Session date" value={fmtDate(payload.session_date)} />
              <Detail label="Plan prepared" value={fmtDate(payload.prepared_on)} />
              <Detail label="Last updated" value={fmtDate(payload.updated_on)} />
            </div>
          )}
        </Panel>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-3">
          <div className="flex gap-1.5">
            <Btn variant="outline" onClick={() => setStep((value) => Math.max(0, value - 1))} disabled={step === 0}>
              Back
            </Btn>
            <Btn onClick={() => setStep((value) => Math.min(sections.length - 1, value + 1))} disabled={step === sections.length - 1}>
              Continue
            </Btn>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Btn variant="outline" onClick={downloadPlan} disabled={downloading || saving}>
              {downloading ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-3 w-3" aria-hidden="true" />
              )}
              {downloading
                ? "Preparing…"
                : kind === "stream_exploration"
                  ? "Download exploration PDF"
                  : "Download plan PDF"}
            </Btn>
            <Btn variant="outline" onClick={() => save("shared")} disabled={saving}>
              <Share2 className="h-3 w-3" aria-hidden="true" /> Mark shared
            </Btn>
            <Btn onClick={() => save("acknowledged")} disabled={saving}>
              <CheckIcon className="h-3 w-3" aria-hidden="true" /> Record acknowledgement
            </Btn>
          </div>
        </div>

        <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-muted-foreground">
          <FileText className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
          Previous versions and update history are retained. This record stays with the student through reassignment.
        </p>
      </div>
    </div>
  );
}