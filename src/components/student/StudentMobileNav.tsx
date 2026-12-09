"use client";

import { Link, useRouterState } from "@/lib/router";
import {
  CalendarClock,
  Compass,
  FileText,
  LayoutDashboard,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/student", label: "Home", icon: LayoutDashboard, exact: true },
  { to: "/student/assessments", label: "Test", icon: Sparkles },
  { to: "/student/counselling", label: "Coach", icon: CalendarClock },
  { to: "/student/reports", label: "Reports", icon: FileText },
  { to: "/student/careers", label: "Explore", icon: Compass },
];

/** Sticky bottom tabs for phones — primary student journeys in thumb reach. */
export function StudentMobileNav() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/95 backdrop-blur-xl lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      aria-label="Student primary navigation"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5 gap-0.5 px-1 pt-1.5 pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.exact
            ? pathname === tab.to
            : pathname === tab.to || pathname.startsWith(`${tab.to}/`);
          return (
            <li key={tab.to}>
              <Link
                to={tab.to}
                className={cn(
                  "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-medium transition-colors",
                  active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className={cn("h-5 w-5", active && "text-primary")} aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
