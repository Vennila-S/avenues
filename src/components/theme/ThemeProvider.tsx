"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  applyThemeToDocument,
  DEFAULT_THEME,
  readThemeSettings,
  THEME_STORAGE_KEY,
  writeThemeSettings,
  type ThemeSettings,
} from "@/lib/theme";

type ThemeContextValue = {
  settings: ThemeSettings;
  setSettings: (next: Partial<ThemeSettings>) => void;
  resetSettings: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [settings, setSettingsState] = useState<ThemeSettings>(DEFAULT_THEME);

  useEffect(() => {
    const initial = readThemeSettings();
    setSettingsState(initial);
    applyThemeToDocument(initial);

    function onExternal(event: Event) {
      const detail = (event as CustomEvent<ThemeSettings>).detail;
      if (!detail) return;
      setSettingsState(detail);
      applyThemeToDocument(detail);
    }

    function onStorage(event: StorageEvent) {
      if (event.key !== THEME_STORAGE_KEY) return;
      const next = readThemeSettings();
      setSettingsState(next);
      applyThemeToDocument(next);
    }

    window.addEventListener("avenues-theme-change", onExternal as EventListener);
    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener("avenues-theme-change", onExternal as EventListener);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setSettings = useCallback((next: Partial<ThemeSettings>) => {
    setSettingsState((prev) => {
      const merged = { ...prev, ...next };
      writeThemeSettings(merged);
      applyThemeToDocument(merged);
      return merged;
    });
  }, []);

  const resetSettings = useCallback(() => {
    writeThemeSettings(DEFAULT_THEME);
    applyThemeToDocument(DEFAULT_THEME);
    setSettingsState(DEFAULT_THEME);
  }, []);

  const value = useMemo(
    () => ({ settings, setSettings, resetSettings }),
    [settings, setSettings, resetSettings],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}
