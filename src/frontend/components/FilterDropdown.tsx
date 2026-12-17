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
        className="h-9 appearance-none rounded-md border border-[#E5E5E5] bg-white pl-3 pr-8 text-sm text-[#171717] transition-colors hover:border-[#A3A3A3] focus:border-[#171717] focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#737373]" />
    </div>
  );
}
