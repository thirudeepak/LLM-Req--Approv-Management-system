"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserCheck } from "lucide-react";
import { ApiClientError } from "@/frontend/services/api-client";
import { authApi } from "@/frontend/services/request.api";
import { useToast } from "@/frontend/contexts/ToastContext";
import {
  createSupabaseBrowserClient,
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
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

  const handleDemoCreatorLogin = async () => {
    setError(null);
    setIsDemoLoading(true);
    try {
      const { data: profile, message } = await authApi.loginDemoCreator();
      showToast({
        variant: "success",
        title: message,
        description: `Signed in as ${profile.email}`,
      });
      router.push("/creator");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Unable to sign in as Demo Creator."
      );
    } finally {
      setIsDemoLoading(false);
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
          Sign in to your account
        </h1>
        <p className="mt-1 text-xs text-[#737373]">
          Enter your organization credentials to continue.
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
            htmlFor="login-email"
            className="mb-1.5 block text-xs font-medium text-[#171717]"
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
            className="h-9 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm text-[#171717] placeholder:text-[#A3A3A3] focus:border-[#171717] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-xs font-medium text-[#171717]"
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
            className="h-9 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm text-[#171717] placeholder:text-[#A3A3A3] focus:border-[#171717] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || isDemoLoading}
          className="inline-flex h-9 w-full items-center justify-center rounded-md bg-[#171717] px-4 text-sm font-medium text-white transition-colors hover:bg-[#262626] disabled:opacity-50"
        >
          {isLoading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#E5E5E5]" />
        <span className="text-[11px] uppercase tracking-wider text-[#737373]">
          or
        </span>
        <div className="h-px flex-1 bg-[#E5E5E5]" />
      </div>

      <button
        type="button"
        onClick={handleDemoCreatorLogin}
        disabled={isLoading || isDemoLoading}
        className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-[#E5E5E5] bg-[#FAFAFA] px-4 text-xs font-medium text-[#171717] transition-colors hover:border-[#A3A3A3] hover:bg-[#EEEEEE] disabled:opacity-50"
      >
        <UserCheck className="h-3.5 w-3.5 text-[#525252]" />
        <span>
          {isDemoLoading
            ? "Signing in as Demo Creator..."
            : "Continue as Demo Creator"}
        </span>
      </button>

      <p className="mt-5 border-t border-[#E5E5E5] pt-4 text-center text-xs text-[#737373]">
        Need a Creator account?{" "}
        <Link
          href="/register"
          className="font-medium text-[#171717] underline underline-offset-4 hover:text-[#525252]"
        >
          Register
        </Link>
      </p>
    </div>
  );
}
