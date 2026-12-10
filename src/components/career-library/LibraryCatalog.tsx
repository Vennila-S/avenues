"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, Search } from "lucide-react";
import { Link } from "@/lib/router";
import { CareerFieldCard } from "./CareerFieldCard";
import { LIBRARY_FALLBACK_IMAGE, LIBRARY_HERO_IMAGES, libraryVisualFor } from "@/lib/libraryVisuals";
import { useClientPagination } from "@/hooks/useClientPagination";
import { PaginationBar } from "@/components/common/TableControls";

export type CatalogCardItem = {
  id: string;
  title: string;
  imageKey?: string;
  imageURL?: string;
  subtitle?: string;
};

export function CatalogHero({
  title,
  description,
  search,
  onSearch,
  searchPlaceholder = "Search…",
  showSearch = true,
  trailing,
  heroKey = "default",
  heroImage,
}: {
  title: string;
  description: string;
  search?: string;
  onSearch?: (value: string) => void;
  searchPlaceholder?: string;
  showSearch?: boolean;
  trailing?: ReactNode;
  /** Picks a themed hero photo (career | college | entrance | scholarship | resource). */
  heroKey?: keyof typeof LIBRARY_HERO_IMAGES | string;
  heroImage?: string;
}) {
  const bg = heroImage || LIBRARY_HERO_IMAGES[heroKey] || LIBRARY_HERO_IMAGES.default;

  return (
    <section
      className="relative overflow-hidden rounded-2xl border border-border min-h-[16rem] bg-[#1a365d] px-6 py-10 text-center sm:min-h-[18rem] sm:px-10 sm:py-14"
      style={{
        backgroundImage: `linear-gradient(90deg, rgba(26,54,93,0.88) 0%, rgba(26,54,93,0.72) 55%, rgba(26,54,93,0.55) 100%), url("${bg}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="relative z-10 mx-auto max-w-2xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl md:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-white/90 sm:text-base">{description}</p>
        {showSearch && onSearch ? (
          <div className="relative mx-auto mt-6 max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search || ""}
              onChange={(e) => onSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-12 w-full rounded-full border-2 border-white/20 bg-white pl-11 pr-4 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-[#94c45f]"
            />
          </div>
        ) : null}
        {trailing ? <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{trailing}</div> : null}
      </div>
    </section>
  );
}

export function CatalogCardGrid({
  items,
  hrefFor,
  emptyLabel = "No items found",
  pageSize = 12,
}: {
  items: CatalogCardItem[];
  hrefFor: (item: CatalogCardItem) => string;
  emptyLabel?: string;
  pageSize?: number;
}) {
  const page = useClientPagination(items, pageSize);

  if (!items.length) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
        {emptyLabel}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Showing <span className="font-semibold text-[#1a365d]">{items.length}</span> item{items.length === 1 ? "" : "s"}
      </p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-4">
        {page.pageItems.map((item, index) => {
          const image = item.imageURL || libraryVisualFor(item.imageKey || item.title, index).image;
          return (
            <CareerFieldCard
              key={item.id}
              title={item.title}
              image={image}
              to={hrefFor(item)}
              index={index}
            />
          );
        })}
      </div>
      <PaginationBar
        page={page.page}
        pageSize={page.pageSize}
        total={page.total}
        onPageChange={page.setPage}
        onPageSizeChange={page.setPageSize}
      />
    </div>
  );
}

export function CatalogDetailShell({
  backTo,
  backLabel = "Back",
  crumbs,
  title,
  image,
  eyebrow,
  subtitle,
  children,
}: {
  backTo: string;
  backLabel?: string;
  crumbs?: Array<{ label: string; to?: string }>;
  title: string;
  image: string;
  eyebrow?: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div className="avenues-cl space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm">
        <Link to={backTo} className="inline-flex items-center gap-1 font-medium text-[#1a365d] hover:underline">
          <ArrowLeft className="h-4 w-4" /> {backLabel}
        </Link>
        {(crumbs || []).map((c) => (
          <span key={c.label} className="inline-flex items-center gap-2">
            <span className="text-muted-foreground">/</span>
            {c.to ? (
              <Link to={c.to} className="text-[#1a365d] hover:underline">
                {c.label}
              </Link>
            ) : (
              <span className="font-medium text-foreground">{c.label}</span>
            )}
          </span>
        ))}
      </div>

      <section
        className="relative overflow-hidden rounded-2xl border border-border min-h-[14rem] sm:min-h-[18rem]"
        style={{
          backgroundImage: `linear-gradient(to top, rgba(26,35,58,0.92) 0%, rgba(26,35,58,0.45) 55%, rgba(26,35,58,0.2) 100%), url("${image || LIBRARY_FALLBACK_IMAGE}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="relative z-10 flex min-h-[14rem] flex-col items-center justify-end px-6 py-8 text-center sm:min-h-[18rem]">
          {eyebrow ? (
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c6e89a]">{eyebrow}</p>
          ) : null}
          <h1 className="font-heading text-3xl font-bold text-white sm:text-4xl">{title}</h1>
          {subtitle ? <p className="mt-2 max-w-2xl text-sm text-white/85">{subtitle}</p> : null}
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-4 py-2">{children}</div>
    </div>
  );
}

export function CatalogDetailCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="font-heading text-lg font-bold text-foreground">{title}</h2>
      <div className="mt-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export function CatalogMetaGrid({
  items,
}: {
  items: Array<{ label: string; value?: string | null }>;
}) {
  const visible = items.filter((i) => String(i.value || "").trim());
  if (!visible.length) {
    return <p>—</p>;
  }
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {visible.map((item) => (
        <div key={item.label} className="rounded-xl border border-border/70 bg-secondary/30 p-3">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{item.label}</dt>
          <dd className="mt-1 font-medium text-foreground">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function useCatalogSearch<T>(items: T[], query: string, getText: (item: T) => string) {
  return useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => getText(item).toLowerCase().includes(q));
  }, [items, query, getText]);
}

export function CatalogFilterChip({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        active
          ? "rounded-full bg-[#94c45f] px-3 py-1.5 text-xs font-semibold text-[#1a365d]"
          : "rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
      }
    >
      {children}
    </button>
  );
}
