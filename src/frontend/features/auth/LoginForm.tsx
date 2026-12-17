"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, UserCheck } from "lucide-react";
import { ApiClientError } from "@/frontend/services/api-client";
import { authApi } from "@/frontend/services/request.api";
import { useToast } from "@/frontend/contexts/ToastContext";
import {
  createSupabaseBrowserClient,
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";
import type { UserRole } from "@/types";

export function LoginForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<UserRole | null>(null);
  const isConfigured = isSupabaseBrowserConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isConfigured) {
      setError(
        "Supabase environment variables are missing. Create .env.local from .env.example with your NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then restart the server."
      );
      return;
    }

    if (!email.trim() || !password) {
      setError("Email and password are required.");
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      const { data: profile } = await authApi.getMe();
      showToast({
        variant: "success",
        title: `Signed in as ${profile.fullName}`,
      });

      router.push(profile.role === "REVIEWER" ? "/reviewer" : "/creator");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Please verify your credentials."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async (role: UserRole) => {
    setError(null);
    setDemoLoadingRole(role);
    try {
      const { data: profile, message } = await authApi.loginDemo(role);
      showToast({
        variant: "success",
        title: message,
        description: `Signed in as ${profile.email}`,
      });
      router.push(profile.role === "REVIEWER" ? "/reviewer" : "/creator");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : `Unable to sign in as Demo ${role === "REVIEWER" ? "Reviewer" : "Creator"}.`
      );
    } finally {
      setDemoLoadingRole(null);
    }
  };

  const isAnyLoading = isLoading || demoLoadingRole !== null;

  return (
    <div className="w-full max-w-md">
      <div className="mb-6">
        <span className="inline-flex items-center rounded-full bg-primary-95 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-light-primary border border-primary-90">
          Workspace Access
        </span>
        <h1 className="mt-3 font-headline text-2xl font-bold tracking-tight text-light-on-surface">
          Sign in to your account
        </h1>
        <p className="mt-1 text-sm text-light-on-surface-variant">
          Enter your organization credentials or launch a demo workspace.
        </p>
      </div>

      {!isConfigured && !error && (
        <div
          role="status"
          className="mb-4 rounded-lg border border-primary-90 bg-primary-95 px-3.5 py-2.5 text-xs leading-relaxed text-light-primary"
        >
          Supabase keys are not configured yet. Add{" "}
          <code className="font-mono font-semibold">.env.local</code> (from{" "}
          <code className="font-mono font-semibold">.env.example</code>) and
          restart the dev server.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-light-primary bg-primary-95 px-3.5 py-2.5 text-xs leading-relaxed text-light-primary"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-xs font-semibold text-light-on-surface"
          >
            Work Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            className="h-10 w-full rounded-full border border-light-outline-variant bg-light-surface px-4 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-xs font-semibold text-light-on-surface"
          >
            Password
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="h-10 w-full rounded-full border border-light-outline-variant bg-light-surface px-4 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
          />
        </div>

        <button
          type="submit"
          disabled={isAnyLoading}
          className="inline-flex h-10 w-full items-center justify-center rounded-full bg-light-primary-container px-5 text-sm font-semibold text-light-on-primary-container transition-all duration-state-change hover:bg-light-primary active:scale-[0.99] disabled:opacity-50"
        >
          {isLoading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-light-outline-variant/60" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant">
          Quick Demo Access
        </span>
        <div className="h-px flex-1 bg-light-outline-variant/60" />
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => handleDemoLogin("CREATOR")}
          disabled={isAnyLoading}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-light-outline-variant bg-light-surface-container-low px-4 text-xs font-semibold text-light-on-surface transition-colors duration-state-change hover:border-light-primary hover:bg-primary-95 hover:text-light-primary disabled:opacity-50"
        >
          <UserCheck className="h-4 w-4 shrink-0 text-light-primary" />
          <span>
            {demoLoadingRole === "CREATOR" ? "Signing in..." : "Demo Creator"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleDemoLogin("REVIEWER")}
          disabled={isAnyLoading}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-light-outline-variant bg-light-surface-container-low px-4 text-xs font-semibold text-light-on-surface transition-colors duration-state-change hover:border-light-primary hover:bg-primary-95 hover:text-light-primary disabled:opacity-50"
        >
          <ShieldCheck className="h-4 w-4 shrink-0 text-light-primary" />
          <span>
            {demoLoadingRole === "REVIEWER" ? "Signing in..." : "Demo Reviewer"}
          </span>
        </button>
      </div>

      <p className="mt-6 border-t border-light-outline-variant/50 pt-4 text-center text-xs text-light-on-surface-variant">
        Need a Creator account?{" "}
        <Link
          href="/register"
          className="font-semibold text-light-primary underline underline-offset-4 hover:text-light-primary-container"
        >
          Register
        </Link>
      </p>
    </div>
  );
}
