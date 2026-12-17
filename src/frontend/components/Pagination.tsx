"use client";

import React from "react";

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

  const pageNumbers: number[] = [];
  const maxVisible = 5;
  let rangeStart = Math.max(1, page - 2);
  const rangeEnd = Math.min(totalPages, rangeStart + maxVisible - 1);
  rangeStart = Math.max(1, rangeEnd - maxVisible + 1);
  for (let p = rangeStart; p <= rangeEnd; p += 1) {
    pageNumbers.push(p);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-light-on-surface-variant">
      <p className="tabular-nums">
        Showing <span className="font-semibold text-light-on-surface">{start}</span>–
        <span className="font-semibold text-light-on-surface">{end}</span> of{" "}
        <span className="font-semibold text-light-on-surface">{totalItems}</span>{" "}
        requests
      </p>

      <nav
        aria-label="Pagination"
        className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant bg-light-surface-container-lowest p-1"
      >
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="rounded-full px-3 py-1 text-xs font-semibold text-light-on-surface transition-colors hover:bg-primary-95 hover:text-light-primary disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent disabled:hover:text-light-on-surface"
        >
          Prev
        </button>

        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            aria-current={num === page ? "page" : undefined}
            className={
              num === page
                ? "flex h-7 w-7 items-center justify-center rounded-full bg-light-primary-container font-mono text-xs font-semibold text-white tabular-nums"
                : "flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs font-medium text-light-on-surface transition-colors hover:bg-primary-95 hover:text-light-primary tabular-nums"
            }
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="rounded-full px-3 py-1 text-xs font-semibold text-light-on-surface transition-colors hover:bg-primary-95 hover:text-light-primary disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent disabled:hover:text-light-on-surface"
        >
          Next
        </button>
      </nav>
    </div>
  );
}
