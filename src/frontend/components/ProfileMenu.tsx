"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, User as UserIcon } from "lucide-react";
import { useAuth } from "@/frontend/contexts/AuthContext";

export function ProfileMenu() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  if (!user) return null;

  const initials = user.fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2.5 rounded-md border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-left transition-colors hover:bg-[#F7F7F7]"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded bg-[#171717] text-[11px] font-semibold text-white">
          {initials || <UserIcon className="h-3.5 w-3.5" />}
        </span>
        <span className="hidden min-w-0 sm:block">
          <span className="block max-w-[140px] truncate text-xs font-medium text-[#171717]">
            {user.fullName}
          </span>
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-[#737373]" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-1.5 w-60 rounded-md border border-[#E5E5E5] bg-white shadow-sm"
        >
          <div className="border-b border-[#E5E5E5] px-3.5 py-2.5">
            <p className="truncate text-xs font-semibold text-[#171717]">
              {user.fullName}
            </p>
            <p className="truncate text-xs text-[#737373]">{user.email}</p>
            <span className="mt-1.5 inline-block rounded border border-[#E5E5E5] bg-[#F7F7F7] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#525252]">
              {user.role}
            </span>
          </div>
          <div className="p-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                void signOut();
              }}
              className="flex w-full items-center gap-2 rounded px-2.5 py-2 text-xs font-medium text-[#171717] transition-colors hover:bg-[#EEEEEE]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#737373]" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
