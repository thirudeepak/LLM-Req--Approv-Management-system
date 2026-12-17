import { redirect } from "next/navigation";
import { requireAuth } from "@/backend/middleware/auth.middleware";
import { CreatorDashboardView } from "@/frontend/features/creator/CreatorDashboardView";

export const dynamic = "force-dynamic";

export default async function CreatorDashboardPage() {
  const user = await requireAuth();
  if (user.role !== "CREATOR") {
    redirect("/reviewer");
  }

  return <CreatorDashboardView />;
}
