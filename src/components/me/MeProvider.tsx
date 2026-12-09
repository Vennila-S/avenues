"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/AuthContext";
import { getMockStore } from "@/lib/mockData";
import { workspaceOf } from "@/lib/workspaces";

type MeCounts = {
  registrationBase: number;
  programmeBase: number;
  verificationRate: number;
  pending: number;
  returned: number;
  resubmitted: number;
  rejected: number;
  exceptions: number;
  duplicates: number;
  retakePending: number;
  retakeApproved: number;
};

type MeContextValue = {
  allowed: boolean;
  students: any[];
  assessments: any[];
  retakeRequests: any[];
  batches: any[];
  meAudit: any[];
  masterData: any;
  counts: MeCounts;
  search: string;
  setSearch: (val: string) => void;
  refresh: () => void;
};

const MeContext = createContext<MeContextValue | null>(null);

export function MeProvider({
  children,
  allowDelegatedAdmin = false,
}: {
  children: ReactNode;
  allowDelegatedAdmin?: boolean;
}) {
  const { user } = useAuth();
  const [tick, setTick] = useState(0);
  const [search, setSearch] = useState("");

  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    setTick((n) => n + 1);
  }, [user?.email]);

  const role = workspaceOf(user);
  const allowed = role === "me" || (allowDelegatedAdmin && role === "admin") || role === "super_admin";

  const value = useMemo<MeContextValue>(() => {
    void tick;
    const store = getMockStore();
    const students = store.Student || [];
    const activeStudents = students.filter((s: any) => !s.archived);
    const retakeRequests = store.RetakeRequest || [];

    const emailCounts = activeStudents.reduce((acc: Record<string, number>, row: any) => {
      const em = String(row.email || "").toLowerCase();
      if (em) acc[em] = (acc[em] || 0) + 1;
      return acc;
    }, {});

    const regBase = activeStudents.length;
    const progBase = activeStudents.filter((s: any) => s.registration_status === "verified").length;

    const counts: MeCounts = {
      registrationBase: regBase,
      programmeBase: progBase,
      verificationRate: regBase ? Math.round((progBase / regBase) * 100) : 0,
      pending: activeStudents.filter((s: any) => ["submitted", "pending_verification"].includes(s.registration_status)).length,
      returned: activeStudents.filter((s: any) => s.registration_status === "returned").length,
      resubmitted: activeStudents.filter((s: any) => s.registration_status === "resubmitted").length,
      rejected: activeStudents.filter((s: any) => s.registration_status === "rejected").length,
      exceptions: activeStudents.filter((s: any) => s.registration_status === "exception").length,
      duplicates: activeStudents.filter(
        (s: any) => s.duplicate_of || (s.email && emailCounts[String(s.email).toLowerCase()] > 1) || s.registration_status === "exception",
      ).length,
      retakePending: retakeRequests.filter((r: any) => r.status === "pending_approval").length,
      retakeApproved: retakeRequests.filter((r: any) => r.status === "approved").length,
    };

    return {
      allowed,
      students: activeStudents,
      assessments: store.Assessment || [],
      retakeRequests,
      batches: store._batches || [],
      meAudit: store._superAdmin?.meAudit || [],
      masterData: store._superAdmin?.masterData || {},
      counts,
      search,
      setSearch,
      refresh,
    };
  }, [allowed, tick, search, refresh]);

  return <MeContext.Provider value={value}>{children}</MeContext.Provider>;
}

export function useMe() {
  const ctx = useContext(MeContext);
  if (!ctx) throw new Error("useMe must be used inside MeProvider");
  return ctx;
}
