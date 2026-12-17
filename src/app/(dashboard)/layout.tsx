import React from "react";
import { redirect } from "next/navigation";
import { requireAuth } from "@/backend/middleware/auth.middleware";
import { AuthProvider } from "@/frontend/contexts/AuthContext";
import { DashboardLayout } from "@/frontend/layouts/DashboardLayout";

export const dynamic = "force-dynamic";

export default async function ProtectedDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let user = null;
  try {
    user = await requireAuth();
  } catch {
    redirect("/login");
  }

  return (
    <AuthProvider initialUser={user}>
      <DashboardLayout>{children}</DashboardLayout>
    </AuthProvider>
  );
}
