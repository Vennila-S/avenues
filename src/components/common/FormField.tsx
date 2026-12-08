import { cn } from "@/lib/utils";

export const inputClass =
  "h-10 w-full rounded-xl border border-input/90 bg-card px-3.5 text-sm text-foreground shadow-[var(--surface-shadow-sm)] transition-[border-color,box-shadow] duration-200 placeholder:text-muted-foreground/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:border-primary/40";

export const textareaClass = cn(inputClass, "h-auto min-h-[80px] py-2.5 leading-relaxed");

export function FormField({ label, htmlFor, hint, children, className }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-[12.5px] font-medium text-foreground">
        {label}
      </label>
      {children}
      {hint && <p className="text-[11px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}
