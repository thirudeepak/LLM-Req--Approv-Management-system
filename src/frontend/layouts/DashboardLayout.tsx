"use client";

import React, { useState } from "react";
import { Header } from "@/frontend/layouts/Header";
import { Sidebar } from "@/frontend/layouts/Sidebar";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex flex-col lg:flex-row lg:items-stretch p-3 sm:p-4 gap-4">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex-1 min-w-0 flex flex-col gap-4 max-w-[1200px] mx-auto w-full py-1 sm:py-2 px-1 sm:px-2">
        <Header onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
