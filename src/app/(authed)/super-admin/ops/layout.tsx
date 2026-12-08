"use client";

import type { ReactNode } from "react";
import { AdminProvider } from "@/components/admin/AdminProvider";

export default function SuperAdminOpsLayout({ children }: { children: ReactNode }) {
  return <AdminProvider>{children}</AdminProvider>;
}
