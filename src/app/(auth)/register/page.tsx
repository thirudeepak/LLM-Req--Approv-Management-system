import { redirect } from "next/navigation";
import { requireAuth } from "@/backend/middleware/auth.middleware";
import { AuthShell } from "@/frontend/features/auth/AuthShell";
import { RegisterForm } from "@/frontend/features/auth/RegisterForm";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  try {
    const user = await requireAuth();
    redirect(user.role === "REVIEWER" ? "/reviewer" : "/creator");
  } catch {
    // Not signed in; render register screen
  }

  return (
    <AuthShell>
      <RegisterForm />
    </AuthShell>
  );
}
