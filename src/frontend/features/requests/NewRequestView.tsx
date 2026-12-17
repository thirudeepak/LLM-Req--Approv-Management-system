"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { RequestForm } from "@/frontend/components/RequestForm";

export function NewRequestView() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/creator"
          className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-white px-3.5 py-1 text-xs font-semibold text-light-on-surface-variant transition-colors hover:border-light-primary hover:text-light-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Creator Hub</span>
        </Link>
        <h1 className="font-headline text-3xl font-bold tracking-tight text-light-on-surface">
          AI Draft Studio
        </h1>
        <p className="text-sm text-light-on-surface-variant">
          Enter details manually or use AI extraction to convert a plain-text
          description into a structured Draft.
        </p>
      </div>

      <RequestForm
        mode="create"
        onCancel={() => router.push("/creator")}
        onSuccess={(created) => {
          router.push(`/requests/${created.id}`);
        }}
      />
    </div>
  );
}
