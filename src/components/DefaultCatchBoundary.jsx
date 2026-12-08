"use client";

import { Link } from "@/lib/router";
import { Button } from "@/components/ui/button";

export function DefaultCatchBoundary({ error }) {
  const message = error?.message || "Something went wrong";

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 py-24">
      <h1 className="font-heading text-xl font-semibold">Something went wrong</h1>
      <p className="text-sm text-muted-foreground">{message}</p>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => window.location.reload()}>
          Try again
        </Button>
        <Button asChild>
          <Link to="/">Home</Link>
        </Button>
      </div>
    </div>
  );
}
