"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import {
  CalendarPlus,
  CheckCircle2,
  Download,
  Eye,
  Lock,
  MapPin,
  MessageSquarePlus,
  Sparkles,
  UserRound,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { useStudent } from "@/components/student/StudentProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { StatusPill } from "@/components/common/StatusPill";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { requestOneOnOneSession, updateStudentAppointment } from "@/lib/demoStoreOps";
import { downloadIndividualCounsellingReport } from "@/lib/counsellingReports";
import { downloadSessionReportPdf } from "@/lib/studentAssessmentEngine";
import { hasRbacPermission } from "@/lib/rbac";
import { formatDate } from "@/lib/format";

const DEFAULT_ROADMAP = [
  { phase: "Phase 1 · Explore (Now – 2 weeks)", focus: "Profile clarity & career discovery", steps: ["Review 106-question Career DNA report", "Compare 2–3 aligned careers & subject needs"] },
  { phase: "Phase 2 · Prepare (1 – 3 months)", focus: "Subject strength & skill building", steps: ["Align Class XI–XII / UG electives", "Complete 1 NSQF or digital skill short module"] },
  { phase: "Phase 3 · Achieve (3 – 12 months)", focus: "Admissions & scholarships", steps: ["Apply for CUET / NEET / State entrances on time", "Submit Post-Matric & Ishan Uday scholarship forms"] },
];

export default function StudentCounsellingView() {
  const { student, assessments, sessions, requests, guidance, followUps, groups, assignedCounsellor, refresh } = useStudent();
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
  const [sesPage, setSesPage] = useState(1);
  const [sesPageSize, setSesPageSize] = useState(8);
  const [grpQuery, setGrpQuery] = useState("");
  const [grpStatus, setGrpStatus] = useState("all");
  const [grpDateFrom, setGrpDateFrom] = useState("");
  const [grpDateTo, setGrpDateTo] = useState("");
  const [grpSortDir, setGrpSortDir] = useState<"asc" | "desc">("desc");
  const [grpPage, setGrpPage] = useState(1);
  const [grpPageSize, setGrpPageSize] = useState(8);
  const [reqQuery, setReqQuery] = useState("");
  const [reqStatus, setReqStatus] = useState("all");
  const [reqPage, setReqPage] = useState(1);
  const [reqPageSize, setReqPageSize] = useState(8);
  const [fuQuery, setFuQuery] = useState("");
  const [fuStatus, setFuStatus] = useState("all");
  const [fuPage, setFuPage] = useState(1);
  const [fuPageSize, setFuPageSize] = useState(8);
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
        const modeOk =
          sesMode === "all" ||
          s.mode === sesMode ||
          (sesMode === "online" && (s.mode === "online" || s.mode === "video")) ||
          (sesMode === "video" && (s.mode === "online" || s.mode === "video"));
        const fromOk = !dateFrom || d >= dateFrom;
        const toOk = !dateTo || d <= dateTo;
        return textOk && statusOk && modeOk && fromOk && toOk;
      })
      .sort((a, b) => {
        const factor = sortDir === "asc" ? 1 : -1;
        return String(a.scheduled_for || "").localeCompare(String(b.scheduled_for || "")) * factor;
      });
  }, [sessions, sesQuery, sesStatus, sesMode, dateFrom, dateTo, sortDir]);

  const filteredGroups = useMemo(() => {
    const q = grpQuery.trim().toLowerCase();
    return [...groups]
      .filter((g) => {
        const d = String(g.completed_on || g.scheduled_date || "").slice(0, 10);
        const textOk =
          !q ||
          `${g.name} ${g.group_ref} ${g.venue || ""} ${g.profile_theme || ""} ${g.objective || ""}`
            .toLowerCase()
            .includes(q);
        const statusOk = grpStatus === "all" || g.status === grpStatus;
        const fromOk = !grpDateFrom || d >= grpDateFrom;
        const toOk = !grpDateTo || d <= grpDateTo;
        return textOk && statusOk && fromOk && toOk;
      })
      .sort((a, b) => {
        const factor = grpSortDir === "asc" ? 1 : -1;
        return String(a.completed_on || a.scheduled_date || "").localeCompare(String(b.completed_on || b.scheduled_date || "")) * factor;
      });
  }, [groups, grpQuery, grpStatus, grpDateFrom, grpDateTo, grpSortDir]);

  const filteredRequests = useMemo(() => {
    const q = reqQuery.trim().toLowerCase();
    return [...requests]
      .filter((r) => {
        const textOk =
          !q ||
          `${r.request_ref} ${r.presenting_concern || ""} ${r.status || ""} ${r.mode || ""}`
            .toLowerCase()
            .includes(q);
        const statusOk = reqStatus === "all" || r.status === reqStatus;
        return textOk && statusOk;
      });
  }, [requests, reqQuery, reqStatus]);

  const filteredFollowUps = useMemo(() => {
    const q = fuQuery.trim().toLowerCase();
    return [...followUps]
      .filter((f) => {
        const textOk =
          !q ||
          `${f.objective || ""} ${f.status || ""} ${f.mode || ""} ${f.outcome_note || ""}`
            .toLowerCase()
            .includes(q);
        const statusOk = fuStatus === "all" || f.status === fuStatus;
        return textOk && statusOk;
      });
  }, [followUps, fuQuery, fuStatus]);

  const pagedSessions = filteredSessions.slice((sesPage - 1) * sesPageSize, sesPage * sesPageSize);
  const pagedGroups = filteredGroups.slice((grpPage - 1) * grpPageSize, grpPage * grpPageSize);
  const pagedRequests = filteredRequests.slice((reqPage - 1) * reqPageSize, reqPage * reqPageSize);
  const pagedFollowUps = filteredFollowUps.slice((fuPage - 1) * fuPageSize, fuPage * fuPageSize);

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
        title="Counselling & session reviews"
        description="View your assigned career coach, schedule 1-on-1 sessions, and review group counselling sessions."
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

      <Tabs defaultValue="coach" className="space-y-4">
        <TabsList className="h-auto flex-wrap justify-start gap-1 rounded-xl border border-border/80 bg-secondary/50 p-1.5">
          <TabsTrigger value="coach" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Assign coach
          </TabsTrigger>
          <TabsTrigger value="sessions" className="rounded-lg data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
            1-on-1 sessions ({sessions.length})
          </TabsTrigger>
          <TabsTrigger value="groups" className="rounded-lg data-[state=active]:bg-violet-600 data-[state=active]:text-white">
            Group counselling sessions ({groups.length})
          </TabsTrigger>
          <TabsTrigger value="requests" className="rounded-lg data-[state=active]:bg-sky-600 data-[state=active]:text-white">
            Session request ({requests.length})
          </TabsTrigger>
          <TabsTrigger value="followups" className="rounded-lg data-[state=active]:bg-amber-600 data-[state=active]:text-white">
            Request follow-up ({followUps.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="coach" className="space-y-4">
          <SectionCard
            tone="ember"
            title="Assigned career coach"
            description="Your counsellor / career coach for 1-on-1 and group sessions"
            action={
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" disabled={!canBookCounselling} onClick={() => openBooking(false)}>
                  <CalendarPlus className="mr-1.5 h-3.5 w-3.5" /> Schedule 1-on-1
                </Button>
                <Button size="sm" variant="outline" disabled={!canBookCounselling} onClick={() => openBooking(true)}>
                  <MessageSquarePlus className="mr-1.5 h-3.5 w-3.5" /> Request follow-up
                </Button>
              </div>
            }
          >
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] table-fixed text-left text-xs">
                  <colgroup>
                    <col className="w-[22%]" />
                    <col className="w-[22%]" />
                    <col className="w-[16%]" />
                    <col className="w-[16%]" />
                    <col className="w-[10%]" />
                    <col className="w-[14%]" />
                  </colgroup>
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="px-3 py-2.5 align-middle font-medium">Coach</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Email</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Contact</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Modes</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Status</th>
                      <th className="px-3 py-2.5 align-middle text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignedCounsellor ? (
                      <tr className="border-b last:border-0">
                        <td className="px-3 py-3 align-middle">
                          <div className="flex items-center gap-2">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-700">
                              <UserRound className="h-4 w-4" />
                            </span>
                            <span className="font-medium">{assignedCounsellor.name}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3 align-middle text-muted-foreground">{assignedCounsellor.email || "—"}</td>
                        <td className="px-3 py-3 align-middle text-muted-foreground">{assignedCounsellor.cell || "—"}</td>
                        <td className="px-3 py-3 align-middle">
                          <Badge variant="outline">{assignedCounsellor.mode || "Online · In person"}</Badge>
                        </td>
                        <td className="px-3 py-3 align-middle">
                          <Badge>Assigned</Badge>
                        </td>
                        <td className="px-3 py-3 align-middle text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1">
                            <Button size="sm" variant="ghost" className="h-7 px-2" disabled={!canBookCounselling} onClick={() => openBooking(false)}>
                              Schedule
                            </Button>
                            <Button size="sm" variant="outline" className="h-7 px-2" disabled={!canBookCounselling} onClick={() => openBooking(true)}>
                              Follow-up
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      <tr>
                        <td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">
                          No career coach assigned yet. Details appear after assessment, psychometric profiling and assignment.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="flex items-start gap-2 rounded-xl bg-secondary/40 p-3 text-[11px] text-muted-foreground">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                You can review permitted summaries and next steps. Confidential counsellor notes stay restricted.
              </p>
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="sessions" className="space-y-4">
          <SectionCard
            tone="emerald"
            title={`1-on-1 sessions (${filteredSessions.length} / ${sessions.length})`}
            description="Filter and manage appointments in table format"
          >
            <div className="space-y-4">
              <FilterBar
                searchValue={sesQuery}
                onSearchChange={(v) => {
                  setSesQuery(v);
                  setSesPage(1);
                }}
                searchPlaceholder="Search topic, ref or summary…"
                selects={[
                  {
                    key: "status",
                    label: "Status",
                    value: sesStatus,
                    onChange: (v) => {
                      setSesStatus(v);
                      setSesPage(1);
                    },
                    options: [
                      { value: "scheduled", label: "Scheduled" },
                      { value: "requested", label: "Requested" },
                      { value: "completed", label: "Completed" },
                      { value: "cancelled", label: "Cancelled" },
                    ],
                  },
                  {
                    key: "mode",
                    label: "Mode",
                    value: sesMode,
                    onChange: (v) => {
                      setSesMode(v);
                      setSesPage(1);
                    },
                    options: [
                      { value: "online", label: "Online" },
                      { value: "video", label: "Online video" },
                      { value: "in_person", label: "In person" },
                    ],
                  },
                ]}
                dateRange={{
                  from: dateFrom,
                  to: dateTo,
                  onFromChange: (v) => {
                    setDateFrom(v);
                    setSesPage(1);
                  },
                  onToChange: (v) => {
                    setDateTo(v);
                    setSesPage(1);
                  },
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
                  setSesPage(1);
                }}
                filteredCount={filteredSessions.length}
                totalCount={sessions.length}
              />

              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] table-fixed text-left text-xs">
                  <colgroup>
                    <col className="w-[12%]" />
                    <col className="w-[14%]" />
                    <col className="w-[24%]" />
                    <col className="w-[10%]" />
                    <col className="w-[10%]" />
                    <col className="w-[12%]" />
                    <col className="w-[18%]" />
                  </colgroup>
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="px-3 py-2.5 align-middle font-medium">Ref</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Date</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Focus / Summary</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Mode</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Status</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Coach</th>
                      <th className="px-3 py-2.5 align-middle text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedSessions.map((session) => {
                      const isOnline = session.mode === "video" || session.mode === "online";
                      return (
                        <tr key={session.id} className="border-b last:border-0">
                          <td className="px-3 py-3 align-middle font-mono font-medium">{session.session_ref || session.id}</td>
                          <td className="px-3 py-3 align-middle whitespace-nowrap text-muted-foreground">
                            {formatDate(session.scheduled_for, "d MMM yyyy, HH:mm")}
                          </td>
                          <td className="px-3 py-3 align-middle">
                            <p className="font-medium leading-snug">{session.focus}</p>
                            {session.permitted_summary ? (
                              <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-muted-foreground">{session.permitted_summary}</p>
                            ) : null}
                          </td>
                          <td className="px-3 py-3 align-middle whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 text-muted-foreground">
                              {isOnline ? <Video className="h-3 w-3 shrink-0" /> : <MapPin className="h-3 w-3 shrink-0" />}
                              {isOnline ? "Online" : "In person"}
                            </span>
                          </td>
                          <td className="px-3 py-3 align-middle">
                            <StatusPill value={session.status} />
                          </td>
                          <td className="px-3 py-3 align-middle text-muted-foreground">
                            {session.counsellor_name || assignedCounsellor?.name || "—"}
                          </td>
                          <td className="px-3 py-3 align-middle text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1">
                              {session.status === "scheduled" && isOnline && (
                                <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => setRoomSession(session)}>
                                  Join
                                </Button>
                              )}
                              {(session.status === "scheduled" || session.status === "requested") && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 px-2"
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
                                    className="h-7 px-2"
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
                              <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setReviewModal({ kind: "individual", item: session })}>
                                <Eye className="mr-1 h-3.5 w-3.5" /> Review
                              </Button>
                              <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => handleDownloadSession(session, "individual")}>
                                <Download className="mr-1 h-3.5 w-3.5" /> PDF
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {pagedSessions.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">
                          No 1-on-1 appointments match your active filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                page={sesPage}
                pageSize={sesPageSize}
                total={filteredSessions.length}
                onPageChange={setSesPage}
                onPageSizeChange={setSesPageSize}
              />
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="groups" className="space-y-4">
          <SectionCard
            tone="violet"
            title={`Group counselling sessions (${filteredGroups.length} / ${groups.length})`}
            description="Filter and manage profile-based group sessions"
          >
            <div className="space-y-4">
              <FilterBar
                searchValue={grpQuery}
                onSearchChange={(v) => {
                  setGrpQuery(v);
                  setGrpPage(1);
                }}
                searchPlaceholder="Search group, venue or profile…"
                selects={[
                  {
                    key: "status",
                    label: "Status",
                    value: grpStatus,
                    onChange: (v) => {
                      setGrpStatus(v);
                      setGrpPage(1);
                    },
                    options: [
                      { value: "scheduled", label: "Scheduled" },
                      { value: "planned", label: "Planned" },
                      { value: "completed", label: "Completed" },
                      { value: "cancelled", label: "Cancelled" },
                    ],
                  },
                ]}
                dateRange={{
                  from: grpDateFrom,
                  to: grpDateTo,
                  onFromChange: (v) => {
                    setGrpDateFrom(v);
                    setGrpPage(1);
                  },
                  onToChange: (v) => {
                    setGrpDateTo(v);
                    setGrpPage(1);
                  },
                }}
                sort={{
                  value: "date",
                  dir: grpSortDir,
                  options: [{ value: "date", label: "Session date" }],
                  onChange: () => {},
                  onToggleDir: () => setGrpSortDir((d) => (d === "asc" ? "desc" : "asc")),
                }}
                onClearAll={() => {
                  setGrpQuery("");
                  setGrpStatus("all");
                  setGrpDateFrom("");
                  setGrpDateTo("");
                  setGrpPage(1);
                }}
                filteredCount={filteredGroups.length}
                totalCount={groups.length}
              />

              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] table-fixed text-left text-xs">
                  <colgroup>
                    <col className="w-[20%]" />
                    <col className="w-[14%]" />
                    <col className="w-[18%]" />
                    <col className="w-[12%]" />
                    <col className="w-[12%]" />
                    <col className="w-[10%]" />
                    <col className="w-[14%]" />
                  </colgroup>
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="px-3 py-2.5 align-middle font-medium">Group</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Date</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Venue</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Profile</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Attendance</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Status</th>
                      <th className="px-3 py-2.5 align-middle text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedGroups.map((grp) => (
                      <tr key={grp.id} className="border-b last:border-0">
                        <td className="px-3 py-3 align-middle">
                          <p className="font-medium leading-snug">{grp.name}</p>
                          <p className="font-mono text-[10px] text-muted-foreground">{grp.group_ref}</p>
                        </td>
                        <td className="px-3 py-3 align-middle whitespace-nowrap text-muted-foreground">
                          {grp.scheduled_date}
                          {grp.start_time ? ` · ${grp.start_time}` : ""}
                        </td>
                        <td className="px-3 py-3 align-middle text-muted-foreground">
                          {grp.venue || "—"}
                          {grp.block ? <span className="mt-0.5 block text-[10px]">{grp.block}</span> : null}
                        </td>
                        <td className="px-3 py-3 align-middle text-muted-foreground">{grp.profile_theme || "—"}</td>
                        <td className="px-3 py-3 align-middle">
                          <Badge variant={grp.myAttendance === "present" ? "default" : "outline"}>
                            {grp.myAttendance || "scheduled"}
                          </Badge>
                        </td>
                        <td className="px-3 py-3 align-middle">
                          <StatusPill value={grp.status} />
                        </td>
                        <td className="px-3 py-3 align-middle text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1">
                            <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setReviewModal({ kind: "group", item: grp })}>
                              <Eye className="mr-1 h-3.5 w-3.5" /> Review
                            </Button>
                            <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => handleDownloadSession(grp, "group")}>
                              <Download className="mr-1 h-3.5 w-3.5" /> PDF
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {pagedGroups.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">
                          No group counselling sessions match your active filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                page={grpPage}
                pageSize={grpPageSize}
                total={filteredGroups.length}
                onPageChange={setGrpPage}
                onPageSizeChange={setGrpPageSize}
              />
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="requests" className="space-y-4">
          <SectionCard
            tone="sky"
            title={`Session request (${filteredRequests.length} / ${requests.length})`}
            description="Requests sent to your counsellor queue"
            action={
              <Button size="sm" disabled={!canBookCounselling} onClick={() => openBooking(false)}>
                <CalendarPlus className="mr-1.5 h-3.5 w-3.5" /> New session request
              </Button>
            }
          >
            <div className="space-y-4">
              <FilterBar
                searchValue={reqQuery}
                onSearchChange={(v) => {
                  setReqQuery(v);
                  setReqPage(1);
                }}
                searchPlaceholder="Search request ref or concern…"
                selects={[
                  {
                    key: "status",
                    label: "Status",
                    value: reqStatus,
                    onChange: (v) => {
                      setReqStatus(v);
                      setReqPage(1);
                    },
                    options: [
                      { value: "pending", label: "Pending" },
                      { value: "approved", label: "Approved" },
                      { value: "scheduled", label: "Scheduled" },
                      { value: "rejected", label: "Rejected" },
                    ],
                  },
                ]}
                onClearAll={() => {
                  setReqQuery("");
                  setReqStatus("all");
                  setReqPage(1);
                }}
                filteredCount={filteredRequests.length}
                totalCount={requests.length}
              />

              <div className="overflow-x-auto">
                <table className="w-full min-w-[800px] table-fixed text-left text-xs">
                  <colgroup>
                    <col className="w-[16%]" />
                    <col className="w-[36%]" />
                    <col className="w-[18%]" />
                    <col className="w-[15%]" />
                    <col className="w-[15%]" />
                  </colgroup>
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="px-3 py-2.5 align-middle font-medium">Ref</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Concern / Focus</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Preferred date</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Mode</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRequests.map((req) => (
                      <tr key={req.id} className="border-b last:border-0">
                        <td className="px-3 py-3 align-middle font-mono font-medium">{req.request_ref}</td>
                        <td className="px-3 py-3 align-middle truncate text-muted-foreground">{req.presenting_concern}</td>
                        <td className="px-3 py-3 align-middle text-muted-foreground">{req.appointment_date || req.request_date || "—"}</td>
                        <td className="px-3 py-3 align-middle capitalize text-muted-foreground">{req.mode?.replaceAll("_", " ") || "—"}</td>
                        <td className="px-3 py-3 align-middle">
                          <StatusPill value={req.status} />
                        </td>
                      </tr>
                    ))}
                    {pagedRequests.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">
                          No session requests match your active filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                page={reqPage}
                pageSize={reqPageSize}
                total={filteredRequests.length}
                onPageChange={setReqPage}
                onPageSizeChange={setReqPageSize}
              />
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="followups" className="space-y-4">
          <SectionCard
            tone="amber"
            title={`Request follow-up (${filteredFollowUps.length} / ${followUps.length})`}
            description="Track follow-up milestones and request another session with your career coach"
            action={
              <Button size="sm" disabled={!canBookCounselling} onClick={() => openBooking(true)}>
                <MessageSquarePlus className="mr-1.5 h-3.5 w-3.5" /> Request follow-up
              </Button>
            }
          >
            <div className="space-y-4">
              <FilterBar
                searchValue={fuQuery}
                onSearchChange={(v) => {
                  setFuQuery(v);
                  setFuPage(1);
                }}
                searchPlaceholder="Search follow-up objective or notes…"
                selects={[
                  {
                    key: "status",
                    label: "Status",
                    value: fuStatus,
                    onChange: (v) => {
                      setFuStatus(v);
                      setFuPage(1);
                    },
                    options: [
                      { value: "open", label: "Open" },
                      { value: "due", label: "Due" },
                      { value: "overdue", label: "Overdue" },
                      { value: "closed", label: "Closed" },
                    ],
                  },
                ]}
                onClearAll={() => {
                  setFuQuery("");
                  setFuStatus("all");
                  setFuPage(1);
                }}
                filteredCount={filteredFollowUps.length}
                totalCount={followUps.length}
              />

              <div className="overflow-x-auto">
                <table className="w-full min-w-[800px] table-fixed text-left text-xs">
                  <colgroup>
                    <col className="w-[34%]" />
                    <col className="w-[16%]" />
                    <col className="w-[14%]" />
                    <col className="w-[14%]" />
                    <col className="w-[22%]" />
                  </colgroup>
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="px-3 py-2.5 align-middle font-medium">Objective</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Due date</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Mode</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Status</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Outcome note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedFollowUps.map((fu) => (
                      <tr key={fu.id} className="border-b last:border-0">
                        <td className="px-3 py-3 align-middle font-medium">{fu.objective}</td>
                        <td className="px-3 py-3 align-middle text-muted-foreground">{fu.due_date || "—"}</td>
                        <td className="px-3 py-3 align-middle capitalize text-muted-foreground">
                          {fu.mode?.replaceAll("_", " ") || "—"}
                        </td>
                        <td className="px-3 py-3 align-middle">
                          <StatusPill value={fu.status} />
                        </td>
                        <td className="px-3 py-3 align-middle truncate text-muted-foreground">
                          {fu.outcome_note || "—"}
                        </td>
                      </tr>
                    ))}
                    {pagedFollowUps.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">
                          No follow-ups match your active filters. Use Request follow-up to send one to your coach.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                page={fuPage}
                pageSize={fuPageSize}
                total={filteredFollowUps.length}
                onPageChange={setFuPage}
                onPageSizeChange={setFuPageSize}
              />
            </div>
          </SectionCard>
        </TabsContent>
      </Tabs>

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
                <div className="rounded-xl border border-sky-300/70 bg-gradient-to-br from-sky-50 via-card to-card p-4 shadow-[var(--surface-shadow)]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-800">1. What we discussed</p>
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

                <div className="rounded-xl border border-amber-300/70 bg-gradient-to-br from-amber-50 via-card to-card p-4 shadow-[var(--surface-shadow)]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-900">2. Counsellor recommendations</p>
                  <p className="mt-1.5 leading-relaxed text-amber-950/80">
                    {reviewModal.item.recommendations || activeGuidance?.summary || "Follow aligned subject & college checklist."}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-300/70 bg-gradient-to-br from-emerald-50 via-card to-card p-4 shadow-[var(--surface-shadow)]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800">3. Steps for student to do next</p>
                  <div className="mt-2 space-y-2">
                    {(
                      (reviewModal.kind === "group" ? reviewModal.item.next_steps_list : reviewModal.item.next_steps) ||
                      activeGuidance?.action_steps?.map((s: any) => ({ task: s.step, timeline: s.timeline, done: s.done })) ||
                      []
                    ).map((st: any, idx: number) => (
                      <div key={idx} className="flex items-start gap-2 rounded-lg border border-emerald-200/70 bg-card p-2.5">
                        <CheckCircle2 className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${st.done ? "text-emerald-600" : "text-muted-foreground"}`} />
                        <div>
                          <p className="font-medium">{st.task}</p>
                          <p className="text-[10.5px] text-muted-foreground">{st.timeline || "Planned"}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-violet-300/70 bg-gradient-to-br from-violet-50 via-card to-card p-4 shadow-[var(--surface-shadow)]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-800">4. Career roadmap</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {(reviewModal.item.career_roadmap?.length ? reviewModal.item.career_roadmap : DEFAULT_ROADMAP).map((ph: any) => (
                      <div key={ph.phase} className="rounded-lg border border-violet-200 bg-card p-2.5 shadow-[var(--surface-shadow-sm)]">
                        <p className="font-semibold text-violet-900">{ph.phase}</p>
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
              Sent directly to {assignedCounsellor?.name || "your career coach"} for confirmation.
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
              {roomSession?.counsellor_name || assignedCounsellor?.name || "Career coach"} · {roomSession?.focus}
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
