import { CareerClusterPage } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "Career Field · Student · Avenues" };

export default async function Page({ params }: { params: Promise<{ clusterId: string }> }) {
  const { clusterId } = await params;
  return <CareerClusterPage basePath="/student/careers" clusterId={clusterId} />;
}
