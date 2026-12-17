"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiClientError } from "@/frontend/services/api-client";
import { authApi } from "@/frontend/services/request.api";
import { useToast } from "@/frontend/contexts/ToastContext";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";

export function RegisterForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const isConfigured = isSupabaseBrowserConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isConfigured) {
      setError(
        "Supabase environment variables are missing. Create .env.local from .env.example with your NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY, then restart the dev server."
      );
      return;
    }

    if (fullName.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    if (!email.trim()) {
      setError("Valid email address is required.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setIsLoading(true);
    try {
      const { data: profile } = await authApi.registerCreator({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });

      showToast({
        variant: "success",
        title: "Creator account created",
        description: `Welcome to RequestFlow, ${profile.fullName}.`,
      });
      router.push("/creator");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Registration failed. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="mb-6">
        <span className="inline-flex items-center rounded-full bg-primary-95 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-light-primary border border-primary-90">
          Creator Onboarding
        </span>
        <h1 className="mt-3 font-headline text-2xl font-bold tracking-tight text-light-on-surface">
          Create your account
        </h1>
        <p className="mt-1 text-sm text-light-on-surface-variant">
          New accounts start with the Creator role. Reviewer permissions are
          managed by administrators.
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
            htmlFor="reg-name"
            className="mb-1.5 block text-xs font-semibold text-light-on-surface"
          >
            Full Name
          </label>
          <input
            id="reg-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Elena Vance"
            className="h-10 w-full rounded-full border border-light-outline-variant bg-light-surface px-4 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
          />
        </div>

        <div>
          <label
            htmlFor="reg-email"
            className="mb-1.5 block text-xs font-semibold text-light-on-surface"
          >
            Work Email
          </label>
          <input
            id="reg-email"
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
            htmlFor="reg-password"
            className="mb-1.5 block text-xs font-semibold text-light-on-surface"
          >
            Password
          </label>
          <input
            id="reg-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            className="h-10 w-full rounded-full border border-light-outline-variant bg-light-surface px-4 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex h-10 w-full items-center justify-center rounded-full bg-light-primary-container px-5 text-sm font-semibold text-light-on-primary-container transition-all duration-state-change hover:bg-light-primary active:scale-[0.99] disabled:opacity-50"
        >
          {isLoading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 border-t border-light-outline-variant/50 pt-4 text-center text-xs text-light-on-surface-variant">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-light-primary underline underline-offset-4 hover:text-light-primary-container"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
