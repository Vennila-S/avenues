"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { UserNotRegistered } from "@/components/auth/UserNotRegistered";
import { Loading } from "@/components/common/Loading";
import { useAuth } from "@/lib/AuthContext";

/**
 * Client-side gate for signed-in workspaces (replaces TanStack beforeLoad requireSignedIn).
 */
export function AuthGateClient({ children }: { children: ReactNode }) {
  const { user, isLoadingAuth, authError } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const errorType = authError && typeof authError === "object" && "type" in authError ? String((authError as { type?: string }).type || "") : "";

  useEffect(() => {
    if (isLoadingAuth) return;
    if (user) return;
    if (errorType === "user_not_registered") return;
    const returnTo = typeof window !== "undefined" ? window.location.href : pathname;
    const params = new URLSearchParams({
      returnTo: returnTo || "/",
      from_url: returnTo || "/",
    });
    router.replace(`/login?${params.toString()}`);
  }, [errorType, isLoadingAuth, pathname, router, user]);

  if (isLoadingAuth) {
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
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loading label="Redirecting to sign in…" />
      </div>
    );
  }

  return <>{children}</>;
}
