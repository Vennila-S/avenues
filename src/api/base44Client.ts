"use client";

import { createClient } from "@base44/sdk";
import { getAppParams } from "@/lib/app-params";
import { mockEntities, shouldUseMockData } from "@/lib/mockEntities";
import { hasDemoSession } from "@/lib/demoAuth";

const { appId, token, functionsVersion, appBaseUrl } = getAppParams();
const isLocalPreview = typeof window !== "undefined" && ["localhost", "127.0.0.1"].includes(window.location.hostname);
const useDemoData = () => isLocalPreview || !appId || hasDemoSession();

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
  entities: createEntitiesProxy(),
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
