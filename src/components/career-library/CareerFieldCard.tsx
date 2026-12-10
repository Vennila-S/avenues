"use client";

import { Link } from "@/lib/router";
import { cn } from "@/lib/utils";
import { LIBRARY_FALLBACK_IMAGE } from "@/lib/libraryVisuals";

/** CMC-style image card: photo + navy footer that flips accent on hover. */
export function CareerFieldCard({
  title,
  image,
  to,
  index = 0,
  className,
}: {
  title: string;
  image: string;
  to: string;
  index?: number;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={cn("avenues-cl-card group flex h-full flex-col overflow-hidden rounded-xl border-2 border-[#1a365d]/20 bg-card", className)}
      style={{ animationDelay: `${index * 0.04}s` }}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#dbe4f0]">
        <img
          src={image || LIBRARY_FALLBACK_IMAGE}
          alt={title}
          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-110 group-hover:brightness-110"
          loading="lazy"
          draggable={false}
          onError={(e) => {
            if (e.currentTarget.src !== LIBRARY_FALLBACK_IMAGE) {
              e.currentTarget.src = LIBRARY_FALLBACK_IMAGE;
            }
          }}
        />
      </div>
      <div className="flex h-11 items-center justify-center bg-[#1a365d] px-3 text-center transition-colors duration-300 group-hover:bg-[#94c45f] sm:h-12">
        <span className="line-clamp-2 text-xs font-bold leading-tight text-white group-hover:text-[#1a365d] sm:text-sm">
          {title}
        </span>
      </div>
    </Link>
  );
}
