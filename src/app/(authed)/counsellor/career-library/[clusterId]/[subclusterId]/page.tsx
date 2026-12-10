import { CareerSubclusterPage } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "Career Path · Counsellor · Avenues" };

export default async function Page({
  params,
}: {
  params: Promise<{ clusterId: string; subclusterId: string }>;
}) {
  const { clusterId, subclusterId } = await params;
  return (
    <CareerSubclusterPage
      basePath="/counsellor/career-library"
      clusterId={clusterId}
      subclusterId={subclusterId}
    />
  );
}
