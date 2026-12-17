import { redirect } from "next/navigation";
import { requireAuth } from "@/backend/middleware/auth.middleware";
import { AuthShell } from "@/frontend/features/auth/AuthShell";
import { LoginForm } from "@/frontend/features/auth/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  try {
    const user = await requireAuth();
    redirect(user.role === "REVIEWER" ? "/reviewer" : "/creator");
  } catch {
    // Not signed in; render login screen
  }

  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  );
}
