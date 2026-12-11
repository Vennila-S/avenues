import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Peach panel wrapping a white-card-row table (Admin Student records pattern). */
export function CardTableShell({
  className,
  toolbar,
  footer,
  children,
  bodyClassName,
}: {
  className?: string;
  toolbar?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("avenues-surface relative min-w-0 overflow-hidden", className)}>
      <span className="absolute inset-y-0 left-0 w-1.5 bg-[#B35D2D]" aria-hidden="true" />
      {toolbar ? (
        <div className="relative z-[1] flex flex-wrap items-center justify-between gap-2 border-b border-[#B35D2D]/20 px-3 py-2.5 pl-5 sm:px-4 sm:pl-6">
          {toolbar}
        </div>
      ) : null}
      <div className={cn("avenues-inset-canvas relative z-[1] px-3 py-3 pl-4 sm:px-4 sm:pl-5", bodyClassName)}>
        {children}
      </div>
      {footer ? (
        <div className="relative z-[1] flex flex-wrap items-center justify-between gap-2 border-t border-[#B35D2D]/20 px-3 py-2 pl-5 text-[10px] text-muted-foreground sm:px-4 sm:pl-6">
          {footer}
        </div>
      ) : null}
    </section>
  );
}

export function CardTable({
  minWidth = 720,
  className,
  children,
}: {
  minWidth?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className={cn("avenues-card-table text-left", className)} style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}
