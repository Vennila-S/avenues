"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { UserNotRegistered } from "@/components/auth/UserNotRegistered";
import { Loading } from "@/components/common/Loading";
import { useAuth } from "@/lib/AuthContext";

function AuthLoading({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Loading label={label} />
    </div>
  );
}

/**
 * Client-side gate for signed-in workspaces.
 * Defers rendering children until after mount so SSR and initial client HTML
 * match identically regardless of localStorage demo state.
 */
export function AuthGateClient({ children }: { children: ReactNode }) {
  const { user, isLoadingAuth, authError } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const errorType = authError && typeof authError === "object" && "type" in authError ? String((authError as { type?: string }).type || "") : "";

  useEffect(() => {
    if (!mounted || isLoadingAuth) return;
    if (user) return;
    if (errorType === "user_not_registered") return;
    const returnTo = typeof window !== "undefined" ? window.location.href : pathname;
    const params = new URLSearchParams({
      returnTo: returnTo || "/",
      from_url: returnTo || "/",
    });
    router.replace(`/login?${params.toString()}`);
  }, [mounted, errorType, isLoadingAuth, pathname, router, user]);

  if (!mounted || isLoadingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loading label="Checking your session…" />
      </div>
    );
  }

  if (errorType === "user_not_registered") {
    return <UserNotRegistered />;
  }

  if (!user) {
    return <AuthLoading label="Redirecting to sign in…" />;
  }

  return <>{children}</>;
}
