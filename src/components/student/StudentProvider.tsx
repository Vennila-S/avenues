"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/AuthContext";
import { getMockStore, DEMO_COUNSELLOR_NAME } from "@/lib/mockData";
import { workspaceOf } from "@/lib/workspaces";
import {
  markAllStudentNotificationsRead,
  markStudentNotificationRead,
  recordCareerHistoryItem,
  resubmitStudentProfile,
  toggleStudentActionStep,
} from "@/lib/demoStoreOps";

type StudentContextValue = {
  allowed: boolean;
  student: any | null;
  assessments: any[];
  retakeRequests: any[];
  sessions: any[];
  requests: any[];
  guidance: any[];
  followUps: any[];
  groups: any[];
  pathways: any[];
  notifications: any[];
  careerHistory: any[];
  correctionHistory: any[];
  masterData: any;
  programmeSettings: Record<string, any>;
  assessmentModules: any[];
  assignedCounsellor: { name: string; email: string; cell: string; mode: string } | null;
  search: string;
  setSearch: (val: string) => void;
  refresh: () => void;
  updateProfile: (patch: Record<string, any>, options?: { resubmitForVerification?: boolean; correctionNote?: string }) => void;
  logCareerHistory: (entry: { item_type: "Career" | "Course" | "Simulation" | "Skill" | "Exam" | "Scholarship"; title: string; cluster: string; action: string }) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  toggleActionStep: (guidanceId: string, stepIdx: number) => void;
};

const StudentContext = createContext<StudentContextValue | null>(null);

function splitLines(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value === "string") {
    return value
      .split(/\r?\n|•/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeNextSteps(value: unknown): Array<{ task: string; timeline: string; done: boolean }> {
  if (Array.isArray(value)) {
    return value.map((item: any) =>
      typeof item === "string"
        ? { task: item, timeline: "Planned", done: false }
        : { task: item.task || item.step || "", timeline: item.timeline || "Planned", done: Boolean(item.done) },
    ).filter((item) => item.task);
  }
  return splitLines(value).map((line) => ({ task: line, timeline: "Next step", done: false }));
}

export function StudentProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [tick, setTick] = useState(0);
  const [search, setSearch] = useState("");

  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    setTick((n) => n + 1);
  }, [user?.email]);

  const value = useMemo<StudentContextValue>(() => {
    void tick;
    const store = getMockStore();
    const emailLower = String(user?.email || "").toLowerCase();
    const students = store.Student || [];
    const student =
      students.find((s: any) => String(s.email || "").toLowerCase() === emailLower) ||
      students[0] ||
      null;

    const studentRef = student?.student_ref;
    const studentEmail = String(student?.email || "").toLowerCase();

    const assessments = (store.Assessment || []).filter(
      (a: any) => a.student_ref === studentRef || String(a.student_email || "").toLowerCase() === studentEmail,
    );

    const rawSessions = (store.Session || []).filter(
      (s: any) => s.student_ref === studentRef || String(s.student_email || "").toLowerCase() === studentEmail,
    );

    const requests = (store.CounsellingRequest || []).filter(
      (r: any) => r.student_ref === studentRef || String(r.student_email || "").toLowerCase() === studentEmail,
    );

    // Strip confidential counsellor-only fields and merge Counsellor-updated CounsellingRequest statuses/schedules into sessions
    const sanitizedSessions = rawSessions.map((s: any) => {
      const { confidential_note: _c1, confidential_notes: _c2, ...safe } = s;
      const linkedReq = requests.find(
        (r: any) =>
          (safe.request_ref && r.request_ref === safe.request_ref) ||
          (safe.focus && r.presenting_concern === safe.focus),
      );
      const reqStatus = linkedReq?.status;
      const mergedStatus =
        reqStatus === "closed"
          ? "cancelled"
          : reqStatus === "acknowledged" || reqStatus === "under_review"
            ? "requested"
            : reqStatus || safe.status;
      const mergedDate = linkedReq?.appointment_date
        ? `${linkedReq.appointment_date}T${linkedReq.start_time || "10:30"}:00.000Z`
        : safe.scheduled_for;
      const mergedMode = linkedReq?.mode
        ? linkedReq.mode === "online" || linkedReq.mode === "video"
          ? "video"
          : "in_person"
        : safe.mode;
      const mergedVenue =
        linkedReq?.meeting_link || linkedReq?.venue || safe.venue_or_link || (mergedMode === "video" ? "https://meet.avenues.demo/ekh-session" : "District Career Cell");
      return {
        ...safe,
        request_ref: safe.request_ref || linkedReq?.request_ref || safe.id?.toUpperCase(),
        session_ref: safe.session_ref || linkedReq?.request_ref || safe.id?.toUpperCase(),
        status: mergedStatus,
        scheduled_for: mergedDate,
        mode: mergedMode,
        venue_or_link: mergedVenue,
        permitted_summary: linkedReq?.session_summary || safe.permitted_summary || "",
        recommendations: linkedReq?.recommendations || safe.recommendations || "",
        discussion_points: splitLines(linkedReq?.discussion_points || linkedReq?.session_summary || safe.discussion_points || safe.permitted_summary),
        next_steps: normalizeNextSteps(linkedReq?.next_steps || safe.next_steps),
      };
    });

    const fromRequests = requests
      .filter((r: any) => !sanitizedSessions.some((s: any) => s.request_ref === r.request_ref || s.focus === r.presenting_concern))
      .map((r: any) => ({
        id: `ses-req-${r.id}`,
        session_ref: r.request_ref || r.id,
        request_ref: r.request_ref,
        student_id: r.student_id,
        student_email: r.student_email,
        student_ref: r.student_ref,
        counsellor_name: r.counsellor_name || DEMO_COUNSELLOR_NAME,
        counsellor_email: r.counsellor_email || DEMO_COUNSELLOR,
        focus: r.presenting_concern || r.objective || "1-on-1 counselling session",
        status: r.status === "closed" ? "cancelled" : r.status === "acknowledged" || r.status === "under_review" ? "requested" : r.status || "requested",
        scheduled_for: `${r.appointment_date || r.request_date || new Date().toISOString().slice(0, 10)}T${r.start_time || "10:30"}:00.000Z`,
        mode: r.mode === "online" || r.mode === "video" ? "video" : "in_person",
        venue_or_link: r.meeting_link || r.venue || (r.mode === "online" || r.mode === "video" ? `https://meet.avenues.demo/${String(r.request_ref || "ekh").toLowerCase()}` : "District Career Cell"),
        permitted_summary: r.session_summary || "",
        discussion_points: splitLines(r.discussion_points || r.session_summary),
        recommendations: r.recommendations || "",
        next_steps: normalizeNextSteps(r.next_steps),
        career_roadmap: [],
      }));

    const sessions = [...sanitizedSessions, ...fromRequests];

    const guidance = (store.GuidanceRecord || []).filter(
      (g: any) => g.student_ref === studentRef || String(g.student_email || "").toLowerCase() === studentEmail,
    );
    const followUps = (store.FollowUp || []).filter(
      (f: any) => f.student_ref === studentRef || String(f.student_email || "").toLowerCase() === studentEmail,
    );

    const participants = (store.GroupParticipant || []).filter((p: any) => p.student_ref === studentRef);
    const groups = (store.CounsellingGroup || [])
      .filter((g: any) => (Array.isArray(g.member_refs) && studentRef ? g.member_refs.includes(studentRef) : false))
      .map((g: any) => {
        const part = participants.find((p: any) => p.group_ref === g.group_ref);
        const myAttendance =
          part?.attendance ||
          (Array.isArray(g.present_refs) && g.present_refs.includes(studentRef)
            ? "present"
            : Array.isArray(g.absent_refs) && g.absent_refs.includes(studentRef)
              ? "absent"
              : g.status === "completed"
                ? "present"
                : "not_confirmed");
        return {
          ...g,
          myAttendance,
          myParticipationNotes: part?.participation_notes || "",
          myQuestionsRaised: part?.questions_raised || "",
          discussion_points: splitLines(g.common_discussion || g.topics),
          next_steps_list: normalizeNextSteps(g.next_steps),
        };
      });

    const notifications = (store._notifications || []).filter(
      (n: any) => !n.student_ref || n.student_ref === studentRef,
    );
    const careerHistory = (store._careerHistory || []).filter(
      (c: any) => !c.student_ref || c.student_ref === studentRef,
    );
    const correctionHistory = [
      ...(store._corrections || []).filter((c: any) => c.student_ref === studentRef),
      ...(store._superAdmin?.meAudit || [])
        .filter((m: any) => m.student_ref === studentRef)
        .map((m: any) => ({
          id: m.id,
          student_ref: m.student_ref,
          field_label: m.action,
          previous: "—",
          next: m.document || m.status || "Updated",
          reason: m.detail,
          by: m.by,
          at: m.at,
          record_status: m.status || "recorded",
        })),
    ].sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));

    const updateProfile = (
      patch: Record<string, any>,
      options?: { resubmitForVerification?: boolean; correctionNote?: string },
    ) => {
      if (!student) return;
      resubmitStudentProfile({
        studentId: student.id,
        patch,
        resubmitForVerification: options?.resubmitForVerification,
        correctionNote: options?.correctionNote,
      });
      refresh();
    };

    const logCareerHistory = (entry: {
      item_type: "Career" | "Course" | "Simulation" | "Skill" | "Exam" | "Scholarship";
      title: string;
      cluster: string;
      action: string;
    }) => {
      if (!studentRef) return;
      recordCareerHistoryItem(studentRef, entry);
      refresh();
    };

    const markNotificationRead = (id: string) => {
      markStudentNotificationRead(id);
      refresh();
    };

    const markAllNotificationsRead = () => {
      if (!studentRef) return;
      markAllStudentNotificationsRead(studentRef);
      refresh();
    };

    const toggleActionStep = (guidanceId: string, stepIdx: number) => {
      toggleStudentActionStep(guidanceId, stepIdx);
      refresh();
    };

    const allowed = workspaceOf(user) === "student";
    const retakeRequests = (store.RetakeRequest || []).filter(
      (r: any) => r.student_ref === studentRef || String(r.student_email || "").toLowerCase() === studentEmail,
    );

    return {
      allowed,
      student,
      assessments,
      retakeRequests,
      sessions,
      requests,
      guidance,
      followUps,
      groups,
      pathways: store.Pathway || [],
      notifications,
      careerHistory,
      correctionHistory,
      masterData: store._superAdmin?.masterData || {},
      programmeSettings: store._superAdmin?.programmeSettings || {
        selfRegistrationOpen: true,
        assessmentAccessEnabled: true,
        notificationsEnabled: true,
      },
      assessmentModules: store._superAdmin?.assessmentModules || [],
      assignedCounsellor: student?.counsellor_email
        ? {
            name: student.counsellor_name || DEMO_COUNSELLOR_NAME,
            email: student.counsellor_email,
            cell: "District Career Cell · East Khasi Hills",
            mode: "Online & In-person",
          }
        : null,
      search,
      setSearch,
      refresh,
      updateProfile,
      logCareerHistory,
      markNotificationRead,
      markAllNotificationsRead,
      toggleActionStep,
    };
  }, [user, tick, search, refresh]);

  return <StudentContext.Provider value={value}>{children}</StudentContext.Provider>;
}

export function useStudent() {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error("useStudent must be used inside StudentProvider");
  return ctx;
}
