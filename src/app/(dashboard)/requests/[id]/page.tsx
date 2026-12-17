import { RequestDetailsView } from "@/frontend/features/requests/RequestDetailsView";

export const dynamic = "force-dynamic";

export default async function RequestDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RequestDetailsView requestId={id} />;
}
