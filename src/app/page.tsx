import { redirect } from "next/navigation";
import { requireAuth } from "@/backend/middleware/auth.middleware";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let user = null;
  try {
    user = await requireAuth();
  } catch {
    redirect("/login");
  }

  if (user.role === "REVIEWER") {
    redirect("/reviewer");
  }

  redirect("/creator");
}
