import React from "react";
import { cn } from "@/lib/utils/cn";

export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded bg-[#EEEEEE]", className)}
      aria-hidden="true"
    />
  );
}

export function DashboardSkeleton({ cards = 5 }: { cards?: number }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: cards }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-md border border-[#E5E5E5] bg-white p-4"
          >
            <SkeletonBlock className="h-3 w-20" />
            <SkeletonBlock className="mt-3 h-7 w-12" />
          </div>
        ))}
      </div>
      <div className="rounded-md border border-[#E5E5E5] bg-white">
        <div className="border-b border-[#E5E5E5] p-4">
          <SkeletonBlock className="h-9 w-64" />
        </div>
        <div className="divide-y divide-[#E5E5E5]">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="flex items-center justify-between gap-4 p-4">
              <div className="space-y-2">
                <SkeletonBlock className="h-4 w-48" />
                <SkeletonBlock className="h-3 w-32" />
              </div>
              <SkeletonBlock className="h-6 w-20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
