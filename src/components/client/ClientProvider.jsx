"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@/lib/useServerFn";
import { getClientDataset } from "@/lib/client-fns";
import { buildModel, emptyFilters } from "@/lib/client-model";

const ClientContext = createContext(null);

export function ClientProvider({ children }) {
  const fetchDataset = useServerFn(getClientDataset);
  const fetchRef = useRef(fetchDataset);
  fetchRef.current = fetchDataset;

  const [dataset, setDataset] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [filters, setFilters] = useState(emptyFilters);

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
      setError(err?.message || "The programme dataset could not be loaded.");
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

  const setPeriod = useCallback((patch) => {
    setFilters((current) => ({ ...current, period: { ...current.period, ...patch } }));
  }, []);

  const clear = useCallback(() => setFilters(emptyFilters()), []);

  const model = useMemo(() => (dataset ? buildModel(dataset, filters) : null), [dataset, filters]);

  const value = useMemo(
    () => ({
      dataset,
      model,
      status,
      error,
      filters,
      update,
      setPeriod,
      clear,
      refresh: load,
    }),
    [dataset, model, status, error, filters, update, setPeriod, clear, load],
  );

  return <ClientContext.Provider value={value}>{children}</ClientContext.Provider>;
}

export function useClient() {
  const context = useContext(ClientContext);
  if (!context) throw new Error("useClient must be used inside ClientProvider");
  return context;
}