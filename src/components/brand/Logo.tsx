import { cn } from "@/lib/utils";

/** Cache-bust so browsers pick up the tight-cropped transparent wordmark. */
const WORDMARK_SRC = "/brand/avenues-wordmark.png?v=3";

/**
 * Official Avenues wordmark.
 * Compact uses the orange-plate JPG; `fullWidth` (sidebars) uses the transparent
 * letter-only PNG centered on the orange plate (plate size stays fixed in CSS).
 */
export function Logo({
  height = 56,
  size,
  className = undefined,
  fullWidth = false,
}: {
  height?: number;
  className?: string;
  /** Stretch to the parent width; height stays fixed. Letter-only mark on orange plate. */
  fullWidth?: boolean;
  /** Legacy — maps to height when height omitted. */
  size?: number;
  bordered?: boolean;
  wordmark?: boolean;
}) {
  const h = size ?? height;
  const w = Math.round(h * 1.55);

  if (fullWidth) {
    return (
      <span
        className={cn(
          "avenues-brand-logo avenues-brand-logo--full w-full shrink-0 overflow-hidden bg-[#E87722]",
          className,
        )}
      >
        <img
          src={WORDMARK_SRC}
          alt="Avenues"
          className="avenues-brand-logo__wordmark"
          draggable={false}
        />
      </span>
    );
  }

  return (
    <span
      className={cn("avenues-brand-logo inline-flex shrink-0 overflow-hidden rounded-none bg-[#E87722]", className)}
      style={{ height: h, width: w }}
    >
      <img
        src="/brand/avenues-logo.jpg"
        alt="Avenues"
        className="block h-full w-full max-w-none object-cover object-[center_45%] scale-[1.08]"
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
