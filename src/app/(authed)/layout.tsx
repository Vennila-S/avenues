"use client";

import type { ReactNode } from "react";
import { AuthGateClient } from "@/components/auth/AuthGateClient";

export default function AuthedLayout({ children }: { children: ReactNode }) {
  return <AuthGateClient>{children}</AuthGateClient>;
}
