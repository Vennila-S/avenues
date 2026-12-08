import ClientOutOfScopePage from "@/views/client/ClientOutOfScopePage";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Outside Client scope",
};

export default function Page() {
  return <ClientOutOfScopePage />;
}
