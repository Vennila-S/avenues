import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Check as CheckIcon, FileText, Save, Send, Share2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Btn, Chip, Detail, Field, Panel, inputCls, selectCls, textareaCls } from "@/components/counsellor/ui";
import { useSync } from "@/components/counsellor/SyncStatus";
import { cohortLabel, fmtDate, labelFor, todayISO, toneFor } from "@/lib/counsellor";

const STREAM_SECTIONS = [
  { key: "student", label: "Student & context" },
  { key: "reflection", label: "Reflection" },
  { key: "assessment", label: "Strengths & assessment" },
  { key: "subjects", label: "Subjects to explore" },
  { key: "discussion", label: "Exploration discussion" },
  { key: "next", label: "Next steps & follow-up" },
];

const PATHWAY_SECTIONS = [
  { key: "student", label: "Student reference" },
  { key: "reflection", label: "Student reflection" },
  { key: "assessment", label: "Assessment summary" },
  { key: "themes", label: "Exploration themes" },
  { key: "options", label: "Pathway options" },
  { key: "entry", label: "Entry requirements" },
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

  const [form, setForm] = useState(() => ({
    stated_interests: record?.stated_interests || student.stated_interests || "",
    career_aspirations: record?.career_aspirations || student.career_aspirations || "",
    personal_preferences: record?.personal_preferences || student.personal_considerations || "",
    academic_context: record?.academic_context || student.academic_context || "",
    student_questions: record?.student_questions || student.student_questions || "",
    assessment_summary: record?.assessment_summary || "",
    primary_profile: record?.primary_profile || student.interest_cluster || "",
    secondary_profiles: record?.secondary_profiles || student.secondary_clusters || "",
    aptitude_strengths: record?.aptitude_strengths || "",
    personality_preferences: record?.personality_preferences || "",
    assessment_limitations: record?.assessment_limitations || "",
    further_exploration: record?.further_exploration || "",
    exploration_themes: record?.exploration_themes || "",
    subjects_current: record?.subjects_current || student.preferred_subjects || "",
    combinations_to_explore: record?.combinations_to_explore || "",
    stream_discussion: record?.stream_discussion || "",
    stream_recommendations: record?.stream_recommendations || "",
    immediate_next_steps: record?.immediate_next_steps || "",
    option_1_name: record?.option_1_name || "",
    option_1_description: record?.option_1_description || "",
    option_1_relevance: record?.option_1_relevance || "",
    option_2_name: record?.option_2_name || "",
    option_2_description: record?.option_2_description || "",
    option_2_relevance: record?.option_2_relevance || "",
    option_3_name: record?.option_3_name || "",
    option_3_description: record?.option_3_description || "",
    option_3_relevance: record?.option_3_relevance || "",
    entry_subjects: record?.entry_subjects || "",
    entry_qualifications: record?.entry_qualifications || "",
    entry_exams: record?.entry_exams || "",
    entry_eligibility: record?.entry_eligibility || "",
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
    supervisor_note: record?.supervisor_note || "",
    action_status: record?.action_status || "not_started",
  }));

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const payload = useMemo(
    () => ({
      ...form,
      kind,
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
    }),
    [form, kind, student, user, record],
  );

  async function save(nextStatus) {
    setSaving(true);
    const body = { ...payload, status: nextStatus || status };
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
      if (student.id && kind === "pathway_plan") {
        await base44.entities.Student.update(student.id, { pathway_status: nextStatus || status });
      }
      toast.success("Guidance record saved");
      onSaved?.();
    } catch (error) {
      saveDraft(`guidance-${student.student_ref}`, `${labelFor(kind)} · ${student.full_name}`, body);
      toast.error(error?.message || "The record could not be saved. A draft is held on this device.");
    } finally {
      setSaving(false);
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
          {current.key === "student" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Detail label="Student reference" value={student.student_ref} />
              <Detail label="Student name" value={student.full_name} />
              <Detail label="Institution" value={student.school || "—"} />
              <Detail label="District / block" value={`${student.district || "East Khasi Hills"} · ${student.block || "—"}`} />
              <Detail label="Cohort" value={cohortLabel(student.cohort)} />
              <Detail label="Class / year" value={student.grade || "—"} />
            </div>
          )}

          {current.key === "reflection" && (
            <div className="grid gap-2 sm:grid-cols-2">
              <Text label="Stated interests" k="stated_interests" form={form} set={set} />
              <Text label="Career aspirations" k="career_aspirations" form={form} set={set} />
              <Text label="Personal preferences" k="personal_preferences" form={form} set={set} />
              <Text label="Academic context" k="academic_context" form={form} set={set} />
              <Text label="Student's own career questions" k="student_questions" form={form} set={set} span />
            </div>
          )}

          {current.key === "assessment" && (
            <div className="space-y-2">
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[10px] leading-relaxed text-amber-900">
                Assessment results are indicative guidance only. Interpret them with the student's interests, aspirations,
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

          {current.key === "subjects" && (
            <div className="grid gap-2 sm:grid-cols-2">
              <Text label="Subjects currently studied" k="subjects_current" form={form} set={set} />
              <Text label="Subject combinations to explore" k="combinations_to_explore" form={form} set={set} />
              <Text label="Identified strengths" k="aptitude_strengths" form={form} set={set} span />
            </div>
          )}

          {current.key === "discussion" && (
            <div className="grid gap-2">
              <Text label="Stream exploration discussion" k="stream_discussion" form={form} set={set} />
              <Text label="Counsellor recommendations" k="stream_recommendations" form={form} set={set} />
              <Text label="Exploration themes" k="exploration_themes" form={form} set={set} />
            </div>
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

          {current.key === "themes" && (
            <Text
              label="Topics and areas the student should explore further"
              k="exploration_themes"
              form={form}
              set={set}
              hint="Specific enough to act on: open days, subject tasters, conversations with practitioners."
            />
          )}

          {current.key === "options" && (
            <div className="space-y-3">
              {[1, 2, 3].map((index) => (
                <div key={index} className="rounded-lg border border-border p-2.5">
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Option {index}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Line label="Career / pathway name" k={`option_${index}_name`} form={form} set={set} />
                    <Line label="Why it may be relevant" k={`option_${index}_relevance`} form={form} set={set} />
                    <Text label="Description" k={`option_${index}_description`} form={form} set={set} span />
                  </div>
                </div>
              ))}
              <p className="text-[10px] leading-snug text-muted-foreground">
                Offer realistic alternatives. Never present a single pathway as compulsory.
              </p>
            </div>
          )}

          {current.key === "entry" && (
            <div className="grid gap-2 sm:grid-cols-2">
              <Text label="Required subjects" k="entry_subjects" form={form} set={set} />
              <Text label="Educational qualifications" k="entry_qualifications" form={form} set={set} />
              <Text label="Entrance / selection examinations" k="entry_exams" form={form} set={set} />
              <Text label="Eligibility criteria" k="entry_eligibility" form={form} set={set} />
            </div>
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
              <div className="sm:col-span-2">
                <Line label="Supervisor review note" k="supervisor_note" form={form} set={set} />
              </div>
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
            <Btn variant="outline" onClick={() => save("in_review")} disabled={saving}>
              <Send className="h-3 w-3" aria-hidden="true" /> Submit for review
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