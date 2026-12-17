"use client";

import React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface FilterOption<T extends string = string> {
  label: string;
  value: T;
}

interface FilterDropdownProps<T extends string> {
  label: string;
  value: T;
  options: readonly FilterOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}

export function FilterDropdown<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: FilterDropdownProps<T>) {
  return (
    <div className={cn("relative inline-flex items-center", className)}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-9 appearance-none rounded-full border border-light-outline-variant bg-light-surface-container-lowest pl-3.5 pr-9 text-xs font-semibold text-light-on-surface transition-colors hover:border-light-primary focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-light-on-surface-variant" />
    </div>
  );
}
