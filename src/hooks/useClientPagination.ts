"use client";

import { useEffect, useMemo, useState } from "react";

/** Client-side pagination for filtered library lists (CMC-style page sizes). */
export function useClientPagination<T>(items: T[], initialPageSize = 10) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const total = items.length;

  useEffect(() => {
    setPage(1);
  }, [total, pageSize]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const pageItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, safePage, pageSize]);

  return {
    page: safePage,
    pageSize,
    total,
    pageItems,
    setPage,
    setPageSize,
  };
}
