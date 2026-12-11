import type { ReactNode } from "react";

/** Short “what this page is / what you do here” line under top KPI tiles (or under the header). */
export function PageRoleSummary({ children }: { children: ReactNode }) {
  return <p className="type-muted max-w-3xl text-[12.5px] leading-relaxed">{children}</p>;
}
