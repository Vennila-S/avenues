"use client";

import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { currentUrl } from "@/lib/authReturnTo";
import { clearDemoSession, prepareDemoDataForUser, readDemoSession } from "@/lib/demoAuth";

/**
 * The visitor, resolved once per page load and cached in QueryClient.
 * Demo sessions (role picked on /login) take priority so local RBAC works
 * without a Base44 token.
 */
export const authQuery = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: async () => {
    const demoUser = readDemoSession();
    if (demoUser) {
      // Rebuild mock store for this session email after a full page reload.
      prepareDemoDataForUser(demoUser);
      return { user: demoUser, error: null };
    }

    // No token means no Base44 session; /me could only answer 401.
    if (!base44.auth.hasToken()) return { user: null, error: null };
    try {
      return { user: await base44.auth.me(), error: null };
    } catch (err) {
      if (err?.data?.extra_data?.reason === "user_not_registered") {
        return { user: null, error: { type: "user_not_registered", message: "Not registered" } };
      }
      if (err?.status === 401 || err?.status === 403) return { user: null, error: null };
      throw err;
    }
  },
  staleTime: Infinity,
  retry: false,
});

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const { data, error, isPending } = useQuery(authQuery);

  const value = useMemo(
    () => ({
      user: data?.user ?? null,
      isAuthenticated: !!data?.user,
      isLoadingAuth: isPending,
      authError: data?.error ?? (error ? { type: "unknown", message: error.message ?? "Failed to load session" } : null),
      refresh: () => queryClient.fetchQuery({ ...authQuery, staleTime: 0 }),
      logout: () => {
        clearDemoSession();
        queryClient.setQueryData(authQuery.queryKey, { user: null, error: null });
        if (base44.auth.hasToken?.()) {
          base44.auth.logout(window.location.origin);
          return;
        }
        window.location.href = "/login";
      },
      navigateToLogin: () => {
        if (typeof base44.auth.redirectToLogin === "function" && base44.auth.hasToken?.()) {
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
