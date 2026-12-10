"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@/lib/useServerFn";
import { getAdminWorkspace } from "@/lib/admin-fns";
import { buildQueue, filterStudents, summaryOf } from "@/lib/admin-model";

const AdminContext = createContext(null);

export const EMPTY_FILTERS = {
  search: "",
  ref: "",
  name: "",
  district: "",
  block: "",
  institution: "",
  category: "",
  classYear: "",
  cohort: "",
  gender: "",
  ageGroup: "",
  registration: "",
  verification: "",
  assessment: "",
  quality: "",
  from: "",
  to: "",
  showArchived: false,
};

export function AdminProvider({ children }) {
  const fetchWorkspace = useServerFn(getAdminWorkspace);
  const fetchRef = useRef(fetchWorkspace);
  fetchRef.current = fetchWorkspace;

  const [dataset, setDataset] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const load = useCallback(async () => {
    setStatus((current) => (current === "ready" ? "refreshing" : "loading"));
    try {
      const data = await fetchRef.current();
      setDataset(data);
      setStatus("ready");
      setError("");
    } catch (err) {
      const forbidden = err?.status === 403 || /restricted|forbidden|unauthor/i.test(err?.message || "");
      setStatus(forbidden ? "forbidden" : "error");
      setError(err?.message || "The programme data could not be loaded.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const update = useCallback((patch) => {
    setFilters((current) => {
      const next = { ...current, ...patch };
      if (patch.district !== undefined && patch.district !== current.district) {
        next.block = "";
        next.institution = "";
      }
      if (patch.block !== undefined && patch.block !== current.block) next.institution = "";
      return next;
    });
  }, []);

  const clear = useCallback(() => setFilters(EMPTY_FILTERS), []);

  const students = useMemo(
    () => (dataset ? filterStudents(dataset.students, filters) : []),
    [dataset, filters],
  );
  const summary = useMemo(() => (dataset ? summaryOf(students, dataset) : null), [dataset, students]);
  const queue = useMemo(() => (dataset ? buildQueue(dataset, students) : []), [dataset, students]);

  const value = useMemo(
    () => ({
      dataset,
      students,
      summary,
      queue,
      filters,
      update,
      clear,
      status,
      error,
      refresh: load,
    }),
    [dataset, students, summary, queue, filters, update, clear, status, error, load],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) throw new Error("useAdmin must be used inside AdminProvider");
  return context;
}