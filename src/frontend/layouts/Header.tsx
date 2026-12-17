"use client";

import React from "react";
import { Menu } from "lucide-react";
import { ProfileMenu } from "@/frontend/components/ProfileMenu";
import { useAuth } from "@/frontend/contexts/AuthContext";

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const { user } = useAuth();

  return (
    <header className="flex items-center justify-between gap-3 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest px-4 py-2.5 lg:hidden">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary hover:text-light-primary"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-light-primary-container text-[11px] font-bold text-white">
            RF
          </span>
          <span className="font-headline text-sm font-bold text-light-on-surface">
            {user?.role === "REVIEWER" ? "Approval Queue" : "Creator Hub"}
          </span>
        </div>
      </div>

      <ProfileMenu />
    </header>
  );
}
