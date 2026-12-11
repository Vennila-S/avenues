"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  Loader2,
  Plus,
  Users,
} from "lucide-react";
import { Link, useNavigate, useSearch } from "@/lib/router";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useCollection";
import { KpiCard } from "@/components/common/KpiCard";
import { Loading } from "@/components/common/Loading";
import { PageHeader } from "@/components/common/PageHeader";
import { Btn, Chip, EmptyRow, Field, Panel, Segmented, inputCls, selectCls, textareaCls } from "@/components/counsellor/ui";
import { getMockStore, persistMockStore, reloadMockStoreFromStorage } from "@/lib/mockData";
import { resolveKpiTone, type KpiCardTone } from "@/lib/kpi-tones";
import { MACRO_PROFILE_BY_KEY, type MacroProfileKey } from "@/lib/macroProfiling";
import { downloadTablePdf } from "@/lib/reportExports";
import { cn } from "@/lib/utils";

const KPI_TONE_CYCLE: KpiCardTone[] = ["ember", "info", "positive", "violet", "caution"];
const ADMIN_COUNSELLOR_SESSION_KEY = "avenues.admin.macroMentorship.counsellor";

function normEmail(value: unknown) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function emailsMatch(a: unknown, b: unknown) {
  const left = normEmail(a);
  const right = normEmail(b);
  return Boolean(left && right && left === right);
}

function readAdminCounsellorSession() {
  if (typeof window === "undefined") return null;
  try {
    const value = normEmail(window.sessionStorage.getItem(ADMIN_COUNSELLOR_SESSION_KEY));
    return value || null;
  } catch {
    return null;
  }
}

function writeAdminCounsellorSession(email: string | null) {
  if (typeof window === "undefined") return;
  try {
    const normalized = normEmail(email);
    if (normalized) window.sessionStorage.setItem(ADMIN_COUNSELLOR_SESSION_KEY, normalized);
    else window.sessionStorage.removeItem(ADMIN_COUNSELLOR_SESSION_KEY);
  } catch {
    // Private mode / blocked storage — URL search still works for this tab.
  }
}

type Mode = "admin" | "counsellor";

type Props = {
  user: any;
  mode: Mode;
};

type CounsellorCard = {
  email: string;
  full_name: string;
  groupCount: number;
  assignedCount: number;
  studentCount: number;
};

function statusTone(status: string) {
  if (status === "request") return "caution" as const;
  if (status === "pending") return "info" as const;
  return "positive" as const;
}

function statusLabel(status: string) {
  if (status === "request") return "Requested";
  if (status === "pending") return "Pending";
  return "Completed";
}

export function MacroMentorshipBoard({ user, mode }: Props) {
  const isAdmin = mode === "admin";
  const navigate = useNavigate();
  const search = useSearch<{ counsellor?: string }>();
  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const groupsQ = useCollection(
    () => base44.entities.ProfilingGroup.list({ sort: "-created_date", limit: 200 }),
    [],
  );
  const sessionsQ = useCollection(
    () => base44.entities.MacroMentorshipSession.list({ sort: "-created_date", limit: 200 }),
    [],
  );

  const selectedEmail = isAdmin ? search.counsellor || null : user?.email || null;
  const [saving, setSaving] = useState(false);

  const [sessionOpen, setSessionOpen] = useState(false);
  const [sessionGroupId, setSessionGroupId] = useState("");
  const [sessionDomain, setSessionDomain] = useState("");
  const [sessionDate, setSessionDate] = useState("");

  const [completeOpen, setCompleteOpen] = useState(false);
  const [completeSession, setCompleteSession] = useState<any>(null);
  const [notesByRef, setNotesByRef] = useState<Record<string, string>>({});

  const [viewSession, setViewSession] = useState<any>(null);
  const [sessionFilter, setSessionFilter] = useState<"all" | "request" | "pending" | "completed">("all");

  function selectCounsellor(email: string | null) {
    if (!isAdmin) return;
    const next = email ? normEmail(email) : null;
    writeAdminCounsellorSession(next);
    navigate({
      to: "/admin/macro-mentorship",
      search: next ? { counsellor: next } : {},
      replace: true,
    });
  }

  // Keep admin counsellor pick across refresh (sessionStorage + URL).
  useEffect(() => {
    if (!isAdmin) return;
    const fromUrl = normEmail(search.counsellor);
    if (fromUrl) {
      writeAdminCounsellorSession(fromUrl);
      return;
    }
    const fromSession = readAdminCounsellorSession();
    if (!fromSession) return;
    navigate({
      to: "/admin/macro-mentorship",
      search: { counsellor: fromSession },
      replace: true,
    });
  }, [isAdmin, search.counsellor, navigate]);

  const counsellors = useMemo(() => {
    const store = getMockStore();
    const accounts = (store._superAdmin?.accounts || []).filter(
      (a: any) => a.workspace === "counsellor" && a.active !== false,
    );
    const fromAccounts: CounsellorCard[] = accounts.map((a: any) => {
      const groups = groupsQ.items.filter(
        (g) => g.status !== "archived" && emailsMatch(g.counsellor_email, a.email),
      );
      const students = studentsQ.items.filter(
        (s) => !s.archived && emailsMatch(s.counsellor_email, a.email),
      );
      return {
        email: a.email,
        full_name: a.full_name || a.email,
        groupCount: groups.length,
        assignedCount: groups.filter((g) => Boolean(g.macro_assigned)).length,
        studentCount: students.length,
      };
    });
    if (fromAccounts.length) return fromAccounts;
    // Fallback from student assignments
    const map = new Map<string, CounsellorCard>();
    for (const s of studentsQ.items) {
      if (!s.counsellor_email || s.archived) continue;
      const key = normEmail(s.counsellor_email);
      const cur = map.get(key) || {
        email: s.counsellor_email,
        full_name: s.counsellor_name || s.counsellor_email,
        groupCount: 0,
        assignedCount: 0,
        studentCount: 0,
      };
      cur.studentCount += 1;
      map.set(key, cur);
    }
    for (const g of groupsQ.items) {
      if (g.status === "archived" || !g.counsellor_email) continue;
      const key = normEmail(g.counsellor_email);
      const cur = map.get(key) || {
        email: g.counsellor_email,
        full_name: g.counsellor_name || g.counsellor_email,
        groupCount: 0,
        assignedCount: 0,
        studentCount: 0,
      };
      cur.groupCount += 1;
      if (g.macro_assigned) cur.assignedCount += 1;
      map.set(key, cur);
    }
    return [...map.values()];
  }, [groupsQ.items, studentsQ.items]);

  const activeEmail = isAdmin ? selectedEmail : user?.email || null;
  const activeCounsellorName =
    counsellors.find((c) => emailsMatch(c.email, activeEmail))?.full_name ||
    (isAdmin ? "" : user?.full_name) ||
    activeEmail ||
    "";

  const assignedStudents = useMemo(() => {
    if (!activeEmail) return [];
    return studentsQ.items.filter((s) => !s.archived && emailsMatch(s.counsellor_email, activeEmail));
  }, [studentsQ.items, activeEmail]);

  const caseloadRefs = useMemo(() => {
    return new Set(assignedStudents.map((s) => s.student_ref || s.id));
  }, [assignedStudents]);

  const mySessionGroupIds = useMemo(() => {
    if (!activeEmail) return new Set<string>();
    return new Set(
      sessionsQ.items
        .filter((s) => emailsMatch(s.counsellor_email, activeEmail))
        .map((s) => s.group_id)
        .filter(Boolean),
    );
  }, [sessionsQ.items, activeEmail]);

  const counsellorGroups = useMemo(() => {
    if (!activeEmail) return [];
    return groupsQ.items.filter((g) => {
      if (g.status === "archived") return false;
      if (emailsMatch(g.counsellor_email, activeEmail)) return true;
      // Admin-assigned sessions may exist before group.counsellor_email is repaired
      if (mySessionGroupIds.has(g.id)) return true;
      // Groups missing counsellor_email but made of this counsellor's students
      if (!normEmail(g.counsellor_email)) {
        return (g.member_refs || []).some((ref: string) => caseloadRefs.has(ref));
      }
      // macro_assigned groups whose members sit on this caseload
      if (g.macro_assigned && (g.member_refs || []).some((ref: string) => caseloadRefs.has(ref))) {
        return true;
      }
      return false;
    });
  }, [groupsQ.items, activeEmail, mySessionGroupIds, caseloadRefs]);

  function sessionForCounsellor(s: any, email: string | null) {
    if (!email) return false;
    if (emailsMatch(s.counsellor_email, email)) return true;
    if (
      user?.full_name &&
      String(s.counsellor_name || "")
        .trim()
        .toLowerCase() === String(user.full_name).trim().toLowerCase()
    ) {
      return true;
    }
    if (counsellorGroups.some((g) => g.id === s.group_id)) return true;
    return (s.member_refs || []).some((ref: string) => caseloadRefs.has(ref));
  }

  const sessions = useMemo(() => {
    let list = sessionsQ.items;
    if (!isAdmin && user?.email) {
      list = list.filter((s) => sessionForCounsellor(s, user.email));
    } else if (isAdmin && selectedEmail) {
      list = list.filter(
        (s) =>
          emailsMatch(s.counsellor_email, selectedEmail) ||
          counsellorGroups.some((g) => g.id === s.group_id),
      );
    }
    if (sessionFilter !== "all") list = list.filter((s) => s.status === sessionFilter);
    return list;
  }, [
    sessionsQ.items,
    isAdmin,
    user?.email,
    user?.full_name,
    selectedEmail,
    sessionFilter,
    counsellorGroups,
    caseloadRefs,
  ]);

  // Groups in Macro Mentorship = flagged OR linked to a Request/Pending/Completed session for this counsellor
  const assignedGroups = useMemo(() => {
    const byId = new Map<string, any>();
    for (const g of counsellorGroups) {
      if (g.macro_assigned || mySessionGroupIds.has(g.id)) byId.set(g.id, g);
    }
    for (const s of sessionsQ.items) {
      if (!activeEmail) continue;
      const mine =
        emailsMatch(s.counsellor_email, activeEmail) ||
        counsellorGroups.some((g) => g.id === s.group_id) ||
        (s.member_refs || []).some((ref: string) => caseloadRefs.has(ref));
      if (!mine) continue;
      const g = groupsQ.items.find((row) => row.id === s.group_id);
      if (g && g.status !== "archived") byId.set(g.id, g);
    }
    return [...byId.values()];
  }, [counsellorGroups, sessionsQ.items, activeEmail, groupsQ.items, caseloadRefs, mySessionGroupIds]);

  const otherGroups = counsellorGroups.filter((g) => !assignedGroups.some((a) => a.id === g.id));

  function studentName(ref: string) {
    const s = studentsQ.items.find((row) => (row.student_ref || row.id) === ref);
    return s?.full_name || ref;
  }

  function domainForGroup(group: any) {
    return (
      MACRO_PROFILE_BY_KEY[group.macro_profile_key as MacroProfileKey]?.label ||
      group.macro_profile_key ||
      group.name ||
      "Macro Mentorship"
    );
  }

  async function createRequestSession(
    group: any,
    domain?: string,
    sessionDateValue = "",
    counsellorEmail = activeEmail || group.counsellor_email,
    counsellorName = activeCounsellorName || group.counsellor_name,
  ) {
    const email = normEmail(counsellorEmail);
    return base44.entities.MacroMentorshipSession.create({
      group_id: group.id,
      group_name: group.name,
      group_ref: group.group_ref,
      member_refs: group.member_refs || [],
      domain: (domain || domainForGroup(group)).trim(),
      session_date: sessionDateValue || "",
      status: "request",
      notes_by_ref: {},
      counsellor_email: email,
      counsellor_name: counsellorName || "",
      created_by_email: normEmail(user?.email) || "",
    });
  }

  const backfillKeyRef = useRef<string>("");

  const refreshGroups = groupsQ.refresh;
  const refreshSessions = sessionsQ.refresh;
  const refreshStudents = studentsQ.refresh;

  // Cross-tab sync only. Avoid focus/mount reload races that can clobber a just-written session.
  useEffect(() => {
    const refreshAll = () => {
      reloadMockStoreFromStorage();
      refreshGroups();
      refreshSessions();
      refreshStudents();
    };
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key.includes("avenues.demo.store")) refreshAll();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshAll();
    };
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refreshGroups, refreshSessions, refreshStudents]);

  // Repair + backfill so admin Assign always shows as Request for the counsellor.
  useEffect(() => {
    if (!activeEmail || groupsQ.loading || sessionsQ.loading || studentsQ.loading) return;
    if (isAdmin) return; // counsellor workspace only

    const myRefs = new Set(
      studentsQ.items
        .filter((s) => !s.archived && emailsMatch(s.counsellor_email, activeEmail))
        .map((s) => s.student_ref || s.id),
    );

    const orphans = sessionsQ.items.filter((s) => {
      if (emailsMatch(s.counsellor_email, activeEmail)) return false;
      const membersMine = (s.member_refs || []).some((ref: string) => myRefs.has(ref));
      const groupMine = counsellorGroups.some((g) => g.id === s.group_id);
      const nameMine =
        user?.full_name &&
        String(s.counsellor_name || "")
          .trim()
          .toLowerCase() === String(user.full_name).trim().toLowerCase();
      return membersMine || groupMine || Boolean(nameMine);
    });

    const assigned = counsellorGroups.filter((g) => Boolean(g.macro_assigned));
    const missing = assigned.filter(
      (g) =>
        !sessionsQ.items.some(
          (s) => s.group_id === g.id && ["request", "pending", "completed"].includes(String(s.status || "")),
        ),
    );

    const key = `c:${normEmail(activeEmail)}:${orphans
      .map((s) => s.id)
      .sort()
      .join(",")}:${missing.map((g) => g.id).sort().join(",")}`;
    if (!orphans.length && !missing.length) {
      backfillKeyRef.current = key;
      return;
    }
    if (backfillKeyRef.current === key) return;
    backfillKeyRef.current = key;

    let cancelled = false;
    (async () => {
      try {
        for (const s of orphans) {
          await base44.entities.MacroMentorshipSession.update(s.id, {
            counsellor_email: activeEmail,
            counsellor_name: activeCounsellorName || s.counsellor_name || user?.full_name || "",
          });
          if (s.group_id) {
            await base44.entities.ProfilingGroup.update(s.group_id, {
              macro_assigned: true,
              counsellor_email: activeEmail,
              counsellor_name: activeCounsellorName || user?.full_name || "",
            });
          }
        }
        for (const group of missing) {
          await base44.entities.ProfilingGroup.update(group.id, {
            counsellor_email: activeEmail,
            counsellor_name: activeCounsellorName || group.counsellor_name || "",
            macro_assigned: true,
          });
          await createRequestSession(group, undefined, "", activeEmail, activeCounsellorName);
        }
        if (!cancelled) {
          groupsQ.refresh();
          sessionsQ.refresh();
        }
      } catch {
        backfillKeyRef.current = "";
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isAdmin,
    activeEmail,
    activeCounsellorName,
    groupsQ.loading,
    sessionsQ.loading,
    studentsQ.loading,
    counsellorGroups,
    sessionsQ.items,
    studentsQ.items,
    user?.full_name,
  ]);

  // Admin side: ensure assigned groups always have a Request session.
  useEffect(() => {
    if (!isAdmin || !activeEmail || groupsQ.loading || sessionsQ.loading) return;
    const assigned = counsellorGroups.filter((g) => Boolean(g.macro_assigned));
    const missing = assigned.filter(
      (g) =>
        !sessionsQ.items.some(
          (s) => s.group_id === g.id && ["request", "pending", "completed"].includes(String(s.status || "")),
        ),
    );
    const key = `a:${normEmail(activeEmail)}:${missing.map((g) => g.id).sort().join(",")}`;
    if (!missing.length) {
      if (backfillKeyRef.current.startsWith("a:")) backfillKeyRef.current = key;
      return;
    }
    if (backfillKeyRef.current === key) return;
    backfillKeyRef.current = key;
    let cancelled = false;
    (async () => {
      try {
        for (const group of missing) {
          await createRequestSession(group, undefined, "", activeEmail, activeCounsellorName);
        }
        if (!cancelled) sessionsQ.refresh();
      } catch {
        backfillKeyRef.current = "";
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, activeEmail, activeCounsellorName, groupsQ.loading, sessionsQ.loading, counsellorGroups, sessionsQ.items]);

  async function assignGroup(groupId: string) {
    const group = groupsQ.items.find((g) => g.id === groupId);
    if (!group) {
      toast.error("Group not found");
      return;
    }
    if (!activeEmail) {
      toast.error("Pick a counsellor first");
      return;
    }
    try {
      const counsellorEmail = normEmail(activeEmail);
      const counsellorName = activeCounsellorName || group.counsellor_name || "";
      writeAdminCounsellorSession(counsellorEmail);

      // Persist on the group AND as a MacroMentorshipSession — session is what the counsellor page reads.
      await base44.entities.ProfilingGroup.update(groupId, {
        macro_assigned: true,
        counsellor_email: counsellorEmail,
        counsellor_name: counsellorName,
      });

      const liveSessions = (getMockStore().MacroMentorshipSession || []) as any[];
      const openForCounsellor = liveSessions.find(
        (s) =>
          s.group_id === groupId &&
          ["request", "pending"].includes(String(s.status || "")) &&
          emailsMatch(s.counsellor_email, counsellorEmail),
      );
      const openAny = liveSessions.find(
        (s) => s.group_id === groupId && ["request", "pending"].includes(String(s.status || "")),
      );

      if (openForCounsellor) {
        await base44.entities.MacroMentorshipSession.update(openForCounsellor.id, {
          counsellor_email: counsellorEmail,
          counsellor_name: counsellorName,
          member_refs: group.member_refs || openForCounsellor.member_refs || [],
          group_name: group.name || openForCounsellor.group_name,
        });
      } else if (openAny) {
        await base44.entities.MacroMentorshipSession.update(openAny.id, {
          counsellor_email: counsellorEmail,
          counsellor_name: counsellorName,
          status: "request",
          member_refs: group.member_refs || openAny.member_refs || [],
          group_name: group.name || openAny.group_name,
        });
      } else {
        await createRequestSession(
          { ...group, macro_assigned: true, counsellor_email: counsellorEmail, counsellor_name: counsellorName },
          undefined,
          "",
          counsellorEmail,
          counsellorName,
        );
      }

      // Explicit flush so refresh / counsellor login always see the Request session.
      persistMockStore(getMockStore());
      toast.success("Assigned — waiting in Request for counsellor to accept");
      groupsQ.refresh();
      sessionsQ.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Could not assign group");
    }
  }

  async function createSession() {
    if (!sessionGroupId || !sessionDomain.trim()) {
      toast.error("Pick a group and enter the domain");
      return;
    }
    const group = groupsQ.items.find((g) => g.id === sessionGroupId);
    if (!group?.macro_assigned) {
      toast.error("Group is not assigned to Macro Mentorship yet");
      return;
    }
    setSaving(true);
    try {
      await createRequestSession(group, sessionDomain.trim(), sessionDate);
      toast.success("Session created as Request — counsellor must accept");
      setSessionOpen(false);
      setSessionGroupId("");
      setSessionDomain("");
      setSessionDate("");
      sessionsQ.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Could not create session");
    } finally {
      setSaving(false);
    }
  }

  async function acceptSession(sessionId: string) {
    if (isAdmin) {
      toast.message("Counsellor must accept this Request");
      return;
    }
    try {
      await base44.entities.MacroMentorshipSession.update(sessionId, { status: "pending" });
      toast.success("Accepted — now Pending for you and admin");
      sessionsQ.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Could not accept");
    }
  }

  function openComplete(session: any) {
    setCompleteSession(session);
    const initial: Record<string, string> = {};
    for (const ref of session.member_refs || []) initial[ref] = "";
    setNotesByRef(initial);
    setCompleteOpen(true);
  }

  async function submitCompleteSession() {
    if (!completeSession) return;
    setSaving(true);
    try {
      const notes: Record<string, string> = {};
      for (const ref of completeSession.member_refs || []) {
        notes[ref] = String(notesByRef[ref] || "").trim() || "Session completed.";
      }
      await base44.entities.MacroMentorshipSession.update(completeSession.id, {
        status: "completed",
        notes_by_ref: notes,
      });
      for (const ref of completeSession.member_refs || []) {
        await base44.entities.MacroMentorshipReport.create({
          session_id: completeSession.id,
          group_id: completeSession.group_id,
          group_name: completeSession.group_name,
          domain: completeSession.domain,
          student_ref: ref,
          note: notes[ref],
          counsellor_email: completeSession.counsellor_email,
          counsellor_name: completeSession.counsellor_name,
        });
      }
      toast.success("Completed — reports saved to student profiles");
      setCompleteOpen(false);
      setCompleteSession(null);
      sessionsQ.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Could not complete session");
    } finally {
      setSaving(false);
    }
  }

  function downloadSession(session: any) {
    const rows = Object.entries(session.notes_by_ref || {}).map(([ref, note]) => ({
      student: studentName(ref),
      student_ref: ref,
      note: String(note || ""),
    }));
    downloadTablePdf(
      `macro-mentorship-${session.group_name || session.id}`,
      "Macro Mentorship Report",
      session.domain || "Session",
      [
        { key: "student", label: "Student" },
        { key: "student_ref", label: "Reference" },
        { key: "note", label: "Note" },
      ],
      rows,
      [
        ["Group", session.group_name || ""],
        ["Domain", session.domain || ""],
        ["Status", statusLabel(session.status)],
        ["Counsellor", session.counsellor_name || session.counsellor_email || ""],
      ],
    );
    toast.success("PDF downloaded");
  }

  if (studentsQ.loading || groupsQ.loading) {
    return <Loading label="Loading Macro Mentorship…" />;
  }

  /* Admin: counsellor picker */
  if (isAdmin && !selectedEmail) {
    return (
      <div className="space-y-6">
        <Header
          title="Macro Mentorship"
          subtitle="Pick a counsellor → create or assign profiling groups → accept session requests → mark sessions complete and download reports."
          eyebrow="Admin workspace"
        />
        <div className="avenues-grid-kpi">
          {counsellors.length === 0 ? (
            <EmptyRow title="No counsellors" description="Add counsellor accounts first." />
          ) : (
            counsellors.map((c, index) => {
              const tone = KPI_TONE_CYCLE[index % KPI_TONE_CYCLE.length];
              const styles = resolveKpiTone(tone);
              return (
                <KpiCard
                  key={c.email}
                  as="button"
                  type="button"
                  tone={tone}
                  onClick={() => selectCounsellor(c.email)}
                  className="h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className={cn("break-words font-heading text-[14px] font-semibold tracking-tight", styles.label)}>
                        {c.full_name}
                      </p>
                      <p className="mt-0.5 break-all text-[11px] font-medium text-foreground/65">{c.email}</p>
                    </div>
                    <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border", styles.icon)}>
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-2.5 text-[11px] font-medium text-foreground/70">
                    {c.studentCount} students · {c.groupCount} groups · {c.assignedCount} in Macro Mentorship
                  </p>
                </KpiCard>
              );
            })
          )}
        </div>
        <SessionsList
          sessions={
            sessionFilter === "all"
              ? sessionsQ.items
              : sessionsQ.items.filter((s) => s.status === sessionFilter)
          }
          filter={sessionFilter}
          onFilter={setSessionFilter}
          onAccept={acceptSession}
          onComplete={openComplete}
          onView={setViewSession}
          onDownload={downloadSession}
          showCounsellor
          canAccept={false}
          canComplete={false}
        />
        <Dialogs
          saving={saving}
          sessionOpen={sessionOpen}
          setSessionOpen={setSessionOpen}
          sessionGroupId={sessionGroupId}
          setSessionGroupId={setSessionGroupId}
          sessionDomain={sessionDomain}
          setSessionDomain={setSessionDomain}
          sessionDate={sessionDate}
          setSessionDate={setSessionDate}
          assignedGroups={assignedGroups}
          onCreateSession={createSession}
          completeOpen={completeOpen}
          setCompleteOpen={setCompleteOpen}
          completeSession={completeSession}
          notesByRef={notesByRef}
          setNotesByRef={setNotesByRef}
          studentName={studentName}
          onComplete={submitCompleteSession}
          viewSession={viewSession}
          setViewSession={setViewSession}
          onDownload={downloadSession}
        />
      </div>
    );
  }

  const counsellorLabel =
    counsellors.find((c) => emailsMatch(c.email, activeEmail))?.full_name || activeEmail || "Counsellor";

  return (
    <div className="space-y-6">
      <Header
        title={isAdmin ? counsellorLabel : "Macro Mentorship"}
        subtitle={
          isAdmin
            ? "Create/assign groups (→ Request), track sessions, mark complete, and download session PDFs for this counsellor."
            : "Accept session requests, move them to pending, mark complete when done, and download session PDFs. Only admin creates groups."
        }
        eyebrow={isAdmin ? "Admin workspace · Macro Mentorship" : "Counsellor workspace"}
        back={
          isAdmin ? (
            <button
              type="button"
              onClick={() => selectCounsellor(null)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3 w-3" /> All counsellors
            </button>
          ) : null
        }
        actions={
          isAdmin ? (
            <div className="flex flex-wrap gap-1.5">
              {activeEmail ? (
                <Link
                  to="/admin/macro-mentorship/create-group"
                  search={{ counsellor: activeEmail }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-2.5 text-[11.5px] font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <Plus className="h-3.5 w-3.5" /> Create group
                </Link>
              ) : null}
              {assignedGroups.length > 0 && (
                <Btn
                  variant="outline"
                  onClick={() => {
                    setSessionGroupId(assignedGroups[0].id);
                    setSessionDomain(
                      MACRO_PROFILE_BY_KEY[assignedGroups[0].macro_profile_key as MacroProfileKey]?.label ||
                        assignedGroups[0].macro_profile_key ||
                        "",
                    );
                    setSessionDate("");
                    setSessionOpen(true);
                  }}
                >
                  <ClipboardList className="h-3.5 w-3.5" /> New session
                </Btn>
              )}
            </div>
          ) : null
        }
      />

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel eyebrow="Caseload" title="Assigned students" action={<Chip tone="neutral">{assignedStudents.length}</Chip>}>
          {assignedStudents.length === 0 ? (
            <EmptyRow title="No students" description="No students assigned to this counsellor." />
          ) : (
            <ul className="max-h-64 space-y-2.5 overflow-y-auto">
              {assignedStudents.map((s) => (
                <li
                  key={s.id}
                  className="avenues-inset-card flex items-center justify-between gap-2 bg-white px-3 py-2.5 text-[12px]"
                >
                  <span className="truncate font-semibold text-[#4A2410]">{s.full_name}</span>
                  <span className="shrink-0 text-[10.5px] font-medium text-muted-foreground">{s.student_ref}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          eyebrow="Profiling"
          title="Groups"
          description={
            isAdmin
              ? "Only admin can create or assign groups. Assign → Request for counsellor."
              : "Admin creates/assigns groups. Accept Requests below to move them to Pending."
          }
        >
          <div className="space-y-3">
            <div>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                In Macro Mentorship
              </p>
              {assignedGroups.length === 0 ? (
                <p className="text-[12px] text-muted-foreground">
                  {isAdmin ? "None yet." : "No groups assigned by admin yet."}
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {assignedGroups.map((g) => (
                    <li key={g.id} className="avenues-inset-card bg-white px-3 py-2.5 text-[12px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#4A2410]">{g.name}</span>
                        <Chip tone="positive">{(g.member_refs || []).length} students</Chip>
                      </div>
                      {g.macro_profile_key ? (
                        <p className="mt-0.5 text-[10.5px] font-medium text-muted-foreground">
                          {MACRO_PROFILE_BY_KEY[g.macro_profile_key as MacroProfileKey]?.label || g.macro_profile_key}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {isAdmin ? (
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Not assigned yet
                </p>
                {otherGroups.length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">No other profiling groups.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {otherGroups.map((g) => (
                      <li
                        key={g.id}
                        className="avenues-inset-card flex items-center justify-between gap-2 bg-white px-3 py-2.5 text-[12px]"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#4A2410]">{g.name}</p>
                          <p className="text-[10.5px] font-medium text-muted-foreground">
                            {(g.member_refs || []).length} students · by {g.created_by_role || "counsellor"}
                          </p>
                        </div>
                        <Btn className="shrink-0" onClick={() => void assignGroup(g.id)}>
                          Assign
                        </Btn>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </div>
        </Panel>
      </div>

      <SessionsList
        sessions={sessions}
        filter={sessionFilter}
        onFilter={setSessionFilter}
        onAccept={acceptSession}
        onComplete={openComplete}
        onView={setViewSession}
        onDownload={downloadSession}
        showCounsellor={isAdmin}
        canAccept={!isAdmin}
        canComplete={!isAdmin}
      />

      <Dialogs
        saving={saving}
        sessionOpen={sessionOpen}
        setSessionOpen={setSessionOpen}
        sessionGroupId={sessionGroupId}
        setSessionGroupId={setSessionGroupId}
        sessionDomain={sessionDomain}
        setSessionDomain={setSessionDomain}
        sessionDate={sessionDate}
        setSessionDate={setSessionDate}
        assignedGroups={assignedGroups}
        onCreateSession={createSession}
        completeOpen={completeOpen}
        setCompleteOpen={setCompleteOpen}
        completeSession={completeSession}
        notesByRef={notesByRef}
        setNotesByRef={setNotesByRef}
        studentName={studentName}
        onComplete={submitCompleteSession}
        viewSession={viewSession}
        setViewSession={setViewSession}
        onDownload={downloadSession}
      />
    </div>
  );
}

function Header({
  title,
  subtitle,
  eyebrow,
  back = null,
  actions = null,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  back?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      {back}
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={subtitle}
        actions={actions}
      />
    </div>
  );
}

function SessionsList({
  sessions,
  filter,
  onFilter,
  onAccept,
  onComplete,
  onView,
  onDownload,
  showCounsellor,
  canAccept = false,
  canComplete = false,
}: {
  sessions: any[];
  filter: string;
  onFilter: (v: "all" | "request" | "pending" | "completed") => void;
  onAccept: (id: string) => void | Promise<void>;
  onComplete: (s: any) => void;
  onView: (s: any) => void;
  onDownload: (s: any) => void;
  showCounsellor?: boolean;
  canAccept?: boolean;
  canComplete?: boolean;
}) {
  return (
    <Panel
      eyebrow="Lifecycle"
      title="Sessions"
      action={
        <Segmented
          value={filter}
          onChange={onFilter}
          options={[
            { key: "all", label: "All" },
            { key: "request", label: "Request" },
            { key: "pending", label: "Pending" },
            { key: "completed", label: "Completed" },
          ]}
        />
      }
    >
      {sessions.length === 0 ? (
        <EmptyRow
          title="No sessions"
          description={
            canAccept
              ? "When admin assigns a group, it appears here as Request."
              : "Assign a group to create a Request for the counsellor."
          }
        />
      ) : (
        <ul className="space-y-2.5">
          {sessions.map((s) => {
            const domain = String(s.domain || "").trim();
            const groupName = String(s.group_name || "Group").trim();
            const title =
              domain && domain.toLowerCase() !== groupName.toLowerCase()
                ? `${groupName} · ${domain}`
                : groupName;
            return (
              <li
                key={s.id}
                className="avenues-inset-card flex flex-col gap-2 bg-white px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-[13px] font-semibold text-[#4A2410]">{title}</p>
                    <Chip tone={statusTone(s.status)}>{statusLabel(s.status)}</Chip>
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">
                    {(s.member_refs || []).length} students
                    {showCounsellor && s.counsellor_name ? ` · ${s.counsellor_name}` : ""}
                    {s.session_date ? ` · ${s.session_date}` : ""}
                    {s.status === "request" && !canAccept ? " · Waiting for counsellor accept" : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-1.5">
                  {s.status === "request" && canAccept && (
                    <Btn onClick={() => void onAccept(s.id)}>Accept</Btn>
                  )}
                  {s.status === "pending" && canComplete && (
                    <Btn onClick={() => onComplete(s)}>Mark complete</Btn>
                  )}
                  <Btn variant="outline" onClick={() => onView(s)}>
                    <Eye className="h-3.5 w-3.5" /> View
                  </Btn>
                  {s.status === "completed" && (
                    <Btn variant="outline" onClick={() => onDownload(s)}>
                      <Download className="h-3.5 w-3.5" /> PDF
                    </Btn>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function Dialogs(props: {
  saving: boolean;
  sessionOpen: boolean;
  setSessionOpen: (v: boolean) => void;
  sessionGroupId: string;
  setSessionGroupId: (v: string) => void;
  sessionDomain: string;
  setSessionDomain: (v: string) => void;
  sessionDate: string;
  setSessionDate: (v: string) => void;
  assignedGroups: any[];
  onCreateSession: () => void | Promise<void>;
  completeOpen: boolean;
  setCompleteOpen: (v: boolean) => void;
  completeSession: any;
  notesByRef: Record<string, string>;
  setNotesByRef: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  studentName: (ref: string) => string;
  onComplete: () => void | Promise<void>;
  viewSession: any;
  setViewSession: (v: any) => void;
  onDownload: (s: any) => void;
}) {
  return (
    <>
      {props.sessionOpen && (
        <Modal title="New Macro Mentorship session" onClose={() => props.setSessionOpen(false)}>
          <div className="space-y-3">
            <Field label="Group">
              <select
                className={selectCls}
                value={props.sessionGroupId}
                onChange={(e) => props.setSessionGroupId(e.target.value)}
              >
                <option value="">Select group</option>
                {props.assignedGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({(g.member_refs || []).length})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Domain">
              <input
                className={inputCls}
                value={props.sessionDomain}
                onChange={(e) => props.setSessionDomain(e.target.value)}
                placeholder="Session domain"
              />
            </Field>
            <Field label="Date (optional)">
              <input
                type="date"
                className={inputCls}
                value={props.sessionDate}
                onChange={(e) => props.setSessionDate(e.target.value)}
              />
            </Field>
            <div className="flex justify-end gap-1.5">
              <Btn variant="outline" onClick={() => props.setSessionOpen(false)}>
                Cancel
              </Btn>
              <Btn onClick={() => void props.onCreateSession()} disabled={props.saving}>
                {props.saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Submit request
              </Btn>
            </div>
          </div>
        </Modal>
      )}

      {props.completeOpen && props.completeSession && (
        <Modal title="Mark complete" onClose={() => props.setCompleteOpen(false)}>
          <p className="mb-3 text-[12px] text-muted-foreground">
            Add a short note for each student ({props.completeSession.domain}).
          </p>
          <div className="max-h-72 space-y-2 overflow-y-auto">
            {(props.completeSession.member_refs || []).map((ref: string) => (
              <Field key={ref} label={props.studentName(ref)}>
                <textarea
                  className={textareaCls}
                  rows={2}
                  value={props.notesByRef[ref] || ""}
                  onChange={(e) =>
                    props.setNotesByRef((prev) => ({ ...prev, [ref]: e.target.value }))
                  }
                  placeholder="Session note"
                />
              </Field>
            ))}
          </div>
          <div className="mt-3 flex justify-end gap-1.5">
            <Btn variant="outline" onClick={() => props.setCompleteOpen(false)}>
              Cancel
            </Btn>
            <Btn onClick={() => void props.onComplete()} disabled={props.saving}>
              {props.saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              Complete & save reports
            </Btn>
          </div>
        </Modal>
      )}

      {props.viewSession && (
        <Modal title="Session report" onClose={() => props.setViewSession(null)}>
          <div className="space-y-2 text-[12px]">
            <p>
              <span className="text-muted-foreground">Group:</span> {props.viewSession.group_name}
            </p>
            <p>
              <span className="text-muted-foreground">Domain:</span> {props.viewSession.domain}
            </p>
            <p className="flex items-center gap-2">
              <span className="text-muted-foreground">Status:</span>
              <Chip tone={statusTone(props.viewSession.status)}>
                {statusLabel(props.viewSession.status)}
              </Chip>
            </p>
            {props.viewSession.status === "completed" ? (
              <div className="space-y-2 border-t border-border/70 pt-2">
                {Object.entries(props.viewSession.notes_by_ref || {}).map(([ref, note]) => (
                  <KpiCard key={ref} tone="info" className="!py-2.5">
                    <p className="font-medium text-foreground">{props.studentName(ref)}</p>
                    <p className="mt-1 whitespace-pre-wrap text-foreground/70">{String(note || "—")}</p>
                  </KpiCard>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">Report available after completion.</p>
            )}
          </div>
          <div className="mt-3 flex justify-end gap-1.5">
            {props.viewSession.status === "completed" && (
              <Btn variant="outline" onClick={() => props.onDownload(props.viewSession)}>
                <Download className="h-3.5 w-3.5" /> PDF
              </Btn>
            )}
            <Btn onClick={() => props.setViewSession(null)}>Close</Btn>
          </div>
        </Modal>
      )}
    </>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        className="avenues-surface relative max-h-[90vh] w-full max-w-lg overflow-y-auto p-4 pl-5"
      >
        <span className="absolute inset-y-0 left-0 w-1 bg-primary/80" aria-hidden="true" />
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-heading text-[16px] font-semibold tracking-tight">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
