import { redirect } from "next/navigation";
import { requireAuth } from "@/backend/middleware/auth.middleware";
import { ReviewerDashboardView } from "@/frontend/features/reviewer/ReviewerDashboardView";

export const dynamic = "force-dynamic";

export default async function ReviewerDashboardPage() {
  const user = await requireAuth();
  if (user.role !== "REVIEWER") {
    redirect("/creator");
  }

  return <ReviewerDashboardView />;
}
