"use client";

import { createClient } from "@base44/sdk";
import { getAppParams } from "@/lib/app-params";
import { mockEntities, shouldUseMockData } from "@/lib/mockEntities";
import { hasDemoSession } from "@/lib/demoAuth";

const { appId, token, functionsVersion, appBaseUrl } = getAppParams();
const isLocalPreview = typeof window !== "undefined" && ["localhost", "127.0.0.1"].includes(window.location.hostname);
const useDemoData = () => isLocalPreview || !appId || hasDemoSession();

/**
 * Platform analytics posts to `/api/apps/<id>/analytics/track/batch`.
 * That route exists on Base44 hosting / the Vite platform proxy — not on plain
 * Next.js localhost — so leave tracking off unless explicitly enabled or we
 * clearly look hosted.
 */
function shouldEnableAnalytics() {
  const flag =
    (typeof process !== "undefined" &&
      (process.env.NEXT_PUBLIC_BASE44_ANALYTICS || process.env.VITE_BASE44_ANALYTICS)) ||
    "";
  if (flag === "true") return true;
  if (flag === "false") return false;
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")) return false;
  return Boolean(appBaseUrl) || host.includes("base44");
}

/** Real SDK client — never spread this object; `asServiceRole` is a throwing getter. */
let sdk = null;
try {
  sdk = !isLocalPreview && appId ? createClient({
    appId,
    token: token ?? undefined,
    functionsVersion,
    serverUrl: "",
    appBaseUrl,
  }) : null;
} catch {
  sdk = null;
}

function createEntitiesProxy() {
  return new Proxy(
    {},
    {
      get(_target, entityName) {
        if (typeof entityName === "symbol") return undefined;
        if (useDemoData() || shouldUseMockData(sdk)) {
          return mockEntities[entityName] || mockEntities.Student;
        }
        return sdk?.entities?.[entityName];
      },
    },
  );
}

const demoAuth = {
  hasToken() {
    return useDemoData() ? hasDemoSession() : Boolean(sdk?.auth?.hasToken?.());
  },
  async isAuthenticated() {
    if (hasDemoSession()) return true;
    if (useDemoData()) return false;
    try {
      return Boolean(await sdk?.auth?.isAuthenticated?.());
    } catch {
      return false;
    }
  },
  async me() {
    if (hasDemoSession()) {
      const { readDemoSession } = await import("@/lib/demoAuth");
      return readDemoSession();
    }
    if (useDemoData()) return null;
    return sdk?.auth?.me?.();
  },
  async updateMe(payload) {
    if (useDemoData()) return payload;
    return sdk?.auth?.updateMe?.(payload);
  },
  logout(returnUrl) {
    if (useDemoData()) {
      window.location.href = returnUrl || "/login";
      return;
    }
    return sdk?.auth?.logout?.(returnUrl);
  },
  redirectToLogin(returnUrl) {
    window.location.href = `/login?returnTo=${encodeURIComponent(returnUrl || "/")}`;
  },
  setToken(next) {
    if (useDemoData()) return;
    return sdk?.auth?.setToken?.(next);
  },
};

/**
 * App-facing Base44 facade. Uses mock entities for local demo sessions and
 * never enumerates the SDK (avoids the asServiceRole getter crash).
 */
export const base44 = {
  auth: demoAuth,
  // Mock/SDK entity surface varies by environment; keep calls loose for the demo client.
  entities: createEntitiesProxy() as any,
  get integrations() {
    return sdk?.integrations;
  },
  get appLogs() {
    return sdk?.appLogs;
  },
  get connectors() {
    return sdk?.connectors;
  },
  get agents() {
    return sdk?.agents;
  },
  get sso() {
    return sdk?.sso;
  },
};
