import { cn } from "@/lib/utils";

/**
 * Official Avenues wordmark (orange plate).
 * Wider than tall so the script reads clearly; sharp corners; scales down on phones.
 * Pass `fullWidth` in sidebars so the plate spans the nav column without growing taller.
 */
export function Logo({
  height = 56,
  size,
  className = undefined,
  fullWidth = false,
}: {
  height?: number;
  className?: string;
  /** Stretch to the parent width; height stays fixed. */
  fullWidth?: boolean;
  /** Legacy — maps to height when height omitted. */
  size?: number;
  bordered?: boolean;
  wordmark?: boolean;
}) {
  const h = size ?? height;
  const w = Math.round(h * 1.55);
  return (
    <span
      className={cn(
        "avenues-brand-logo overflow-hidden rounded-none bg-[#E87722]",
        fullWidth ? "avenues-brand-logo--full flex w-full shrink-0" : "inline-flex shrink-0",
        className,
      )}
      style={fullWidth ? { height: h, width: "100%" } : { height: h, width: w }}
    >
      <img
        src="/brand/avenues-logo.jpg"
        alt="Avenues"
        className={cn(
          "block h-full w-full max-w-none object-cover",
          fullWidth ? "object-center scale-100" : "object-[center_45%] scale-[1.08]",
        )}
        draggable={false}
      />
    </span>
  );
}

/** Compact square mark for tight UI chips. */
export function LogoMark({ size = 36, className = undefined }: { size?: number; className?: string }) {
  return (
    <span
      className={cn("inline-flex shrink-0 overflow-hidden rounded-none bg-[#E87722]", className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <img
        src="/brand/avenues-logo.jpg"
        alt=""
        className="h-full w-full object-cover object-center"
        draggable={false}
      />
    </span>
  );
}
