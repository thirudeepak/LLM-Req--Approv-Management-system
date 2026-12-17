import crypto from "crypto";
import { NextRequest } from "next/server";
import {
  AppError,
  BadRequestError,
  ConflictError,
  errorResponse,
  successResponse,
} from "@/backend/errors/app-error";
import { requireAuth } from "@/backend/middleware/auth.middleware";
import {
  demoLoginSchema,
  registerCreatorSchema,
} from "@/backend/validations/auth.schema";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserProfile, UserRole } from "@/types";

function assertSupabaseConfigured(): void {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (
    !url ||
    !anonKey ||
    !serviceKey ||
    url.includes("your-project-ref") ||
    anonKey.includes("your-supabase-anon-key") ||
    serviceKey.includes("your-supabase-service-role-key")
  ) {
    throw new AppError(
      "Supabase environment variables are not configured. Create .env.local from .env.example with NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY, then restart the server.",
      503,
      "SERVICE_NOT_CONFIGURED"
    );
  }
}

const DEMO_ACCOUNTS: Record<
  UserRole,
  { email: string; fullName: string; envKey: string; salt: string }
> = {
  CREATOR: {
    email: "demo.creator@requestflow.app",
    fullName: "Demo Creator",
    envKey: "DEMO_CREATOR_PASSWORD",
    salt: "demo-creator-v1",
  },
  REVIEWER: {
    email: "demo.reviewer@requestflow.app",
    fullName: "Demo Reviewer",
    envKey: "DEMO_REVIEWER_PASSWORD",
    salt: "demo-reviewer-v1",
  },
};

function getDemoPassword(role: UserRole): string {
  const cfg = DEMO_ACCOUNTS[role];
  const configured = process.env[cfg.envKey]?.trim();
  if (configured && configured.length >= 12) {
    return configured;
  }
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || "requestflow-demo";
  return crypto
    .createHmac("sha256", secret)
    .update(cfg.salt)
    .digest("hex")
    .slice(0, 24);
}

export async function handleGetMe() {
  try {
    const user = await requireAuth();
    return successResponse(user, "Authenticated user retrieved");
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleRegisterCreator(req: NextRequest) {
  try {
    assertSupabaseConfigured();

    const raw = await req.text();
    if (!raw.trim()) {
      throw new BadRequestError("Registration payload is required", "EMPTY_BODY");
    }

    const parsedBody = JSON.parse(raw) as unknown;
    const { fullName, email, password } = registerCreatorSchema.parse(parsedBody);

    const admin = getSupabaseAdminClient();
    const { data: createdUser, error: createError } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
        },
      });

    if (createError) {
      const msg = createError.message.toLowerCase();
      if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
        throw new ConflictError(
          "An account with this email already exists. Please sign in instead.",
          "EMAIL_ALREADY_EXISTS"
        );
      }
      throw new BadRequestError(createError.message, "REGISTRATION_FAILED");
    }

    if (!createdUser.user) {
      throw new AppError("Unable to create user account.", 500, "REGISTRATION_FAILED");
    }

    // Always force role = 'CREATOR' server-side
    const { data: profileRow, error: profileError } = await admin
      .from("profiles")
      .upsert(
        {
          id: createdUser.user.id,
          full_name: fullName,
          email,
          role: "CREATOR",
        },
        { onConflict: "id" }
      )
      .select("id, full_name, email, role, created_at, updated_at")
      .single<{
        id: string;
        full_name: string;
        email: string;
        role: "CREATOR" | "REVIEWER";
        created_at: string;
        updated_at: string;
      }>();

    if (profileError || !profileRow) {
      console.error("[REGISTER_PROFILE_ERROR]", profileError);
      if (
        profileError?.code === "PGRST205" ||
        profileError?.message.includes("does not exist") ||
        profileError?.message.includes("schema cache")
      ) {
        throw new AppError(
          "Database schema is not initialized. Run supabase/migrations/001_initial_schema.sql in your Supabase SQL Editor.",
          503,
          "DB_NOT_INITIALIZED"
        );
      }
      if (profileError?.code === "42501") {
        throw new AppError(
          "Database table permissions are missing for service_role. Run supabase/migrations/002_grant_table_privileges.sql in your Supabase SQL Editor.",
          503,
          "DB_PERMISSIONS_MISSING"
        );
      }
      throw new AppError(
        "Account created in Auth, but failed to initialize Creator profile.",
        500,
        "PROFILE_INIT_FAILED"
      );
    }

    const supabase = await createSupabaseServerClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      throw new AppError(
        "Account created, but automatic sign-in failed. Please sign in from /login.",
        500,
        "SIGNIN_AFTER_REGISTER_FAILED"
      );
    }

    const profile: UserProfile = {
      id: profileRow.id,
      fullName: profileRow.full_name,
      email: profileRow.email,
      role: profileRow.role,
      createdAt: profileRow.created_at,
      updatedAt: profileRow.updated_at,
    };

    return successResponse(profile, "Creator account registered successfully", 201);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleDemoLogin(req?: NextRequest) {
  try {
    assertSupabaseConfigured();

    let requestedRole: UserRole = "CREATOR";
    if (req) {
      const raw = await req.text();
      if (raw.trim()) {
        const parsed = demoLoginSchema.parse(JSON.parse(raw) as unknown);
        requestedRole = parsed.role;
      }
    }

    const demoConfig = DEMO_ACCOUNTS[requestedRole];
    const admin = getSupabaseAdminClient();
    const password = getDemoPassword(requestedRole);

    // Check if the demo profile/user already exists
    const { data: existingProfile, error: lookupError } = await admin
      .from("profiles")
      .select("id, full_name, email, role, created_at, updated_at")
      .eq("email", demoConfig.email)
      .maybeSingle<{
        id: string;
        full_name: string;
        email: string;
        role: UserRole;
        created_at: string;
        updated_at: string;
      }>();

    if (
      lookupError &&
      (lookupError.code === "PGRST205" ||
        lookupError.message.includes("does not exist") ||
        lookupError.message.includes("schema cache"))
    ) {
      throw new AppError(
        "Database schema is not initialized. Run supabase/migrations/001_initial_schema.sql in your Supabase SQL Editor.",
        503,
        "DB_NOT_INITIALIZED"
      );
    }
    if (lookupError?.code === "42501") {
      throw new AppError(
        "Database table permissions are missing for service_role. Run supabase/migrations/002_grant_table_privileges.sql in your Supabase SQL Editor.",
        503,
        "DB_PERMISSIONS_MISSING"
      );
    }

    let demoUserId = existingProfile?.id;

    if (!demoUserId) {
      const { data: created, error: createError } =
        await admin.auth.admin.createUser({
          email: demoConfig.email,
          password,
          email_confirm: true,
          user_metadata: {
            full_name: demoConfig.fullName,
          },
        });

      if (createError) {
        const { data: listData } = await admin.auth.admin.listUsers({
          page: 1,
          perPage: 100,
        });
        const matched = listData?.users?.find(
          (u) => u.email?.toLowerCase() === demoConfig.email
        );
        if (!matched) {
          throw new AppError(
            `Unable to provision demo account: ${createError.message}`,
            500,
            "DEMO_PROVISION_FAILED"
          );
        }
        demoUserId = matched.id;
        await admin.auth.admin.updateUserById(demoUserId, {
          password,
          email_confirm: true,
          user_metadata: { full_name: demoConfig.fullName },
        });
      } else {
        demoUserId = created.user.id;
      }
    } else {
      await admin.auth.admin.updateUserById(demoUserId, {
        password,
        email_confirm: true,
      });
    }

    // Ensure profile row exists with the requested demo role
    const { data: profileRow, error: upsertError } = await admin
      .from("profiles")
      .upsert(
        {
          id: demoUserId,
          full_name: demoConfig.fullName,
          email: demoConfig.email,
          role: requestedRole,
        },
        { onConflict: "id" }
      )
      .select("id, full_name, email, role, created_at, updated_at")
      .single<{
        id: string;
        full_name: string;
        email: string;
        role: UserRole;
        created_at: string;
        updated_at: string;
      }>();

    if (upsertError || !profileRow) {
      if (upsertError?.code === "42501") {
        throw new AppError(
          "Database table permissions are missing for service_role. Run supabase/migrations/002_grant_table_privileges.sql in your Supabase SQL Editor.",
          503,
          "DB_PERMISSIONS_MISSING"
        );
      }
      throw new AppError(
        `Failed to initialize ${demoConfig.fullName} profile.`,
        500,
        "DEMO_PROFILE_FAILED"
      );
    }

    const supabase = await createSupabaseServerClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: demoConfig.email,
      password,
    });

    if (signInError) {
      throw new AppError(
        `Demo sign-in failed: ${signInError.message}`,
        500,
        "DEMO_SIGNIN_FAILED"
      );
    }

    const profile: UserProfile = {
      id: profileRow.id,
      fullName: profileRow.full_name,
      email: profileRow.email,
      role: profileRow.role,
      createdAt: profileRow.created_at,
      updatedAt: profileRow.updated_at,
    };

    return successResponse(profile, `Signed in as ${demoConfig.fullName}`);
  } catch (error) {
    return errorResponse(error);
  }
}
