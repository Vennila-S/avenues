import { cn } from "@/lib/utils";

// The Avenues mark: an ember disc carrying a geometric "A".
function Mark({ size }) {
  return (
    <span
      className="inline-flex shrink-0 overflow-hidden rounded-[10px] shadow-sm ring-2 ring-white/50"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-full w-full">
        <defs>
          <linearGradient id="avenues-mark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F5A64B" />
            <stop offset="100%" stopColor="#D9660F" />
          </linearGradient>
        </defs>
        <rect width="24" height="24" rx="7" fill="url(#avenues-mark)" />
        <path
          d="M7.6 17.6 12 6.9l4.4 10.7M9.9 13.6h4.2"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function Logo({ size = 34, bordered = false, wordmark = true, className = undefined }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5",
        bordered && "rounded-xl border border-white/15 px-2.5 py-1.5",
        className,
      )}
    >
      <Mark size={size} />
      {wordmark && (
        <span className="font-heading text-[12px] font-medium uppercase tracking-[0.22em]">
          Avenues
        </span>
      )}
    </div>
  );
}