import { redirect } from "next/navigation";
import { requireAuth } from "@/backend/middleware/auth.middleware";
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
    <main className="flex min-h-screen items-center justify-center bg-[#F7F7F7] px-4 py-12">
      <RegisterForm />
    </main>
  );
}
