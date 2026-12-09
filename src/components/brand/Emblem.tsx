import { cn } from "@/lib/utils";

/** State Emblem of India — header right; scales down on phones. */
export function Emblem({
  height = 58,
  className = undefined,
}: {
  height?: number;
  className?: string;
}) {
  const width = Math.round(height * 0.92);
  return (
    <span
      className={cn(
        "avenues-brand-emblem inline-flex shrink-0 items-center justify-center rounded-md border border-border/80 bg-card px-1 py-0.5 shadow-sm",
        className,
      )}
      style={{ height, width }}
      title="Satyameva Jayate"
    >
      <img
        src="/brand/india-emblem.png"
        alt="State Emblem of India"
        className="h-[92%] w-auto max-w-full object-contain"
        draggable={false}
      />
    </span>
  );
}
