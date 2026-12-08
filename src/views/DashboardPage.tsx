"use client";

import { useEffect } from "react";
import { useNavigate } from "@/lib/router";
import { useAuth } from "@/lib/AuthContext";
import { homePathFor } from "@/lib/workspaces";
import { Loading } from "@/components/common/Loading";

function DashboardPage() {
  const { user, isLoadingAuth } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoadingAuth && user) navigate({ to: homePathFor(user), replace: true });
  }, [isLoadingAuth, user, navigate]);

  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Loading label="Opening your workspace…" />
    </div>
  );
}

export default DashboardPage;
