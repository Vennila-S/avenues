"use client";

import { ArrowLeft } from "lucide-react";
import { Link } from "@/lib/router";
import { getCareerCluster, listCareerClusters } from "@/lib/careerLibraryHierarchy";
import { CareerFieldCard } from "./CareerFieldCard";
import { CareerSidebar } from "./CareerSidebar";

export function CareerClusterPage({
  basePath,
  clusterId,
}: {
  basePath: string;
  clusterId: string;
}) {
  const cluster = getCareerCluster(clusterId);
  const clusters = listCareerClusters();

  if (!cluster) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
        <p className="font-heading text-lg font-semibold">Cluster not found</p>
        <Link to={basePath} className="mt-3 inline-flex text-sm font-medium text-primary hover:underline">
          Back to Career Library
        </Link>
      </div>
    );
  }

  return (
    <div className="avenues-cl space-y-5">
      <Link to={basePath} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1a365d] hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Career Library
      </Link>

      <section
        className="relative overflow-hidden rounded-2xl border border-border min-h-[12rem] sm:min-h-[14rem]"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(26,54,93,0.92) 0%, rgba(26,54,93,0.7) 55%, rgba(26,54,93,0.4) 100%), url("${cluster.clusterImageURL}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="relative z-10 flex min-h-[12rem] flex-col justify-end p-6 sm:min-h-[14rem] sm:p-8">
          <h1 className="font-heading text-2xl font-bold text-white sm:text-3xl">{cluster.clusterName}</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/85">{cluster.description}</p>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
        <CareerSidebar clusters={clusters} activeId={cluster.id} basePath={basePath} />
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Showing <span className="font-semibold text-[#1a365d]">{cluster.subclusters.length}</span> career paths
          </p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 md:gap-4">
            {cluster.subclusters.map((sub, index) => (
              <CareerFieldCard
                key={sub.id}
                title={sub.subClusterName}
                image={sub.subClusterImageURL}
                to={`${basePath}/${cluster.id}/${sub.id}`}
                index={index}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
