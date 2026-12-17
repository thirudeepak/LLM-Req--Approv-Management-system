"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckCircle2,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { SnowParticles } from "@/frontend/components/SnowParticles";
import { useAuth } from "@/frontend/contexts/AuthContext";
import { cn } from "@/lib/utils/cn";

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { user, signOut } = useAuth();
  const pathname = usePathname();

  const navItems =
    user?.role === "REVIEWER"
      ? [
          {
            label: "Approval Queue",
            href: "/reviewer",
            icon: ShieldCheck,
            match: (path: string) => path.startsWith("/reviewer"),
          },
        ]
      : [
          {
            label: "Creator Hub",
            href: "/creator",
            icon: LayoutDashboard,
            match: (path: string) => path === "/creator",
          },
          {
            label: "AI Draft Studio",
            href: "/requests/new",
            icon: Sparkles,
            match: (path: string) => path === "/requests/new",
          },
        ];

  const initials =
    user?.fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "RF";

  const sidebarContent = (
    <div className="relative flex h-full flex-col overflow-hidden rounded-xl bg-light-primary-container text-light-on-primary-container">
      <SnowParticles />

      <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-between gap-6 overflow-y-auto p-4">
        <div className="flex flex-col gap-6">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-2 px-1 pt-1">
            <Link
              href={user?.role === "REVIEWER" ? "/reviewer" : "/creator"}
              className="flex items-center gap-2.5"
              onClick={onCloseMobile}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-light-primary shadow-sm">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-headline text-base font-bold leading-none text-white">
                  RequestFlow
                </span>
                <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-white/80">
                  2026 Fluid OS
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rounded-full p-1.5 text-white/80 hover:bg-light-primary hover:text-white lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Tactile Pill Navigation */}
          <nav className="flex flex-col gap-1.5" aria-label="Main navigation">
            <span className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/75">
              Workspace
            </span>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onCloseMobile}
                  className={cn(
                    "flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-surface-enter",
                    active
                      ? "bg-white text-light-primary shadow-sm hover:translate-x-0.5"
                      : "text-white/95 hover:bg-light-primary hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Capsule */}
        {user && (
          <div className="flex shrink-0 items-center justify-between gap-2 rounded-xl bg-light-primary p-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-light-primary">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">
                  {user.fullName}
                </p>
                <p className="font-mono text-[11px] uppercase tracking-wide text-white/80">
                  {user.role}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void signOut()}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/90 transition-colors duration-state-change hover:bg-white hover:text-light-primary"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Floating Capsule Rail */}
      <aside className="hidden w-64 shrink-0 rounded-xl bg-light-primary-container text-light-on-primary-container lg:block lg:min-h-[calc(100vh-2rem)]">
        <div className="lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)]">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex p-3 lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 h-full w-72 max-w-[85vw]">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
