import { getAccessToken } from "@base44/sdk";

const isBrowser = typeof window !== "undefined";

const isClearAccessTokenRequested = () =>
  isBrowser && new URLSearchParams(window.location.search).get("clear_access_token") === "true";

const clearStoredAccessToken = () => {
  window.localStorage.removeItem("base44_access_token");
  window.localStorage.removeItem("token");
};

function env(name) {
  if (typeof process !== "undefined" && process.env) {
    return process.env[name] || process.env[`NEXT_PUBLIC_${name.replace(/^VITE_/, "")}`] || process.env[name.replace(/^VITE_/, "NEXT_PUBLIC_")];
  }
  return undefined;
}

export function getAppParams() {
  if (isClearAccessTokenRequested()) clearStoredAccessToken();
  return {
    appId: process.env.NEXT_PUBLIC_BASE44_APP_ID || env("VITE_BASE44_APP_ID"),
    token: isBrowser ? getAccessToken() : null,
    functionsVersion:
      (isBrowser && new URLSearchParams(window.location.search).get("functions_version")?.trim()) ||
      process.env.NEXT_PUBLIC_BASE44_FUNCTIONS_VERSION ||
      env("VITE_BASE44_FUNCTIONS_VERSION"),
    appBaseUrl: process.env.NEXT_PUBLIC_BASE44_APP_BASE_URL || env("VITE_BASE44_APP_BASE_URL"),
  };
}
