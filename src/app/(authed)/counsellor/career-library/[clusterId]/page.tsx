import { CareerClusterPage } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "Career Field · Counsellor · Avenues" };

export default async function Page({ params }: { params: Promise<{ clusterId: string }> }) {
  const { clusterId } = await params;
  return <CareerClusterPage basePath="/counsellor/career-library" clusterId={clusterId} />;
}
