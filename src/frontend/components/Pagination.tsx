"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E5E5E5] px-4 py-3 text-xs text-[#737373] sm:flex-row">
      <p className="tabular-nums">
        Showing <span className="font-medium text-[#171717]">{start}</span>–
        <span className="font-medium text-[#171717]">{end}</span> of{" "}
        <span className="font-medium text-[#171717]">{totalItems}</span> requests
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E5E5] bg-white px-2.5 text-xs font-medium text-[#171717] transition-colors hover:bg-[#EEEEEE] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Previous</span>
        </button>
        <span className="px-2 text-xs font-medium text-[#171717] tabular-nums">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E5E5] bg-white px-2.5 text-xs font-medium text-[#171717] transition-colors hover:bg-[#EEEEEE] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
