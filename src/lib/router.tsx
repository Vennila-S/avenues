"use client";

import NextLink, { type LinkProps as NextLinkProps } from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  forwardRef,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";

type SearchRecord = Record<string, string | number | boolean | null | undefined>;

function buildHref(to: string | undefined, search?: SearchRecord | null) {
  const path = to || "/";
  if (!search) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export type AppLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  to?: string;
  href?: string;
  search?: SearchRecord | null;
  children?: ReactNode;
  replace?: boolean;
  prefetch?: NextLinkProps["prefetch"];
};

export const Link = forwardRef<HTMLAnchorElement, AppLinkProps>(function Link(
  { to, href, search, children, replace, prefetch, ...rest },
  ref,
) {
  const resolved = buildHref(href || to || "/", search);
  return (
    <NextLink ref={ref} href={resolved} replace={replace} prefetch={prefetch} {...rest}>
      {children}
    </NextLink>
  );
});

type NavigateOptions = {
  to?: string;
  href?: string;
  search?: SearchRecord | null;
  replace?: boolean;
};

export function useNavigate() {
  const router = useRouter();
  const pathname = usePathname();

  return (opts: string | NavigateOptions = {}) => {
    if (typeof opts === "string") {
      router.push(opts);
      return;
    }
    const target = opts.to || opts.href || pathname || "/";
    const href = buildHref(target, opts.search);
    if (opts.replace) router.replace(href);
    else router.push(href);
  };
}

export function useRouterState<T = { location: { pathname: string } }>(opts?: {
  select?: (state: { location: { pathname: string } }) => T;
}): T {
  const pathname = usePathname() || "/";
  const state = { location: { pathname } };
  return (opts?.select ? opts.select(state) : state) as T;
}

export function useLocation() {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  return {
    pathname,
    href: typeof window !== "undefined" ? window.location.href : pathname,
    search: Object.fromEntries(searchParams.entries()),
    searchStr: searchParams.toString() ? `?${searchParams.toString()}` : "",
  };
}

/** TanStack-style search params as a plain object. */
export function useSearch<T extends Record<string, string | undefined> = Record<string, string | undefined>>() {
  const searchParams = useSearchParams();
  return Object.fromEntries(searchParams.entries()) as T;
}

export function redirect(opts: { to: string; search?: SearchRecord; reloadDocument?: boolean }) {
  const href = buildHref(opts.to, opts.search);
  if (typeof window !== "undefined") {
    if (opts.reloadDocument) window.location.assign(href);
    else window.location.href = href;
  }
  return href;
}
