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
      <div className="border-b border-[#E5E5E5] pb-5">
        <Link
          href="/creator"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#737373] hover:text-[#171717]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to My Requests</span>
        </Link>
        <h1 className="mt-3 text-xl font-semibold tracking-tight text-[#171717]">
          Create Request
        </h1>
        <p className="mt-1 text-sm text-[#737373]">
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
