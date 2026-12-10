"use client";

import { ArrowLeft } from "lucide-react";
import { Link } from "@/lib/router";
import { getCareerSubcluster, listCareerClusters } from "@/lib/careerLibraryHierarchy";
import { CareerFieldCard } from "./CareerFieldCard";
import { CareerSidebar } from "./CareerSidebar";

export function CareerSubclusterPage({
  basePath,
  clusterId,
  subclusterId,
}: {
  basePath: string;
  clusterId: string;
  subclusterId: string;
}) {
  const found = getCareerSubcluster(clusterId, subclusterId);
  const clusters = listCareerClusters();

  if (!found) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
        <p className="font-heading text-lg font-semibold">Career path not found</p>
        <Link to={basePath} className="mt-3 inline-flex text-sm font-medium text-primary hover:underline">
          Back to Career Library
        </Link>
      </div>
    );
  }

  const { cluster, subcluster } = found;

  return (
    <div className="avenues-cl space-y-5">
      <Link
        to={`${basePath}/${cluster.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1a365d] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to {cluster.clusterName}
      </Link>

      <section
        className="relative overflow-hidden rounded-2xl border border-border min-h-[12rem] sm:min-h-[14rem]"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(26,54,93,0.92) 0%, rgba(26,54,93,0.7) 55%, rgba(26,54,93,0.4) 100%), url("${subcluster.subClusterImageURL}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="relative z-10 flex min-h-[12rem] flex-col justify-end p-6 sm:min-h-[14rem] sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#94c45f]">{cluster.clusterName}</p>
          <h1 className="mt-1 font-heading text-2xl font-bold text-white sm:text-3xl">{subcluster.subClusterName}</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/85">{subcluster.description}</p>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
        <CareerSidebar clusters={clusters} activeId={cluster.id} basePath={basePath} />
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Showing <span className="font-semibold text-[#1a365d]">{subcluster.roles.length}</span> career roles in{" "}
            {subcluster.subClusterName}
          </p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4 md:gap-4">
            {subcluster.roles.map((role, index) => (
              <CareerFieldCard
                key={role.id}
                title={role.roleName}
                image={role.roleImageURL}
                to={`${basePath}/roles/${role.id}`}
                index={index}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
