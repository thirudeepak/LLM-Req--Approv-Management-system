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
    <div className="w-full max-w-sm rounded-md border border-[#E5E5E5] bg-white p-6 sm:p-7">
      <div className="mb-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded bg-[#171717] text-xs font-bold text-white">
            RF
          </span>
          <span className="text-base font-semibold tracking-tight text-[#171717]">
            RequestFlow
          </span>
        </div>
        <h1 className="mt-5 text-lg font-semibold tracking-tight text-[#171717]">
          Create your account
        </h1>
        <p className="mt-1 text-xs text-[#737373]">
          New accounts start with the Creator role. Reviewer permissions are
          managed by administrators.
        </p>
      </div>

      {!isConfigured && !error && (
        <div
          role="status"
          className="mb-4 rounded-md border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2.5 text-xs leading-relaxed text-[#525252]"
        >
          Supabase keys are not configured yet. Add{" "}
          <code className="font-mono text-[#171717]">.env.local</code> (from{" "}
          <code className="font-mono text-[#171717]">.env.example</code>) and
          restart the dev server.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-md border border-[#262626] bg-[#FAFAFA] px-3 py-2.5 text-xs leading-relaxed text-[#171717]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="reg-name"
            className="mb-1.5 block text-xs font-medium text-[#171717]"
          >
            Full Name
          </label>
          <input
            id="reg-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Morgan"
            className="h-9 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm text-[#171717] placeholder:text-[#A3A3A3] focus:border-[#171717] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="reg-email"
            className="mb-1.5 block text-xs font-medium text-[#171717]"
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
            className="h-9 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm text-[#171717] placeholder:text-[#A3A3A3] focus:border-[#171717] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="reg-password"
            className="mb-1.5 block text-xs font-medium text-[#171717]"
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
            className="h-9 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm text-[#171717] placeholder:text-[#A3A3A3] focus:border-[#171717] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex h-9 w-full items-center justify-center rounded-md bg-[#171717] px-4 text-sm font-medium text-white transition-colors hover:bg-[#262626] disabled:opacity-50"
        >
          {isLoading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-5 border-t border-[#E5E5E5] pt-4 text-center text-xs text-[#737373]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-[#171717] underline underline-offset-4 hover:text-[#525252]"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
