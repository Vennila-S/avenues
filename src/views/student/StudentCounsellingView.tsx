"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import {
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Compass,
  Download,
  Eye,
  Lock,
  MapPin,
  MessageSquarePlus,
  Route,
  Sparkles,
  UserRound,
  Users,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { useStudent } from "@/components/student/StudentProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { StatusPill } from "@/components/common/StatusPill";
import { FilterBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requestOneOnOneSession, updateStudentAppointment } from "@/lib/demoStoreOps";
import { downloadIndividualCounsellingReport } from "@/lib/counsellingReports";
import { downloadSessionReportPdf } from "@/lib/studentAssessmentEngine";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf } from "@/lib/reportExports";
import { hasRbacPermission } from "@/lib/rbac";
import { formatDate } from "@/lib/format";

const DEFAULT_ROADMAP = [
  { phase: "Phase 1 · Explore (Now – 2 weeks)", focus: "Profile clarity & career discovery", steps: ["Review 106-question Career DNA report", "Compare 2–3 aligned careers & subject needs"] },
  { phase: "Phase 2 · Prepare (1 – 3 months)", focus: "Subject strength & skill building", steps: ["Align Class XI–XII / UG electives", "Complete 1 NSQF or digital skill short module"] },
  { phase: "Phase 3 · Achieve (3 – 12 months)", focus: "Admissions & scholarships", steps: ["Apply for CUET / NEET / State entrances on time", "Submit Post-Matric & Ishan Uday scholarship forms"] },
];

export default function StudentCounsellingView() {
  const { student, assessments, sessions, requests, guidance, followUps, groups, assignedCounsellor, toggleActionStep, refresh } = useStudent();
  const [requestOpen, setRequestOpen] = useState(false);
  const [followUpMode, setFollowUpMode] = useState(false);
  const [roomSession, setRoomSession] = useState<any | null>(null);
  const [reschedSession, setReschedSession] = useState<any | null>(null);
  const [reschedDate, setReschedDate] = useState(new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10));
  const [reschedTime, setReschedTime] = useState("11:00");
  const [reviewModal, setReviewModal] = useState<{ kind: "individual" | "group"; item: any } | null>(null);
  const [sesQuery, setSesQuery] = useState("");
  const [sesStatus, setSesStatus] = useState("all");
  const [sesMode, setSesMode] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [form, setForm] = useState({
    preferredDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
    preferredTime: "10:30",
    mode: "online" as "online" | "in_person",
    focus: "",
  });

  const filteredSessions = useMemo(() => {
    const q = sesQuery.trim().toLowerCase();
    return [...sessions]
      .filter((s) => {
        const d = String(s.scheduled_for || "").slice(0, 10);
        const textOk =
          !q ||
          `${s.session_ref || s.id} ${s.focus} ${s.counsellor_name || ""} ${s.permitted_summary || ""}`
            .toLowerCase()
            .includes(q);
        const statusOk = sesStatus === "all" || s.status === sesStatus;
        const modeOk = sesMode === "all" || s.mode === sesMode;
        const fromOk = !dateFrom || d >= dateFrom;
        const toOk = !dateTo || d <= dateTo;
        return textOk && statusOk && modeOk && fromOk && toOk;
      })
      .sort((a, b) => {
        const factor = sortDir === "asc" ? 1 : -1;
        return String(a.scheduled_for || "").localeCompare(String(b.scheduled_for || "")) * factor;
      });
  }, [sessions, sesQuery, sesStatus, sesMode, dateFrom, dateTo, sortDir]);

  if (!student) return null;

  const canViewCounselling = hasRbacPermission("student", "counselling_notes", "view");
  if (!canViewCounselling) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Permission restricted" title="Counselling, session reviews & roadmap" description="Access controlled by Super Admin RBAC Permissions." />
        <div className="rounded-2xl border border-border bg-card p-10 text-center">
          <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
          <h2 className="mt-3 font-heading text-lg font-semibold">Counselling access is currently restricted</h2>
          <p className="mt-1 text-sm text-muted-foreground">Contact your programme administrator or Super Admin to restore access.</p>
        </div>
      </div>
    );
  }

  const isVerified = student.registration_status === "verified";
  const hasCompletedAssessment = isVerified && assessments.length > 0;
  const hasAssignedCoach = Boolean(assignedCounsellor);
  const canBookCounselling = isVerified && hasCompletedAssessment && hasAssignedCoach;
  const pastSessions = sessions.filter((s) => s.status === "completed");
  const activeGuidance = guidance[0];

  function openBooking(isFollowUp = false) {
    setFollowUpMode(isFollowUp);
    setForm((prev) => ({
      ...prev,
      focus: isFollowUp ? "Follow-up on action plan & college shortlist" : "",
    }));
    setRequestOpen(true);
  }

  function handleBook(e: React.FormEvent) {
    e.preventDefault();
    if (!form.focus.trim()) return toast.error("Please enter what you want to discuss");
    requestOneOnOneSession(student, { ...form, isFollowUp: followUpMode });
    refresh();
    setRequestOpen(false);
    toast.success(followUpMode ? "Follow-up session requested" : "One-on-one counselling session requested");
  }

  async function handleDownloadSession(item: any, kind: "individual" | "group") {
    try {
      if (kind === "individual") {
        await downloadIndividualCounsellingReport(student, item, activeGuidance);
      } else {
        await downloadSessionReportPdf(student, item, "group", activeGuidance);
      }
      toast.success(`Downloaded ${kind === "group" ? "group" : "1-on-1"} session report PDF`);
    } catch {
      toast.error("Could not generate session PDF");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="One-on-one & group counselling"
        title="Counselling, session reviews & roadmap"
        description="Schedule 1-on-1 sessions, review what was discussed in individual and group sessions, track your next steps and Career Roadmap, and download any session report."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={!canBookCounselling} onClick={() => openBooking(true)}>
              <MessageSquarePlus className="mr-1.5 h-4 w-4" /> Request follow-up
            </Button>
            <Button disabled={!canBookCounselling} onClick={() => openBooking(false)}>
              <CalendarPlus className="mr-1.5 h-4 w-4" /> Schedule 1-on-1 session
            </Button>
          </div>
        }
      />

      {!canBookCounselling && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">
                {!isVerified
                  ? "M&E verification and psychometric assessment required"
                  : !hasCompletedAssessment
                    ? "Complete your 106-question assessment first"
                    : "Awaiting counsellor assignment after profiling & grouping"}
              </p>
              <p className="mt-0.5 text-amber-900">
                {!isVerified
                  ? "Your registration is still in the Registration Base pending M&E verification. Once verified into the Programme Base, you must complete the 106-question assessment."
                  : !hasCompletedAssessment
                    ? "Complete your 106-question assessment first so your psychometric profile can be generated for group and coach assignment."
                    : "Your assessment is complete! A counsellor is assigned only after psychometric profiling and cohort grouping."}
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to={!isVerified ? "/student/profile" : !hasCompletedAssessment ? "/student/assessments" : "/student/reports"}>
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              {!isVerified ? "Check verification status" : !hasCompletedAssessment ? "Take assessment now" : "View assessment report"}
            </Link>
          </Button>
        </div>
      )}

      {/* Assigned Counsellor + 1-on-1 Session History & Reviews */}
      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.45fr]">
        <SectionCard title="Assigned career coach" description="Revealed once assigned after assessment profiling">
          {assignedCounsellor ? (
            <div className="flex items-start gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <UserRound className="h-6 w-6" />
              </span>
              <div className="space-y-1 text-xs">
                <p className="text-base font-semibold">{assignedCounsellor.name}</p>
                <p className="text-muted-foreground">{assignedCounsellor.email}</p>
                <p className="text-muted-foreground">{assignedCounsellor.cell}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <Badge variant="outline">Online video</Badge>
                  <Badge variant="outline">In-person (School / Cell)</Badge>
                </div>
              </div>
            </div>
          ) : (
            <p className="py-2 text-xs leading-relaxed text-muted-foreground">
              No career coach assigned yet. Counsellor details appear here once you complete your psychometric assessment and profiling assignment.
            </p>
          )}
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-secondary/40 p-3 text-[11px] text-muted-foreground">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <span>
              You can review permitted session summaries, discussion points, next steps, and download per-session reports. Confidential counsellor notes remain restricted.
            </span>
          </div>
        </SectionCard>

        <SectionCard
          title="1-on-1 session history & reviews"
          description="Filter appointments, review discussed topics & next steps, and export individual session reports"
          action={
            filteredSessions.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadTableCsv(
                      `counselling-history-${student.student_ref}`,
                      [
                        { key: "session_ref", label: "Ref" },
                        { key: "date", label: "Date" },
                        { key: "focus", label: "Focus" },
                        { key: "mode", label: "Mode" },
                        { key: "status", label: "Status" },
                        { key: "counsellor", label: "Counsellor" },
                      ],
                      filteredSessions.map((s) => ({
                        session_ref: s.session_ref || s.id,
                        date: String(s.scheduled_for || "").slice(0, 10),
                        focus: s.focus,
                        mode: s.mode,
                        status: s.status,
                        counsellor: s.counsellor_name || assignedCounsellor?.name || "Unassigned",
                      })),
                    )
                  }
                >
                  CSV
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadTableExcel(
                      `counselling-history-${student.student_ref}`,
                      "Counselling History",
                      [
                        { key: "session_ref", label: "Ref" },
                        { key: "date", label: "Date" },
                        { key: "focus", label: "Focus" },
                        { key: "mode", label: "Mode" },
                        { key: "status", label: "Status" },
                        { key: "counsellor", label: "Counsellor" },
                      ],
                      filteredSessions.map((s) => ({
                        session_ref: s.session_ref || s.id,
                        date: String(s.scheduled_for || "").slice(0, 10),
                        focus: s.focus,
                        mode: s.mode,
                        status: s.status,
                        counsellor: s.counsellor_name || assignedCounsellor?.name || "Unassigned",
                      })),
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
                      `counselling-history-${student.student_ref}`,
                      `1-on-1 Counselling History — ${student.full_name}`,
                      `${student.student_ref} · ${student.school}`,
                      [
                        { key: "session_ref", label: "Ref" },
                        { key: "date", label: "Date" },
                        { key: "focus", label: "Focus" },
                        { key: "status", label: "Status" },
                        { key: "counsellor", label: "Counsellor" },
                      ],
                      filteredSessions.map((s) => ({
                        session_ref: s.session_ref || s.id,
                        date: String(s.scheduled_for || "").slice(0, 10),
                        focus: s.focus,
                        status: s.status,
                        counsellor: s.counsellor_name || assignedCounsellor?.name || "Unassigned",
                      })),
                    )
                  }
                >
                  PDF
                </Button>
              </div>
            ) : null
          }
        >
          <div className="space-y-3">
            {sessions.length > 0 && (
              <FilterBar
                searchValue={sesQuery}
                onSearchChange={setSesQuery}
                searchPlaceholder="Search topic, ref or summary…"
                selects={[
                  {
                    key: "status",
                    label: "Status",
                    value: sesStatus,
                    onChange: setSesStatus,
                    options: [
                      { value: "scheduled", label: "Scheduled" },
                      { value: "requested", label: "Requested" },
                      { value: "completed", label: "Completed" },
                    ],
                  },
                  {
                    key: "mode",
                    label: "Mode",
                    value: sesMode,
                    onChange: setSesMode,
                    options: [
                      { value: "video", label: "Online video" },
                      { value: "in_person", label: "In person" },
                    ],
                  },
                ]}
                dateRange={{
                  from: dateFrom,
                  to: dateTo,
                  onFromChange: setDateFrom,
                  onToChange: setDateTo,
                }}
                sort={{
                  value: "date",
                  dir: sortDir,
                  options: [{ value: "date", label: "Session date" }],
                  onChange: () => {},
                  onToggleDir: () => setSortDir((d) => (d === "asc" ? "desc" : "asc")),
                }}
                onClearAll={() => {
                  setSesQuery("");
                  setSesStatus("all");
                  setSesMode("all");
                  setDateFrom("");
                  setDateTo("");
                }}
                filteredCount={filteredSessions.length}
                totalCount={sessions.length}
              />
            )}

            {filteredSessions.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">No 1-on-1 appointments match your filters.</p>
            ) : (
              filteredSessions.map((session) => (
                <div key={session.id} className="rounded-xl border border-border p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <CalendarClock className="h-4 w-4 text-primary" />
                      <span className="font-semibold">
                        {formatDate(session.scheduled_for, "d MMM yyyy, HH:mm")}
                      </span>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {session.session_ref || session.id}
                      </Badge>
                      <StatusPill value={session.status} />
                    </div>
                    <Badge variant="secondary" className="gap-1">
                      {session.mode === "video" ? <Video className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
                      {session.mode === "video" ? "Online" : "In person"}
                    </Badge>
                  </div>

                  <p className="mt-2 text-sm font-semibold">{session.focus}</p>
                  <p className="mt-0.5 text-muted-foreground">
                    With {session.counsellor_name || assignedCounsellor?.name || "Assigned Coach"} · {session.venue_or_link || "District Career Cell"}
                  </p>

                  {/* Preview of what was discussed & next steps */}
                  {(session.permitted_summary || session.discussion_points?.length > 0) && (
                    <div className="mt-3 space-y-2 rounded-lg bg-secondary/40 p-3 text-[11.5px]">
                      {session.permitted_summary && (
                        <p><strong className="text-foreground">What was discussed:</strong> {session.permitted_summary}</p>
                      )}
                      {session.discussion_points?.length > 0 && (
                        <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">
                          {session.discussion_points.slice(0, 3).map((pt: string, i: number) => (
                            <li key={i}>{pt}</li>
                          ))}
                        </ul>
                      )}
                      {session.next_steps?.length > 0 && (
                        <p className="pt-1 text-foreground">
                          <strong>Next steps ({session.next_steps.length}):</strong>{" "}
                          {session.next_steps.map((n: any) => n.task).join(" · ")}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {session.status === "scheduled" && session.mode === "video" && (
                      <Button size="sm" variant="outline" onClick={() => setRoomSession(session)}>
                        <Video className="mr-1.5 h-3.5 w-3.5" /> Join online room
                      </Button>
                    )}
                    {(session.status === "scheduled" || session.status === "requested") && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setReschedSession(session);
                            setReschedDate(
                              String(session.scheduled_for || "").slice(0, 10) ||
                                new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10),
                            );
                            setReschedTime("11:00");
                          }}
                        >
                          Reschedule
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            updateStudentAppointment(session.id, "cancel");
                            refresh();
                            toast.success("Appointment cancelled");
                          }}
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                    <Button size="sm" variant="outline" onClick={() => setReviewModal({ kind: "individual", item: session })}>
                      <Eye className="mr-1.5 h-3.5 w-3.5" /> Full session review &amp; roadmap
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleDownloadSession(session, "individual")}>
                      <Download className="mr-1.5 h-3.5 w-3.5" /> Download session PDF
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </SectionCard>
      </div>

      {/* Group Counselling Session History & Reviews */}
      <SectionCard
        title="Group counselling session history & reviews"
        description="On-ground profile-based group sessions you attended or are scheduled for, including topics discussed, next steps and per-session PDF downloads"
      >
        {groups.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">Not currently enrolled in a group counselling session.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {groups.map((grp) => (
              <div key={grp.id} className="flex flex-col justify-between rounded-xl border p-4 text-xs">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <Users className="h-4 w-4 text-primary" /> {grp.name}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="font-mono text-[10px]">{grp.group_ref}</Badge>
                      <StatusPill value={grp.status} />
                    </div>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {grp.scheduled_date} at {grp.start_time} · {grp.venue} ({grp.block})
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge variant="secondary">Profile: {grp.profile_theme}</Badge>
                    <Badge variant={grp.myAttendance === "present" ? "default" : "outline"}>
                      Attendance: {grp.myAttendance || "scheduled"}
                    </Badge>
                  </div>

                  {(grp.common_discussion || grp.objective) && (
                    <div className="mt-3 space-y-1.5 rounded-lg bg-secondary/40 p-3 text-[11.5px]">
                      <p>
                        <strong className="text-foreground">Discussed:</strong>{" "}
                        {grp.common_discussion || grp.objective}
                      </p>
                      {grp.recommendations && (
                        <p>
                          <strong className="text-foreground">Recommendations:</strong> {grp.recommendations}
                        </p>
                      )}
                      {grp.next_steps_list?.length > 0 && (
                        <p>
                          <strong className="text-foreground">Next steps:</strong>{" "}
                          {grp.next_steps_list.map((s: any) => s.task).join(" · ")}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-2 border-t border-border/70 pt-3">
                  <Button size="sm" variant="outline" onClick={() => setReviewModal({ kind: "group", item: grp })}>
                    <Eye className="mr-1.5 h-3.5 w-3.5" /> View group review
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleDownloadSession(grp, "group")}>
                    <Download className="mr-1.5 h-3.5 w-3.5" /> Download group PDF
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {/* Career Action Plan + Student Career Roadmap + Follow-up Schedule */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title="Career roadmap & individual action plan"
          description={activeGuidance ? `Shared by ${activeGuidance.counsellor_name || assignedCounsellor.name} · Status: ${activeGuidance.status}` : "Personalised phased roadmap & next steps"}
        >
          {activeGuidance ? (
            <div className="space-y-4 text-xs">
              <p className="leading-relaxed text-muted-foreground">{activeGuidance.summary}</p>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Recommended courses</p>
                  <ul className="mt-1.5 space-y-1">
                    {(activeGuidance.recommended_courses || ["B.Sc. Nursing / Allied Health", "B.Sc. Life Sciences"]).map((c: string) => (
                      <li key={c} className="flex items-center gap-1.5">
                        <Compass className="h-3 w-3 text-primary" /> {c}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Suggested institutions</p>
                  <ul className="mt-1.5 space-y-1">
                    {(activeGuidance.recommended_institutions || ["NEIGRIHMS Shillong", "Lady Keane College"]).map((inst: string) => (
                      <li key={inst}>• {inst}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Next steps to complete (click to toggle progress)</p>
                {(activeGuidance.action_steps || []).map((st: any, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      toggleActionStep(activeGuidance.id, idx);
                      toast.success(st.done ? "Marked step as pending" : "Marked next step completed!");
                    }}
                    className="flex w-full items-start gap-2.5 rounded-lg border bg-secondary/20 p-2.5 text-left transition-colors hover:border-primary/40"
                  >
                    <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${st.done ? "text-emerald-600" : "text-muted-foreground"}`} />
                    <div>
                      <p className={`font-medium ${st.done ? "line-through text-muted-foreground" : ""}`}>{st.step}</p>
                      <p className="text-[10.5px] text-muted-foreground">Target: {st.timeline}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="py-4 text-sm text-muted-foreground">
              Your counsellor will publish your individual career action plan and roadmap here after your session.
            </p>
          )}
        </SectionCard>

        <div className="space-y-4">
          <SectionCard
            title="Phased student career roadmap"
            description="Step-by-step progression from exploration to admission"
            action={<Route className="h-4 w-4 text-primary" />}
          >
            <div className="space-y-2.5 text-xs">
              {(pastSessions[0]?.career_roadmap || DEFAULT_ROADMAP).map((ph: any) => (
                <div key={ph.phase} className="rounded-xl border p-3">
                  <p className="font-semibold text-primary">{ph.phase}</p>
                  <p className="text-[11px] font-medium">{ph.focus}</p>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11px] text-muted-foreground">
                    {(ph.steps || []).map((s: string) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="Follow-up schedule & next steps"
            description="Track follow-up milestones agreed with your counsellor"
            action={
              <Button size="sm" variant="outline" disabled={!canBookCounselling} onClick={() => openBooking(true)}>
                Request follow-up
              </Button>
            }
          >
            {followUps.length === 0 ? (
              <p className="py-3 text-xs text-muted-foreground">No follow-ups scheduled yet.</p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {followUps.map((fu) => (
                  <div key={fu.id} className="rounded-xl border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{fu.objective}</span>
                      <StatusPill value={fu.status} />
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Due: {fu.due_date} · Mode: {fu.mode?.replaceAll("_", " ")}
                    </p>
                    {fu.outcome_note && <p className="mt-1 text-[11px] text-emerald-700">{fu.outcome_note}</p>}
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      </div>

      {requests.length > 0 && (
        <SectionCard title="My session requests" description="Requests sent to your counsellor queue">
          <div className="grid gap-2.5 sm:grid-cols-2">
            {requests.map((req) => (
              <div key={req.id} className="rounded-xl border p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{req.request_ref}</span>
                  <StatusPill value={req.status} />
                </div>
                <p className="mt-1">{req.presenting_concern}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Preferred: {req.appointment_date || req.request_date} · {req.mode?.replaceAll("_", " ")}
                </p>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Full Session Review Modal (Individual or Group) */}
      <Dialog open={!!reviewModal} onOpenChange={(open) => !open && setReviewModal(null)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
          {reviewModal && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {reviewModal.kind === "group" ? "Group Counselling Session Review" : "1-on-1 Counselling Session Review"}
                </DialogTitle>
                <DialogDescription>
                  {reviewModal.kind === "group"
                    ? `${reviewModal.item.group_ref} · ${reviewModal.item.name} · ${reviewModal.item.scheduled_date}`
                    : `${reviewModal.item.session_ref || reviewModal.item.id} · ${reviewModal.item.focus}`}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                <div className="rounded-xl bg-secondary/40 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">1. What we discussed</p>
                  <p className="mt-1.5 leading-relaxed">
                    {reviewModal.kind === "group"
                      ? reviewModal.item.common_discussion || reviewModal.item.objective
                      : reviewModal.item.permitted_summary || "Session discussion summary."}
                  </p>
                  {reviewModal.item.discussion_points?.length > 0 && (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
                      {reviewModal.item.discussion_points.map((pt: string, i: number) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  )}
                  {reviewModal.kind === "group" && reviewModal.item.myParticipationNotes && (
                    <p className="mt-2 text-muted-foreground">
                      <strong>Your participation:</strong> {reviewModal.item.myParticipationNotes}
                    </p>
                  )}
                  {reviewModal.kind === "group" && reviewModal.item.myQuestionsRaised && (
                    <p className="mt-1 text-muted-foreground">
                      <strong>Questions raised:</strong> {reviewModal.item.myQuestionsRaised}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">2. Counsellor recommendations</p>
                  <p className="mt-1.5 leading-relaxed text-muted-foreground">
                    {reviewModal.item.recommendations || activeGuidance?.summary || "Follow aligned subject & college checklist."}
                  </p>
                </div>

                <div className="rounded-xl border p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">3. Steps for student to do next</p>
                  <div className="mt-2 space-y-2">
                    {(
                      (reviewModal.kind === "group" ? reviewModal.item.next_steps_list : reviewModal.item.next_steps) ||
                      activeGuidance?.action_steps?.map((s: any) => ({ task: s.step, timeline: s.timeline, done: s.done })) ||
                      []
                    ).map((st: any, idx: number) => (
                      <div key={idx} className="flex items-start gap-2 rounded-lg bg-secondary/30 p-2.5">
                        <CheckCircle2 className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${st.done ? "text-emerald-600" : "text-muted-foreground"}`} />
                        <div>
                          <p className="font-medium">{st.task}</p>
                          <p className="text-[10.5px] text-muted-foreground">{st.timeline || "Planned"}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">4. Career roadmap</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {(reviewModal.item.career_roadmap?.length ? reviewModal.item.career_roadmap : DEFAULT_ROADMAP).map((ph: any) => (
                      <div key={ph.phase} className="rounded-lg border bg-background p-2.5">
                        <p className="font-semibold text-primary">{ph.phase}</p>
                        <p className="mt-0.5 text-[11px] font-medium">{ph.focus}</p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-3.5 text-[10.5px] text-muted-foreground">
                          {(ph.steps || []).map((s: string) => <li key={s}>{s}</li>)}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setReviewModal(null)}>Close</Button>
                <Button onClick={() => handleDownloadSession(reviewModal.item, reviewModal.kind)}>
                  <Download className="mr-1.5 h-4 w-4" /> Download session PDF
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Booking Modal */}
      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{followUpMode ? "Request a follow-up session" : "Schedule 1-on-1 counselling session"}</DialogTitle>
            <DialogDescription>
              Sent directly to {assignedCounsellor.name} for confirmation.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleBook} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="c-date">Preferred date</Label>
                <Input
                  id="c-date"
                  type="date"
                  required
                  value={form.preferredDate}
                  onChange={(e) => setForm({ ...form, preferredDate: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-time">Preferred time</Label>
                <Input
                  id="c-time"
                  type="time"
                  required
                  value={form.preferredTime}
                  onChange={(e) => setForm({ ...form, preferredTime: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-mode">Session mode</Label>
              <select
                id="c-mode"
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value as "online" | "in_person" })}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="online">Online video session</option>
                <option value="in_person">In-person (School / District Career Cell)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-focus">Topic or question to discuss</Label>
              <Textarea
                id="c-focus"
                required
                rows={3}
                value={form.focus}
                onChange={(e) => setForm({ ...form, focus: e.target.value })}
                placeholder="e.g. Review my psychometric report and compare B.Sc Nursing vs Biotechnology colleges"
              />
            </div>
            <DialogFooter>
              <Button type="submit">Submit request</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reschedule Appointment Dialog */}
      <Dialog open={!!reschedSession} onOpenChange={(open) => !open && setReschedSession(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule 1-on-1 appointment</DialogTitle>
            <DialogDescription>
              Choose a new preferred date and time for {reschedSession?.focus}. Sent to {assignedCounsellor?.name || "your counsellor"} for confirmation.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!reschedSession || !reschedDate) return;
              updateStudentAppointment(reschedSession.id, "reschedule", reschedDate, reschedTime);
              refresh();
              setReschedSession(null);
              toast.success(`Requested reschedule to ${reschedDate} at ${reschedTime}`);
            }}
            className="space-y-4"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="rs-date">New date</Label>
                <Input id="rs-date" type="date" required value={reschedDate} onChange={(e) => setReschedDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rs-time">Preferred time</Label>
                <Input id="rs-time" type="time" required value={reschedTime} onChange={(e) => setReschedTime(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReschedSession(null)}>Cancel</Button>
              <Button type="submit">Confirm reschedule</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Online Room Simulation Dialog */}
      <Dialog open={!!roomSession} onOpenChange={(open) => !open && setRoomSession(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Online 1-on-1 Counselling Room</DialogTitle>
            <DialogDescription>
              {roomSession?.counsellor_name || assignedCounsellor.name} · {roomSession?.focus}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-primary/20 bg-secondary/40 p-5 text-center text-xs">
            <Video className="mx-auto h-8 w-8 text-primary" />
            <p className="mt-2 text-sm font-semibold">Live demo session room ready</p>
            <p className="mt-1 text-muted-foreground">
              Meeting link: <span className="font-mono">{roomSession?.venue_or_link}</span>
            </p>
            <p className="mt-2 text-[11px] text-muted-foreground">
              In production, video/audio connects directly with your assigned career coach and records permitted action items afterward.
            </p>
          </div>
          <DialogFooter>
            <Button onClick={() => setRoomSession(null)}>Close preview</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
