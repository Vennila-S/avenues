"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@/lib/useServerFn";
import { getMeWorkspace } from "@/lib/me-fns";
import { EMPTY_FILTERS as MODEL_FILTERS, filterStudents, summaryOf } from "@/lib/admin-model";

const MeContext = createContext(null);

export const EMPTY_FILTERS = { ...MODEL_FILTERS };

export function MeProvider({ children }) {
  const fetchWorkspace = useServerFn(getMeWorkspace);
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
  const queue = useMemo(() => (dataset ? buildMeQueue(dataset, students) : []), [dataset, students]);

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

  return <MeContext.Provider value={value}>{children}</MeContext.Provider>;
}

export function useMe() {
  const context = useContext(MeContext);
  if (!context) throw new Error("useMe must be used inside MeProvider");
  return context;
}

/** M&E action queue: verification work first, then duplicates and uploads. */
function buildMeQueue(dataset, students) {
  const pending = students.filter((student) => ["pending", "under_review"].includes(student.verification));
  const returned = students.filter((student) => student.verification === "returned");
  const duplicates = students.filter((student) => student.quality?.status === "duplicate");
  const reverification = students.filter((student) => student.quality?.reverification);
  const missingDocs = students.filter(
    (student) =>
      ["pending", "under_review"].includes(student.verification) &&
      (!student.id_documents || student.id_documents.length === 0),
  );
  const invalidBatches = (dataset.batches || []).filter((batch) => batch.status === "processed_with_errors");

  const items = [];
  if (pending.length) {
    items.push({
      key: "pending_verify",
      tone: "info",
      count: pending.length,
      title: `${pending.length} registration${pending.length === 1 ? "" : "s"} awaiting verification`,
      detail: "Review details and supporting documents, then verify into the Programme Base or return for correction.",
      to: "/me/verification",
      search: { verification: "awaiting" },
    });
  }
  if (reverification.length) {
    items.push({
      key: "reverification",
      tone: "critical",
      count: reverification.length,
      title: `${reverification.length} corrected record${reverification.length === 1 ? "" : "s"} need re-verification`,
      detail: "Admin changed eligibility fields on previously verified students.",
      to: "/me/verification",
      search: { quality: "reverification" },
    });
  }
  if (missingDocs.length) {
    items.push({
      key: "documents",
      tone: "caution",
      count: missingDocs.length,
      title: `${missingDocs.length} record${missingDocs.length === 1 ? "" : "s"} missing identification documents`,
      detail: "M&E uploads ID documents against the student record — students do not upload these themselves.",
      to: "/me/students",
      search: { verification: "awaiting" },
    });
  }
  if (duplicates.length) {
    items.push({
      key: "duplicates",
      tone: "critical",
      count: duplicates.length,
      title: `${duplicates.length} possible duplicate record${duplicates.length === 1 ? "" : "s"} flagged`,
      detail: "Review discrepancies before verifying into the Programme Base.",
      to: "/me/students",
      search: { quality: "duplicate" },
    });
  }
  if (returned.length) {
    items.push({
      key: "returned",
      tone: "caution",
      count: returned.length,
      title: `${returned.length} registration${returned.length === 1 ? "" : "s"} returned for Admin correction`,
      detail: "Waiting on Admin before M&E can verify again.",
      to: "/me/registrations",
      search: { verification: "returned" },
    });
  }
  if (invalidBatches.length) {
    items.push({
      key: "uploads",
      tone: "caution",
      count: invalidBatches.length,
      title: `${invalidBatches.length} bulk upload batch${invalidBatches.length === 1 ? "" : "es"} need attention`,
      detail: "Some rows failed validation. Download the error report and re-upload corrected rows.",
      to: "/me/uploads",
      search: {},
    });
  }
  return items;
}
