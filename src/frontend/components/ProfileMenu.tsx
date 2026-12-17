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
        className="flex items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1 text-left transition-colors hover:border-light-primary"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-light-primary-container text-[11px] font-bold text-white">
          {initials || <UserIcon className="h-3.5 w-3.5" />}
        </span>
        <span className="hidden min-w-0 sm:block">
          <span className="block max-w-[140px] truncate text-xs font-semibold text-light-on-surface">
            {user.fullName}
          </span>
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-light-on-surface-variant" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-xl border border-light-outline-variant bg-white shadow-md"
        >
          <div className="border-b border-light-outline-variant/60 px-4 py-3">
            <p className="truncate text-xs font-semibold text-light-on-surface">
              {user.fullName}
            </p>
            <p className="truncate text-xs text-light-on-surface-variant">
              {user.email}
            </p>
            <span className="mt-2 inline-block rounded-full bg-primary-95 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-light-primary">
              {user.role}
            </span>
          </div>
          <div className="p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                void signOut();
              }}
              className="flex w-full items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold text-light-on-surface transition-colors hover:bg-primary-95 hover:text-light-primary"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
