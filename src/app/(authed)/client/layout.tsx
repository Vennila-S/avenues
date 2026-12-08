"use client";

import type { ReactNode } from "react";
import { ClientProvider } from "@/components/client/ClientProvider";
import { ClientShell } from "@/components/client/ClientShell";

export default function ClientLayout({ children }: { children: ReactNode }) {
  return (
    <ClientProvider>
      <ClientShell>{children}</ClientShell>
    </ClientProvider>
  );
}
