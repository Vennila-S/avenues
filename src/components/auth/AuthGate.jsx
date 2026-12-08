"use client";

import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { UserNotRegistered } from "@/components/auth/UserNotRegistered";

class NotRegisteredError extends Error {}

/**
 * Legacy TanStack gate helpers. Prefer AuthGateClient in App Router layouts.
 */
export async function requireSignedIn() {
  throw new Error("requireSignedIn is not used under Next.js App Router; use AuthGateClient instead.");
}

export function AuthGateError({ error }) {
  return error instanceof NotRegisteredError ? <UserNotRegistered /> : <DefaultCatchBoundary error={error} />;
}

export { NotRegisteredError };
