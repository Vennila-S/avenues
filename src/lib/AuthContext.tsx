"use client";

import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { base44 } from "@/api/base44Client";
import { currentUrl } from "@/lib/authReturnTo";
import { clearDemoSession, prepareDemoDataForUser, readDemoSession } from "@/lib/demoAuth";
import type { AuthSession, DemoUser } from "@/types/avenues";

type AuthError = { type: string; message: string } | null;

type AuthContextValue = {
  user: DemoUser | Record<string, unknown> | null;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  authError: AuthError;
  refresh: () => Promise<AuthSession>;
  logout: () => void;
  navigateToLogin: () => void;
};

export const authQuery = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: async (): Promise<AuthSession> => {
    const demoUser = readDemoSession();
    if (demoUser) {
      prepareDemoDataForUser(demoUser);
      return { user: demoUser, error: null };
    }

    if (!base44.auth.hasToken()) return { user: null, error: null };
    try {
      return { user: await base44.auth.me(), error: null };
    } catch (err: unknown) {
      const error = err as { data?: { extra_data?: { reason?: string } }; status?: number; message?: string };
      if (error?.data?.extra_data?.reason === "user_not_registered") {
        return { user: null, error: { type: "user_not_registered", message: "Not registered" } };
      }
      if (error?.status === 401 || error?.status === 403) return { user: null, error: null };
      throw err;
    }
  },
  staleTime: Infinity,
  retry: false,
});

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data, error, isPending } = useQuery(authQuery);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: data?.user ?? null,
      isAuthenticated: !!data?.user,
      isLoadingAuth: isPending,
      authError: data?.error ?? (error ? { type: "unknown", message: error.message ?? "Failed to load session" } : null),
      refresh: () => queryClient.fetchQuery({ ...authQuery, staleTime: 0 }),
      logout: () => {
        clearDemoSession();
        queryClient.setQueryData(authQuery.queryKey, { user: null, error: null });
        if (base44.auth.hasToken()) {
          base44.auth.logout(window.location.origin);
          return;
        }
        window.location.href = "/login";
      },
      navigateToLogin: () => {
        if (typeof base44.auth.redirectToLogin === "function" && base44.auth.hasToken()) {
          base44.auth.redirectToLogin(currentUrl());
          return;
        }
        window.location.href = `/login?returnTo=${encodeURIComponent(currentUrl())}`;
      },
    }),
    [data, error, isPending, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
