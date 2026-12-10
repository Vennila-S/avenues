import { CareerRolePage } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "Role Definition · Counsellor · Avenues" };

export default async function Page({ params }: { params: Promise<{ roleId: string }> }) {
  const { roleId } = await params;
  return <CareerRolePage basePath="/counsellor/career-library" roleId={roleId} />;
}
