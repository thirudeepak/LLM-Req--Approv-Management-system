import {
  AppError,
  ForbiddenError,
  UnauthorizedError,
} from "@/backend/errors/app-error";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserProfile, UserRole } from "@/types";

interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Verifies the active Supabase Auth session from cookies and retrieves
 * the trusted user profile & role from PostgreSQL.
 * Never trusts role claims sent by the client.
 */
export async function requireAuth(): Promise<UserProfile> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    throw new AppError(
      "Supabase environment variables are not configured on the server.",
      503,
      "SERVICE_NOT_CONFIGURED"
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new UnauthorizedError("Authentication required");
  }

  const admin = getSupabaseAdminClient();
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id, full_name, email, role, created_at, updated_at")
    .eq("id", user.id)
    .maybeSingle<ProfileRow>();

  if (profileError) {
    if (
      profileError.code === "PGRST205" ||
      profileError.message.includes("does not exist") ||
      profileError.message.includes("schema cache")
    ) {
      throw new AppError(
        "Database schema is not initialized. Apply supabase/migrations/001_initial_schema.sql in Supabase.",
        503,
        "DB_NOT_INITIALIZED"
      );
    }
    if (profileError.code === "42501") {
      throw new AppError(
        "Database table permissions are missing for service_role. Apply supabase/migrations/002_grant_table_privileges.sql in Supabase.",
        503,
        "DB_PERMISSIONS_MISSING"
      );
    }
    throw new Error(`Failed to fetch user profile: ${profileError.message}`);
  }

  if (!profile) {
    // Fallback auto-provisioning strictly as CREATOR if auth.users trigger did not run yet
    const rawName =
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name.trim()
        : "";
    const fallbackName =
      rawName.length >= 2
        ? rawName.slice(0, 120)
        : (user.email?.split("@")[0] ?? "Creator").slice(0, 120);

    const { data: provisioned, error: insertError } = await admin
      .from("profiles")
      .upsert(
        {
          id: user.id,
          full_name: fallbackName.length >= 2 ? fallbackName : "Creator",
          email: user.email ?? "",
          role: "CREATOR",
        },
        { onConflict: "id" }
      )
      .select("id, full_name, email, role, created_at, updated_at")
      .single<ProfileRow>();

    if (insertError || !provisioned) {
      throw new UnauthorizedError(
        "User profile is not provisioned",
        "PROFILE_NOT_FOUND"
      );
    }

    return mapProfileRow(provisioned);
  }

  return mapProfileRow(profile);
}

export function requireRole(user: UserProfile, allowedRoles: readonly UserRole[]): void {
  if (!allowedRoles.includes(user.role)) {
    throw new ForbiddenError(
      `Access denied for role ${user.role}. Required: ${allowedRoles.join(" or ")}`
    );
  }
}
