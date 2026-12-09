"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, ChevronLeft, ChevronRight, Download, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Btn, Chip, Detail, Panel } from "@/components/counsellor/ui";
import { StreamExplorationEditor } from "@/components/counsellor/guidance/StreamExplorationEditor";
import { cohortLabel, todayISO } from "@/lib/counsellor";
import {
  resolveStudentCareerReport,
  streamExplorationOptions,
  subjectExplorationOptions,
  type SelectedStreamOption,
  type SelectedSubjectOption,
} from "@/lib/careerReport";
import { guidanceSourceStudent, hasEditedCareerReport } from "@/lib/editReportPlan";
import { downloadStreamExplorationPdf } from "@/lib/streamExplorationPdf";

const STEPS = [
  { key: "student", label: "Student" },
  { key: "streams", label: "Stream recommendations" },
  { key: "subjects", label: "Subject mapping" },
  { key: "complete", label: "Complete & download" },
] as const;

type StepKey = (typeof STEPS)[number]["key"];

type Props = {
  student: Record<string, any>;
  record?: Record<string, any> | null;
  user?: Record<string, any> | null;
  onSaved?: () => void;
};

function seedFromStudent(student: Record<string, any>, record?: Record<string, any> | null) {
  const source = guidanceSourceStudent(student);
  const report = resolveStudentCareerReport({
    ...source,
    grade: student.grade,
    cohort: student.cohort,
  });
  return {
    report,
    fromEdited: hasEditedCareerReport(student),
    streams: streamExplorationOptions(report.streamRecommendations, record?.selected_streams || null),
    subjects: subjectExplorationOptions(report.subjectScores, record?.selected_subjects || null),
  };
}

/**
 * Class 9–10 only: simple stream + subject mapping.
 * Select student → review info → edit stream recommendations → pick subjects → save & download.
 */
export function StreamMappingBuilder({ student, record, user, onSaved }: Props) {
  const seeded = useMemo(() => seedFromStudent(student, record), [student, record]);
  const [step, setStep] = useState<StepKey>("student");
  const [streams, setStreams] = useState<SelectedStreamOption[]>(() => seeded.streams);
  const [subjects, setSubjects] = useState<SelectedSubjectOption[]>(() => seeded.subjects);
  const [recordId, setRecordId] = useState(record?.id || null);
  const [status, setStatus] = useState(record?.status || "draft");
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const stepIndex = STEPS.findIndex((row) => row.key === step);
  const chosenStreams = useMemo(
    () => streams.filter((row) => row.selected).sort((a, b) => a.preference - b.preference),
    [streams],
  );
  const chosenSubjects = useMemo(
    () => subjects.filter((row) => row.selected).sort((a, b) => b.score - a.score),
    [subjects],
  );

  const counsellorName = user?.full_name || "Career counsellor";

  function buildPayload(nextStatus?: string) {
    return {
      kind: "stream_exploration",
      selected_streams: streams,
      selected_subjects: subjects,
      stream_recommendations: chosenStreams.map((row) => `${row.title} (${row.statusLabel})`).join(" · "),
      subjects_current: chosenSubjects.map((row) => `${row.subject} (${row.score}%)`).join(", "),
      recommended_stream: chosenStreams[0]?.title || "",
      backup_stream: chosenStreams[1]?.title || "",
      primary_profile: chosenStreams[0]?.title || "",
      assessment_summary: seeded.fromEdited
        ? "Stream and subject mapping based on the counsellor-edited career plan."
        : "Stream and subject mapping based on the psychometric assessment report.",
      student_ref: student.student_ref || student.id,
      student_name: student.full_name,
      institution: student.school || "",
      district: student.district || "East Khasi Hills",
      block: student.block || "",
      cohort: student.cohort,
      class_year: student.grade || "",
      counsellor_name: counsellorName,
      counsellor_ref: user?.email || "",
      prepared_on: record?.prepared_on || todayISO(),
      updated_on: todayISO(),
      version: record?.version || 1,
      status: nextStatus || status,
      career_report: seeded.report,
    };
  }

  async function persist(nextStatus?: string) {
    const body = buildPayload(nextStatus);
    if (recordId) {
      await base44.entities.GuidanceRecord.update(recordId, body);
    } else {
      const created = await base44.entities.GuidanceRecord.create(body);
      setRecordId(created.id);
    }
    if (nextStatus) setStatus(nextStatus);

    if (student.id) {
      const existing = Array.isArray(student.plan_documents) ? student.plan_documents : [];
      await base44.entities.Student.update(student.id, {
        stream_guidance: {
          selected_streams: streams,
          selected_subjects: subjects,
          status: nextStatus || status,
          updated_at: new Date().toISOString(),
          updated_by: user?.email || counsellorName,
        },
        plan_documents: existing,
      });
    }
  }

  async function saveDraft() {
    setSaving(true);
    try {
      await persist();
      toast.success("Stream & subject mapping saved");
      onSaved?.();
    } catch (error: any) {
      toast.error(error?.message || "Could not save the mapping");
    } finally {
      setSaving(false);
    }
  }

  async function completeAndDownload() {
    if (!chosenStreams.length && !chosenSubjects.length) {
      toast.error("Select at least one stream or subject before completing");
      return;
    }
    setDownloading(true);
    setSaving(true);
    try {
      await persist("shared");
      const filename = await downloadStreamExplorationPdf({
        student,
        streams,
        subjects,
        counsellorName,
        status: "shared",
      });
      if (student.id) {
        const entry = {
          id: `doc-${Date.now().toString(36)}`,
          kind: "stream_exploration",
          title: "Stream & subject mapping report",
          filename,
          status: "shared",
          counsellor_name: counsellorName,
          created_date: new Date().toISOString(),
        };
        const existing = Array.isArray(student.plan_documents) ? student.plan_documents : [];
        await base44.entities.Student.update(student.id, {
          stream_guidance: {
            selected_streams: streams,
            selected_subjects: subjects,
            status: "shared",
            updated_at: new Date().toISOString(),
            updated_by: user?.email || counsellorName,
            filename,
          },
          plan_documents: [entry, ...existing].slice(0, 20),
        });
      }
      toast.success(`Report saved on student profile · downloaded ${filename}`);
      onSaved?.();
    } catch (error: any) {
      console.error(error);
      toast.error(error?.message || "Could not complete and download the report");
    } finally {
      setDownloading(false);
      setSaving(false);
    }
  }

  function goNext() {
    if (step === "streams" && !chosenStreams.length) {
      toast.error("Select at least one stream recommendation");
      return;
    }
    if (step === "subjects" && !chosenSubjects.length) {
      toast.error("Select at least one subject");
      return;
    }
    const next = STEPS[Math.min(STEPS.length - 1, stepIndex + 1)];
    if (next) setStep(next.key);
  }

  function goBack() {
    const prev = STEPS[Math.max(0, stepIndex - 1)];
    if (prev) setStep(prev.key);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10.5px] leading-relaxed text-amber-900">
        Class 9–10 only · exploratory stream and subject mapping toward Class 11. Not a final stream decision.
      </div>

      {seeded.fromEdited && (
        <div className="rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-[10.5px] leading-relaxed">
          Recommendations are seeded from the counsellor <strong>edited career plan</strong>. Original assessment stays
          unchanged.
        </div>
      )}

      <ol className="flex flex-wrap gap-1.5">
        {STEPS.map((row, index) => {
          const active = row.key === step;
          const done = index < stepIndex;
          return (
            <li key={row.key}>
              <button
                type="button"
                onClick={() => setStep(row.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] transition-colors ${
                  active
                    ? "border-primary/40 bg-primary/10 font-semibold text-primary"
                    : done
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-border bg-card text-muted-foreground hover:bg-secondary/50"
                }`}
              >
                <span className="tabular-nums">{index + 1}</span>
                {row.label}
              </button>
            </li>
          );
        })}
      </ol>

      {step === "student" && (
        <Panel
          eyebrow="Step 1"
          title="Student information"
          description="Confirm this Class 9–10 student before reviewing stream and subject recommendations."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Detail label="Student reference" value={student.student_ref || student.id} />
            <Detail label="Name" value={student.full_name} />
            <Detail label="School" value={student.school || "—"} />
            <Detail label="Class / year" value={student.grade || "—"} />
            <Detail label="Cohort" value={cohortLabel(student.cohort)} />
            <Detail
              label="District / block"
              value={`${student.district || "East Khasi Hills"} · ${student.block || "—"}`}
            />
            <Detail label="Assessment" value={student.assessment_status || "—"} />
            <Detail label="Preferred language" value={student.preferred_language || "English"} />
          </div>
        </Panel>
      )}

      {step === "streams" && (
        <Panel
          eyebrow="Step 2"
          title="Stream recommendations"
          description="Fetched from the assessment (or edited plan). Tick streams to keep, or change the selection."
          action={<Chip tone="info">{chosenStreams.length} selected</Chip>}
        >
          <StreamExplorationEditor
            mode="streams"
            streams={streams}
            subjects={subjects}
            onStreamsChange={setStreams}
            onSubjectsChange={setSubjects}
          />
        </Panel>
      )}

      {step === "subjects" && (
        <Panel
          eyebrow="Step 3"
          title="Subject mapping"
          description="Subjects with affinity scores from the assessment. Pick or edit which ones to include."
          action={<Chip tone="info">{chosenSubjects.length} selected</Chip>}
        >
          <StreamExplorationEditor
            mode="subjects"
            streams={streams}
            subjects={subjects}
            onStreamsChange={setStreams}
            onSubjectsChange={setSubjects}
          />
        </Panel>
      )}

      {step === "complete" && (
        <Panel
          eyebrow="Step 4"
          title="Complete mapping report"
          description="Review selections, then save on the student profile and download the stream & subject guidance report."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Streams selected
              </p>
              <ul className="mt-2 space-y-1.5">
                {chosenStreams.length ? (
                  chosenStreams.map((row) => (
                    <li key={row.key} className="rounded-lg border border-border px-3 py-2 text-[12px]">
                      <span className="font-medium">
                        #{row.preference} {row.title}
                      </span>
                      <span className="mt-0.5 block text-[10.5px] text-muted-foreground">{row.statusLabel}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-[12px] text-muted-foreground">None selected</li>
                )}
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Subjects selected
              </p>
              <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto pr-1">
                {chosenSubjects.length ? (
                  chosenSubjects.map((row) => (
                    <li
                      key={row.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-1.5 text-[12px]"
                    >
                      <span className="min-w-0 truncate">
                        {row.subject}
                        <span className="ml-1 text-[10px] text-muted-foreground">{row.group}</span>
                      </span>
                      <span className="tabular-nums font-medium">{row.score}%</span>
                    </li>
                  ))
                ) : (
                  <li className="text-[12px] text-muted-foreground">None selected</li>
                )}
              </ul>
            </div>
          </div>
        </Panel>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-3">
        <div className="flex gap-1.5">
          <Btn variant="outline" onClick={goBack} disabled={stepIndex === 0}>
            <ChevronLeft className="h-3 w-3" aria-hidden="true" /> Back
          </Btn>
          {step !== "complete" && (
            <Btn onClick={goNext}>
              Continue <ChevronRight className="h-3 w-3" aria-hidden="true" />
            </Btn>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Btn variant="outline" onClick={saveDraft} disabled={saving || downloading}>
            {saving && !downloading ? "Saving…" : "Save draft"}
          </Btn>
          {step === "complete" && (
            <Btn onClick={completeAndDownload} disabled={saving || downloading}>
              {downloading ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-3 w-3" aria-hidden="true" />
              )}
              {downloading ? "Preparing…" : "Save & download report"}
            </Btn>
          )}
          {status === "shared" && (
            <Chip tone="positive">
              <Check className="h-3 w-3" aria-hidden="true" /> Saved on profile
            </Chip>
          )}
        </div>
      </div>
    </div>
  );
}
