"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/AuthContext";
import { getMockStore, DEMO_COUNSELLOR_NAME, DEMO_COUNSELLOR } from "@/lib/mockData";
import {
  markAllStudentNotificationsRead,
  markStudentNotificationRead,
  recordCareerHistoryItem,
  resubmitStudentProfile,
  toggleStudentActionStep,
} from "@/lib/demoStoreOps";

type StudentContextValue = {
  student: any | null;
  assessments: any[];
  sessions: any[];
  requests: any[];
  guidance: any[];
  followUps: any[];
  groups: any[];
  pathways: any[];
  notifications: any[];
  careerHistory: any[];
  correctionHistory: any[];
  programmeSettings: Record<string, any>;
  assessmentModules: any[];
  assignedCounsellor: { name: string; email: string; cell: string; mode: string };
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

    // Strip confidential counsellor-only fields and merge any Counsellor-completed CounsellingRequest reviews into sessions
    const sanitizedSessions = rawSessions.map((s: any) => {
      const { confidential_note: _c1, confidential_notes: _c2, ...safe } = s;
      return {
        ...safe,
        session_ref: safe.session_ref || safe.id?.toUpperCase(),
        discussion_points: splitLines(safe.discussion_points || safe.permitted_summary),
        next_steps: normalizeNextSteps(safe.next_steps),
      };
    });

    const fromCompletedRequests = requests
      .filter((r: any) => r.status === "completed" && (r.session_summary || r.discussion_points || r.recommendations || r.next_steps))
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
        status: "completed",
        scheduled_for: `${r.appointment_date || r.request_date || new Date().toISOString().slice(0, 10)}T${r.start_time || "10:30"}:00.000Z`,
        mode: r.mode === "online" ? "video" : "in_person",
        venue_or_link: r.mode === "online" ? "Online session" : "District Career Cell",
        permitted_summary: r.session_summary || "",
        discussion_points: splitLines(r.discussion_points || r.session_summary),
        recommendations: r.recommendations || "",
        next_steps: normalizeNextSteps(r.next_steps),
        career_roadmap: [],
      }));

    const sessions = [...sanitizedSessions, ...fromCompletedRequests];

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

    return {
      student,
      assessments,
      sessions,
      requests,
      guidance,
      followUps,
      groups,
      pathways: store.Pathway || [],
      notifications,
      careerHistory,
      correctionHistory,
      programmeSettings: store._superAdmin?.programmeSettings || {
        selfRegistrationOpen: true,
        assessmentAccessEnabled: true,
        notificationsEnabled: true,
      },
      assessmentModules: store._superAdmin?.assessmentModules || [],
      assignedCounsellor: {
        name: student?.counsellor_name || DEMO_COUNSELLOR_NAME,
        email: student?.counsellor_email || DEMO_COUNSELLOR,
        cell: "District Career Cell · East Khasi Hills",
        mode: "Online & In-person",
      },
      search,
      setSearch,
      refresh,
      updateProfile,
      logCareerHistory,
      markNotificationRead,
      markAllNotificationsRead,
      toggleActionStep,
    };
  }, [user?.email, tick, search, refresh]);

  return <StudentContext.Provider value={value}>{children}</StudentContext.Provider>;
}

export function useStudent() {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error("useStudent must be used inside StudentProvider");
  return ctx;
}
