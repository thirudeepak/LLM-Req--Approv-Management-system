import { redirect } from "next/navigation";
import { requireAuth } from "@/backend/middleware/auth.middleware";
import { NewRequestView } from "@/frontend/features/requests/NewRequestView";

export const dynamic = "force-dynamic";

export default async function NewRequestPage() {
  const user = await requireAuth();
  if (user.role !== "CREATOR") {
    redirect("/reviewer");
  }

  return <NewRequestView />;
}
