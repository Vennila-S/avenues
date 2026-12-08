"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/AuthContext";
import { getMockStore } from "@/lib/mockData";

type MeCounts = {
  registrationBase: number;
  programmeBase: number;
  pending: number;
  returned: number;
  exceptions: number;
  duplicates: number;
};

type MeContextValue = {
  students: any[];
  batches: any[];
  meAudit: any[];
  counts: MeCounts;
  search: string;
  setSearch: (val: string) => void;
  refresh: () => void;
};

const MeContext = createContext<MeContextValue | null>(null);

export function MeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [tick, setTick] = useState(0);
  const [search, setSearch] = useState("");

  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    setTick((n) => n + 1);
  }, [user?.email]);

  const value = useMemo<MeContextValue>(() => {
    void tick;
    const store = getMockStore();
    const students = store.Student || [];

    const emailCounts = students.reduce((acc: Record<string, number>, row: any) => {
      const em = String(row.email || "").toLowerCase();
      if (em) acc[em] = (acc[em] || 0) + 1;
      return acc;
    }, {});

    const counts: MeCounts = {
      registrationBase: students.length,
      programmeBase: students.filter((s: any) => s.registration_status === "verified").length,
      pending: students.filter((s: any) => ["submitted", "pending_verification"].includes(s.registration_status)).length,
      returned: students.filter((s: any) => s.registration_status === "returned").length,
      exceptions: students.filter((s: any) => s.registration_status === "exception").length,
      duplicates: students.filter(
        (s: any) => s.duplicate_of || (s.email && emailCounts[String(s.email).toLowerCase()] > 1) || s.registration_status === "exception",
      ).length,
    };

    return {
      students,
      batches: store._batches || [],
      meAudit: store._superAdmin?.meAudit || [],
      counts,
      search,
      setSearch,
      refresh,
    };
  }, [tick, search, refresh]);

  return <MeContext.Provider value={value}>{children}</MeContext.Provider>;
}

export function useMe() {
  const ctx = useContext(MeContext);
  if (!ctx) throw new Error("useMe must be used inside MeProvider");
  return ctx;
}
