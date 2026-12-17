import React from "react";
import { CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { SnowParticles } from "@/frontend/components/SnowParticles";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-light-surface p-4 sm:p-6 flex items-center justify-center">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Crimson Brand Capsule */}
        <section className="relative overflow-hidden lg:col-span-5 rounded-xl bg-light-primary-container text-light-on-primary-container p-7 sm:p-8 flex flex-col justify-between gap-8">
          <SnowParticles />

          <div className="relative z-10 space-y-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-light-primary font-headline text-sm font-bold shadow-sm">
                RF
              </div>
              <div>
                <p className="font-headline text-lg font-bold leading-none text-white">
                  RequestFlow
                </p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-white/80">
                  2026 Fluid OS
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-white">
                Structured approvals at enterprise speed.
              </h2>
              <p className="text-sm leading-relaxed text-white/85">
                Draft requests in plain language with AI extraction, route
                through strict role-enforced review, and audit every status
                transition.
              </p>
            </div>
          </div>

          <div className="relative z-10 space-y-3">
            <div className="flex items-center gap-3 rounded-lg bg-light-primary/80 px-3.5 py-2.5">
              <Sparkles className="h-4 w-4 shrink-0 text-primary-90" />
              <span className="text-xs font-medium text-white">
                AI-powered Draft extraction with Zod validation
              </span>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-light-primary/80 px-3.5 py-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-primary-90" />
              <span className="text-xs font-medium text-white">
                PostgreSQL RLS &amp; atomic workflow transitions
              </span>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-light-primary/80 px-3.5 py-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary-90" />
              <span className="text-xs font-medium text-white">
                Instant Demo Creator &amp; Reviewer workspaces
              </span>
            </div>
          </div>
        </section>

        {/* Right Form Card */}
        <section className="lg:col-span-7 flex items-center justify-center rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 sm:p-10">
          {children}
        </section>
      </div>
    </main>
  );
}
