"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/AuthContext";
import { getMockStore } from "@/lib/mockData";
import { mutateSuperAdmin } from "@/lib/demoStoreOps";
import { workspaceOf } from "@/lib/workspaces";

type SuperAdminContextValue = {
  allowed: boolean;
  actorName: string;
  sa: any;
  students: any[];
  assessments: any[];
  retakeRequests: any[];
  requests: any[];
  sessions: any[];
  groups: any[];
  guidance: any[];
  followUps: any[];
  pathways: any[];
  corrections: any[];
  batches: any[];
  search: string;
  setSearch: (val: string) => void;
  refresh: () => void;
  mutate: (action: string, target: string, detail: string, fn: (sa: any, store: any) => void) => void;
};

const SuperAdminContext = createContext<SuperAdminContextValue | null>(null);

export function SuperAdminProvider({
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

  const workspace = workspaceOf(user);
  const allowed = workspace === "super_admin" || (allowDelegatedAdmin && workspace === "admin");
  const actorName = (user as { full_name?: string })?.full_name || (workspace === "admin" ? "Programme Administrator" : "Avenues Platform Lead");
  const actorRole = workspace === "admin" ? "Admin" : "Super Admin";

  const value = useMemo<SuperAdminContextValue>(() => {
    void tick;
    const store = getMockStore();
    return {
      allowed,
      actorName,
      sa: store._superAdmin || {},
      students: store.Student || [],
      assessments: store.Assessment || [],
      retakeRequests: store.RetakeRequest || [],
      requests: store.CounsellingRequest || [],
      sessions: store.Session || [],
      groups: store.CounsellingGroup || [],
      guidance: store.GuidanceRecord || [],
      followUps: store.FollowUp || [],
      pathways: store.Pathway || [],
      corrections: store._corrections || [],
      batches: store._batches || [],
      search,
      setSearch,
      refresh,
      mutate: (action, target, detail, fn) => {
        mutateSuperAdmin(actorName, action, target, detail, fn, actorRole);
        refresh();
      },
    };
  }, [allowed, actorName, actorRole, tick, search, refresh]);

  return <SuperAdminContext.Provider value={value}>{children}</SuperAdminContext.Provider>;
}

export function useSuperAdmin() {
  const ctx = useContext(SuperAdminContext);
  if (!ctx) throw new Error("useSuperAdmin must be used inside SuperAdminProvider");
  return ctx;
}
