"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckSquare,
  FilePlus2,
  LayoutDashboard,
  X,
} from "lucide-react";
import { useAuth } from "@/frontend/contexts/AuthContext";
import { cn } from "@/lib/utils/cn";

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { user } = useAuth();
  const pathname = usePathname();

  const navItems =
    user?.role === "REVIEWER"
      ? [
          {
            label: "Review Queue",
            href: "/reviewer",
            icon: CheckSquare,
            match: (path: string) => path.startsWith("/reviewer"),
          },
        ]
      : [
          {
            label: "My Requests",
            href: "/creator",
            icon: LayoutDashboard,
            match: (path: string) => path === "/creator",
          },
          {
            label: "New Request",
            href: "/requests/new",
            icon: FilePlus2,
            match: (path: string) => path === "/requests/new",
          },
        ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between border-r border-[#E5E5E5] bg-[#FAFAFA]">
      <div>
        <div className="flex h-14 items-center justify-between border-b border-[#E5E5E5] px-4">
          <Link
            href={user?.role === "REVIEWER" ? "/reviewer" : "/creator"}
            className="flex items-center gap-2.5"
            onClick={onCloseMobile}
          >
            <span className="flex h-6 w-6 items-center justify-center rounded bg-[#171717] text-[11px] font-bold tracking-tight text-white">
              RF
            </span>
            <span className="text-sm font-semibold tracking-tight text-[#171717]">
              RequestFlow
            </span>
          </Link>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded p-1 text-[#737373] hover:bg-[#EEEEEE] hover:text-[#171717] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1 p-3" aria-label="Primary Navigation">
          <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#737373]">
            Workspace
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#171717] text-white"
                    : "text-[#525252] hover:bg-[#EEEEEE] hover:text-[#171717]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {user && (
        <div className="border-t border-[#E5E5E5] p-3">
          <div className="rounded-md border border-[#E5E5E5] bg-white px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#737373]">
              Active Role
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#171717]">
              {user.role === "REVIEWER" ? "Reviewer" : "Creator"}
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw]">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
