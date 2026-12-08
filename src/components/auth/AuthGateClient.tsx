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
 * Client-side gate for signed-in workspaces (replaces TanStack beforeLoad requireSignedIn).
 */
export function AuthGateClient({ children }: { children: ReactNode }) {
  const { user, isLoadingAuth, authError } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  // Keep SSR and the first client paint on the same loading shell so auth
  // resolution cannot hydrate a different tree (BootScreen vs spinner).
  const [mounted, setMounted] = useState(false);

  const errorType = authError && typeof authError === "object" && "type" in authError ? String((authError as { type?: string }).type || "") : "";

  useEffect(() => {
    setMounted(true);
  }, []);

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
  }, [errorType, isLoadingAuth, mounted, pathname, router, user]);

  if (!mounted || isLoadingAuth) {
    return <AuthLoading label="Checking your session…" />;
  }

  if (errorType === "user_not_registered") {
    return <UserNotRegistered />;
  }

  if (!user) {
    return <AuthLoading label="Redirecting to sign in…" />;
  }

  return <>{children}</>;
}
