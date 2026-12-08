"use client";

import type { ReactNode } from "react";
import { MeShell } from "@/components/me/MeShell";

export default function MeLayout({ children }: { children: ReactNode }) {
  return <MeShell>{children}</MeShell>;
}
