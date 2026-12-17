import React from "react";
import { cn } from "@/lib/utils/cn";

export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-lg bg-light-surface-container", className)}
      aria-hidden="true"
    />
  );
}

export function DashboardSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-light-outline-variant bg-white p-6">
          <SkeletonBlock className="h-5 w-44" />
          <SkeletonBlock className="mt-3 h-10 w-full rounded-full" />
        </div>
        <div className="rounded-xl bg-light-surface-container p-6">
          <SkeletonBlock className="h-4 w-28" />
          <SkeletonBlock className="mt-4 h-9 w-20" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: cards }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-light-outline-variant bg-white p-4"
          >
            <SkeletonBlock className="h-3 w-20" />
            <SkeletonBlock className="mt-3 h-7 w-12" />
          </div>
        ))}
      </div>

      <div className="space-y-2.5">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between gap-4 rounded-xl border border-light-outline-variant bg-white p-4"
          >
            <div className="space-y-2">
              <SkeletonBlock className="h-4 w-56" />
              <SkeletonBlock className="h-3 w-36" />
            </div>
            <SkeletonBlock className="h-7 w-24 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
