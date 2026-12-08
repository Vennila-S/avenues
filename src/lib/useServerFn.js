"use client";

/**
 * Drop-in replacement for TanStack Start's useServerFn.
 * Server modules should export plain async functions (or Next.js server actions).
 */
export function useServerFn(fn) {
  return fn;
}
