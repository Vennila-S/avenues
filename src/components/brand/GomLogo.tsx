import { cn } from "@/lib/utils";

/**
 * East Khasi Hills · Office of the Deputy Commissioner mark (GOM letterhead).
 * Tall collaborator mark — sized to sit beside the Avenues plate.
 */
export function GomLogo({
  height = 72,
  className = undefined,
  light = false,
}: {
  height?: number;
  className?: string;
  /** Soft white plate for dark brand panels */
  light?: boolean;
}) {
  const width = Math.round(height * 0.83);
  return (
    <span
      className={cn(
        "avenues-gom-logo inline-flex shrink-0 items-center justify-center overflow-hidden",
        light
          ? "rounded-lg bg-white px-2.5 py-2 shadow-sm"
          : "rounded-lg border border-border/80 bg-card px-2.5 py-2 shadow-sm",
        className,
      )}
      style={{ height, width }}
      title="Office of the Deputy Commissioner · East Khasi Hills District"
    >
      <img
        src="/brand/ekh-gom-logo.png"
        alt="Office of the Deputy Commissioner, East Khasi Hills District"
        className="h-full w-full object-contain"
        draggable={false}
      />
    </span>
  );
}
