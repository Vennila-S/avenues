import { cn } from "@/lib/utils";

/** Premium institutional sidebar chrome — works on dark and light sidebars */
export const shellAside =
  "avenues-sidebar avenues-scroll border-r border-sidebar-border/80 text-sidebar-foreground shadow-[6px_0_24px_rgba(15,18,28,0.08)]";

export const shellAsidePad = "px-3.5 py-5";

export const shellMobileDrawer = cn(shellAside, "absolute inset-y-0 left-0 overflow-y-auto");

export function shellNavLink(active: boolean) {
  return cn(
    "group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[14px] font-normal transition-all duration-200",
    active
      ? "bg-sidebar-primary font-medium text-sidebar-primary-foreground shadow-[0_2px_10px_rgba(0,0,0,0.10)]"
      : "text-sidebar-foreground/78 hover:bg-sidebar-accent/90 hover:text-sidebar-foreground",
  );
}

export const shellNavGroupLabel =
  "px-2.5 text-[11.5px] font-medium uppercase tracking-[0.16em] text-sidebar-foreground/48";

export const shellWorkspaceLabel =
  "mt-1.5 pl-[38px] text-[11.5px] font-medium uppercase tracking-[0.16em] text-sidebar-foreground/52";

export const shellSidebarCard =
  "rounded-xl border border-sidebar-foreground/10 bg-sidebar-foreground/[0.05] px-3 py-2.5";

export const shellSidebarCardStrong =
  "rounded-xl border border-sidebar-foreground/12 bg-sidebar-foreground/[0.07] px-3 py-2.5";

export const shellSidebarMuted = "text-sidebar-foreground/60";

export const shellSidebarAction =
  "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[14px] font-normal text-sidebar-foreground/70 transition-colors duration-200 hover:bg-sidebar-accent hover:text-sidebar-foreground";

export const shellMain = "min-h-screen bg-background text-foreground";

export const shellHeader =
  "sticky top-0 z-30 border-b border-border/70 bg-background/88 backdrop-blur-xl print:hidden";
