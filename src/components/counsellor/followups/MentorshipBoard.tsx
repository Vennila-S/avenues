import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarPlus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Btn, Chip, EmptyRow, Field, Panel, inputCls, selectCls, textareaCls } from "@/components/counsellor/ui";
import { InsetList, InsetListItem } from "@/components/common/InsetList";
import { KpiFigure } from "@/components/common/KpiFigure";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { addDaysISO, cohortShort, fmtDate, isBeforeToday, labelFor, toneFor } from "@/lib/counsellor";

export function MentorshipBoard({ events, students, onChanged }) {
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState("");
  const [participation, setParticipation] = useState({ participants_attended: 0, feedback_summary: "", outcome: "", follow_up_needed: false });
  const [form, setForm] = useState({
    title: "",
    institution: "",
    cohort: "xi_xii",
    event_date: addDaysISO(10),
    start_time: "11:00",
    mode: "in_person",
    mentor_name: "",
    participants_planned: 20,
  });

  const counts = useMemo(
    () => ({
      planned: events.filter((event) => event.status === "planned").length,
      completed: events.filter((event) => event.status === "completed").length,
      upcoming: events.filter((event) => event.status === "planned" && !isBeforeToday(event.event_date)).length,
      attended: events.reduce((sum, event) => sum + (event.participants_attended || 0), 0),
    }),
    [events],
  );

  const institutions = useMemo(
    () => [...new Set(students.map((student) => student.school).filter(Boolean))].sort(),
    [students],
  );

  async function create() {
    if (!form.title.trim()) {
      toast.error("Add a title for the mentorship activity");
      return;
    }
    setSaving(true);
    try {
      await base44.entities.MentorshipEvent.create({
        ...form,
        district: "East Khasi Hills",
        status: "planned",
        participants_attended: 0,
      });
      toast.success("Mentorship activity scheduled");
      setAdding(false);
      setForm({ ...form, title: "", mentor_name: "" });
      onChanged?.();
    } catch (error) {
      toast.error(error?.message || "The mentorship activity could not be saved");
    } finally {
      setSaving(false);
    }
  }

  async function record(event) {
    setSaving(true);
    try {
      await base44.entities.MentorshipEvent.update(event.id, {
        ...participation,
        status: "completed",
      });
      toast.success("Participation and feedback recorded");
      setEditing("");
      onChanged?.();
    } catch (error) {
      toast.error(error?.message || "The participation record could not be saved");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="avenues-grid-kpi">
        {[
          { label: "Events planned", value: counts.planned, tone: "info" },
          { label: "Events completed", value: counts.completed, tone: "positive" },
          { label: "Upcoming activities", value: counts.upcoming, tone: "ember" },
          { label: "Students attended", value: counts.attended, tone: "violet" },
        ].map((item) => (
          <KpiFigure key={item.label} tone={item.tone} label={item.label} value={item.value} size="lg" />
        ))}
      </div>
      <PageRoleSummary>
        Mentorship activities — schedule institution-led events, record attendance and outcomes, and note any follow-up needed.
      </PageRoleSummary>

      <button
        type="button"
        onClick={() => setAdding((value) => !value)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-dashed border-[#B35D2D]/40 bg-[#FFF8F0] px-4 py-2.5 text-[11.5px] font-medium text-[#4A2410] transition-colors hover:border-[#B35D2D] hover:text-[#B35D2D]"
      >
        <span className="inline-flex items-center gap-1.5">
          <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Schedule a mentorship activity
        </span>
        <span className="text-[10px]">Institution-led where possible</span>
      </button>

      {adding && (
        <Panel eyebrow="New activity" title="Schedule mentorship">
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Title">
              <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className={inputCls} />
            </Field>
            <Field label="Institution">
              <select value={form.institution} onChange={(event) => setForm({ ...form, institution: event.target.value })} className={selectCls}>
                <option value="">Select an institution</option>
                {institutions.map((institution) => (
                  <option key={institution} value={institution}>
                    {institution}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Cohort">
              <select value={form.cohort} onChange={(event) => setForm({ ...form, cohort: event.target.value })} className={selectCls}>
                <option value="ix_x">Classes IX–X</option>
                <option value="xi_xii">Classes XI–XII</option>
                <option value="college">College</option>
                <option value="mixed">Mixed cohort</option>
              </select>
            </Field>
            <Field label="Mentor">
              <input
                value={form.mentor_name}
                onChange={(event) => setForm({ ...form, mentor_name: event.target.value })}
                placeholder="Mentor assigned"
                className={inputCls}
              />
            </Field>
            <Field label="Date">
              <input type="date" value={form.event_date} onChange={(event) => setForm({ ...form, event_date: event.target.value })} className={inputCls} />
            </Field>
            <Field label="Start time">
              <input type="time" value={form.start_time} onChange={(event) => setForm({ ...form, start_time: event.target.value })} className={inputCls} />
            </Field>
            <Field label="Mode">
              <select value={form.mode} onChange={(event) => setForm({ ...form, mode: event.target.value })} className={selectCls}>
                <option value="in_person">In person</option>
                <option value="online">Online</option>
              </select>
            </Field>
            <Field label="Participants planned">
              <input
                type="number"
                min="0"
                value={form.participants_planned}
                onChange={(event) => setForm({ ...form, participants_planned: Number(event.target.value) })}
                className={inputCls}
              />
            </Field>
          </div>
          <div className="mt-2 flex justify-end gap-1.5">
            <Btn variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Btn>
            <Btn onClick={create} disabled={saving}>
              Schedule activity
            </Btn>
          </div>
        </Panel>
      )}

      <Panel title="Activities and participation" description="Mentorship events with participation and feedback">
        {events.length === 0 ? (
          <EmptyRow title="No mentorship activities yet" description="Schedule an activity with an institution to begin tracking participation and feedback." />
        ) : (
          <InsetList className="max-h-[28rem] overflow-y-auto">
            {events.map((event) => (
              <InsetListItem key={event.id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-[#4A2410]">{event.title}</p>
                    <p className="text-[10.5px] text-muted-foreground">
                      {event.institution} · {fmtDate(event.event_date)} · {event.mentor_name || "Mentor to be assigned"}
                    </p>
                    <p className="text-[9.5px] text-muted-foreground">
                      {event.status === "completed"
                        ? `${event.participants_attended || 0}/${event.participants_planned || 0} attended`
                        : `${event.participants_planned || 0} planned`}
                      {" · "}
                      {cohortShort(event.cohort === "mixed" ? "" : event.cohort) || "Mixed"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Chip tone={toneFor(event.status)} dot>
                      {labelFor(event.status)}
                    </Chip>
                    {event.status === "planned" && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(editing === event.id ? "" : event.id);
                          setParticipation({
                            participants_attended: event.participants_planned || 0,
                            feedback_summary: event.feedback_summary || "",
                            outcome: event.outcome || "",
                            follow_up_needed: Boolean(event.follow_up_needed),
                          });
                        }}
                        className="rounded-lg border border-[#B35D2D]/40 bg-[#FFF8F0] px-2 py-1 text-[10.5px] font-semibold text-[#4A2410] hover:border-[#B35D2D]"
                      >
                        Record participation
                      </button>
                    )}
                  </div>
                </div>

                {event.feedback_summary && event.status === "completed" && (
                  <p className="mt-2 rounded-lg border border-[#B35D2D]/20 bg-[#FFF8F0] px-2 py-1.5 text-[10.5px] leading-relaxed text-muted-foreground">
                    Feedback: {event.feedback_summary}
                  </p>
                )}

                {editing === event.id && (
                  <div className="mt-2 grid gap-2 rounded-xl border border-[#B35D2D]/30 bg-[#FFF1E1]/60 p-2.5 sm:grid-cols-2">
                    <Field label="Students attended">
                      <input
                        type="number"
                        min="0"
                        value={participation.participants_attended}
                        onChange={(event2) => setParticipation({ ...participation, participants_attended: Number(event2.target.value) })}
                        className={inputCls}
                      />
                    </Field>
                    <Field label="Feedback summary">
                      <input
                        value={participation.feedback_summary}
                        onChange={(event2) => setParticipation({ ...participation, feedback_summary: event2.target.value })}
                        className={inputCls}
                      />
                    </Field>
                    <Field label="Outcome" className="sm:col-span-2">
                      <textarea
                        value={participation.outcome}
                        onChange={(event2) => setParticipation({ ...participation, outcome: event2.target.value })}
                        className={textareaCls}
                      />
                    </Field>
                    <label className="inline-flex items-center gap-1.5 text-[11px] sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={participation.follow_up_needed}
                        onChange={(event2) => setParticipation({ ...participation, follow_up_needed: event2.target.checked })}
                        className="h-3.5 w-3.5 rounded border-input"
                      />
                      Students need individual follow-up
                    </label>
                    <div className="sm:col-span-2">
                      <Btn onClick={() => record(event)} disabled={saving}>
                        Save participation record
                      </Btn>
                    </div>
                  </div>
                )}
              </InsetListItem>
            ))}
          </InsetList>
        )}
      </Panel>
    </div>
  );
}