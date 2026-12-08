"use client";

import type { ReactNode } from "react";
import { CounsellorShell } from "@/components/counsellor/CounsellorShell";

export default function CounsellorLayout({ children }: { children: ReactNode }) {
  return <CounsellorShell>{children}</CounsellorShell>;
}
