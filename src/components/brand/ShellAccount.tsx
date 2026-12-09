"use client";

import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { shellSidebarAction, shellSidebarMuted } from "@/lib/shellStyles";

function initialsOf(value?: string | null) {
  return String(value || "User")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

type ShellAccountProps = {
  name?: string | null;
  email?: string | null;
  roleLabel: string;
  detail?: string | null;
  onSignOut: () => void;
  signOutLabel?: string;
  footnote?: string | null;
  className?: string;
};

/** Sidebar footer: profile summary + Sign out (shared across role shells). */
export function ShellAccount({
  name,
  email,
  roleLabel,
  detail,
  onSignOut,
  signOutLabel = "Sign out",
  footnote,
  className,
}: ShellAccountProps) {
  return (
    <div className={cn("mt-4 border-t border-white/25 pt-3", className)}>
      <div className="flex items-center gap-2.5 px-1">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/20 text-[10.5px] font-medium text-sidebar-foreground">
          {initialsOf(name || email)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium text-sidebar-foreground">{name || roleLabel}</p>
          <p className={cn("truncate text-[11px] font-normal", shellSidebarMuted)}>{detail || email || roleLabel}</p>
        </div>
      </div>
      <button type="button" onClick={onSignOut} className={cn("mt-2", shellSidebarAction)}>
        <LogOut className="h-4 w-4" aria-hidden="true" /> {signOutLabel}
      </button>
      {footnote ? (
        <p className={cn("mt-2 px-1 text-[11px] font-normal leading-snug", shellSidebarMuted)}>{footnote}</p>
      ) : null}
    </div>
  );
}
