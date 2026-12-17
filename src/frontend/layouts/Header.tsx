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
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E5E5E5] bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E5E5] text-[#171717] hover:bg-[#EEEEEE] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>
        <span className="text-xs font-medium text-[#737373]">
          {user?.role === "REVIEWER"
            ? "Approval Administration"
            : "Request Workspace"}
        </span>
      </div>

      <ProfileMenu />
    </header>
  );
}
