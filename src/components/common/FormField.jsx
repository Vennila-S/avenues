import { cn } from "@/lib/utils";

export const inputClass =
  "h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export const textareaClass = cn(inputClass, "h-auto min-h-[76px] py-2 leading-relaxed");

export function FormField({ label, htmlFor, hint, children, className }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-[12px] font-medium text-foreground">
        {label}
      </label>
      {children}
      {hint && <p className="text-[11px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}