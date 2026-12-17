import { redirect } from "next/navigation";
import { requireAuth } from "@/backend/middleware/auth.middleware";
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
    <main className="flex min-h-screen items-center justify-center bg-[#F7F7F7] px-4 py-12">
      <LoginForm />
    </main>
  );
}
