import React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  sortKey?: string;
  className?: string;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  onSort?: (sortKey: string) => void;
  mobileCardRender: (row: T) => React.ReactNode;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  sortBy,
  sortOrder,
  onSort,
  mobileCardRender,
}: DataTableProps<T>) {
  return (
    <>
      {/* Desktop / Tablet Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E5E5E5] bg-[#FAFAFA]">
              {columns.map((col) => {
                const isSortable = Boolean(col.sortKey && onSort);
                const isActiveSort = col.sortKey && sortBy === col.sortKey;

                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={cn(
                      "px-4 py-3 text-xs font-medium uppercase tracking-wider text-[#737373]",
                      col.className
                    )}
                  >
                    {isSortable ? (
                      <button
                        type="button"
                        onClick={() => onSort?.(col.sortKey!)}
                        className="inline-flex items-center gap-1 hover:text-[#171717]"
                      >
                        <span>{col.header}</span>
                        {isActiveSort ? (
                          sortOrder === "asc" ? (
                            <ArrowUp className="h-3.5 w-3.5 text-[#171717]" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5 text-[#171717]" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 text-[#A3A3A3]" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E5] bg-white">
            {data.map((row) => (
              <tr
                key={rowKey(row)}
                className="transition-colors hover:bg-[#F7F7F7]"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn("px-4 py-3.5 align-middle", col.className)}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Card List */}
      <div className="divide-y divide-[#E5E5E5] md:hidden">
        {data.map((row) => (
          <div key={rowKey(row)} className="bg-white p-4">
            {mobileCardRender(row)}
          </div>
        ))}
      </div>
    </>
  );
}
