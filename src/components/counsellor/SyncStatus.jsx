import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "ekh-iyep-counsellor-drafts";
const SyncContext = createContext(null);

// Keeps track of work saved on this device and whether the portal can reach the network.
// A draft only becomes "synced" after its save handler actually completes.
export function SyncProvider({ children }) {
  const [online, setOnline] = useState(true);
  const [drafts, setDrafts] = useState([]);
  const [lastSync, setLastSync] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const stored = JSON.parse(raw);
        if (Array.isArray(stored)) setDrafts(stored.map((draft) => ({ ...draft, submit: null })));
      }
    } catch {
      // A blocked or full storage area simply means no local drafts.
    }
    setOnline(navigator.onLine !== false);
    setHydrated(true);
  }, []);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const serialisable = drafts.map(({ key, label, payload, savedAt }) => ({ key, label, payload, savedAt }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serialisable));
    } catch {
      // Ignore storage failures; the draft stays in memory.
    }
  }, [drafts, hydrated]);

  const saveDraft = useCallback((key, label, payload, submit) => {
    setDrafts((prev) => [
      { key, label, payload, submit: submit || null, savedAt: new Date().toISOString() },
      ...prev.filter((draft) => draft.key !== key),
    ]);
    setFailed(false);
  }, []);

  const discardDraft = useCallback((key) => {
    setDrafts((prev) => prev.filter((draft) => draft.key !== key));
  }, []);

  const syncNow = useCallback(async () => {
    if (!drafts.length || syncing) return;
    setSyncing(true);
    setFailed(false);
    const remaining = [];
    for (const draft of drafts) {
      if (!draft.submit) {
        remaining.push(draft);
        continue;
      }
      try {
        await draft.submit(draft.payload);
      } catch {
        remaining.push(draft);
      }
    }
    setDrafts(remaining);
    setSyncing(false);
    if (remaining.length) {
      setFailed(true);
    } else {
      setLastSync(new Date().toISOString());
    }
  }, [drafts, syncing]);

  const status = useMemo(() => {
    if (!online) return "offline";
    if (failed) return "failed";
    if (syncing) return "syncing";
    if (drafts.length) return "pending";
    return "synced";
  }, [online, failed, syncing, drafts.length]);

  const value = useMemo(
    () => ({ online, status, drafts, lastSync, syncing, saveDraft, discardDraft, syncNow }),
    [online, status, drafts, lastSync, syncing, saveDraft, discardDraft, syncNow],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync() {
  const context = useContext(SyncContext);
  if (!context) throw new Error("useSync must be used inside SyncProvider");
  return context;
}

export function OfflineNotice({ label = "You are currently offline." }) {
  const { online } = useSync();
  if (online) return null;
  return (
    <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] leading-relaxed text-amber-800">
      {label} Permitted draft changes are saved on this device and stay in the sync queue until a connection
      returns.
    </p>
  );
}