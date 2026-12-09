import { cn } from "@/lib/utils";

/**
 * Official Avenues wordmark (orange plate).
 * Wider than tall so the script reads clearly; sharp corners; scales down on phones.
 */
export function Logo({
  height = 56,
  size,
  className = undefined,
}: {
  height?: number;
  className?: string;
  /** Legacy — maps to height when height omitted. */
  size?: number;
  bordered?: boolean;
  wordmark?: boolean;
}) {
  const h = size ?? height;
  const w = Math.round(h * 1.55);
  return (
    <span
      className={cn("avenues-brand-logo inline-flex shrink-0 overflow-hidden rounded-none bg-[#E87722]", className)}
      style={{ height: h, width: w }}
    >
      <img
        src="/brand/avenues-logo.jpg"
        alt="Avenues"
        className="h-full w-full object-cover object-[center_45%] scale-[1.08]"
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
