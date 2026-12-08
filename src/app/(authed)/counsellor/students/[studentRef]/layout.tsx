"use client";

import type { ReactNode } from "react";
import { StudentProfileChrome } from "@/components/counsellor/students/StudentProfileChrome";

export default function StudentProfileLayout({ children }: { children: ReactNode }) {
  return <StudentProfileChrome>{children}</StudentProfileChrome>;
}
