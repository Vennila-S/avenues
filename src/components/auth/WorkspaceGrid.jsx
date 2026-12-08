import {
  Building2,
  ClipboardCheck,
  Crown,
  GraduationCap,
  HeartHandshake,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

// The six role workspaces. Selecting one decides the workspace the sign-in opens.
export const WORKSPACES = [
  { key: "student", label: "Student", icon: GraduationCap },
  { key: "me", label: "M&E", icon: ClipboardCheck },
  { key: "counsellor", label: "Counsellor", icon: HeartHandshake },
  { key: "admin", label: "Admin", icon: ShieldCheck },
  { key: "super_admin", label: "Super Admin", icon: Crown },
  { key: "client", label: "Client", icon: Building2 },
];

export function WorkspaceGrid({ onSelect, selectedKey }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {WORKSPACES.map((workspace) => {
        const Icon = workspace.icon;
        const active = selectedKey === workspace.key;
        return (
          <button
            key={workspace.key}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(workspace)}
            className={cn(
              "group flex flex-col items-start gap-2 rounded-xl border bg-card p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-sm",
              active ? "border-primary/60 shadow-sm" : "border-border",
            )}
          >
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground group-hover:bg-primary group-hover:text-primary-foreground",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-[12.5px] font-medium leading-tight">{workspace.label}</span>
          </button>
        );
      })}
    </div>
  );
}