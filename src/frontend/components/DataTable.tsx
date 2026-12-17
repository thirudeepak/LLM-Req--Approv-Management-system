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
            <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
              {columns.map((col) => {
                const isSortable = Boolean(col.sortKey && onSort);
                const isActiveSort = col.sortKey && sortBy === col.sortKey;

                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={cn(
                      "px-4 py-3 text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant",
                      col.className
                    )}
                  >
                    {isSortable ? (
                      <button
                        type="button"
                        onClick={() => onSort?.(col.sortKey!)}
                        className="inline-flex items-center gap-1 hover:text-light-primary"
                      >
                        <span>{col.header}</span>
                        {isActiveSort ? (
                          sortOrder === "asc" ? (
                            <ArrowUp className="h-3.5 w-3.5 text-light-primary" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5 text-light-primary" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 text-light-outline" />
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
          <tbody className="divide-y divide-light-outline-variant/60 bg-light-surface-container-lowest">
            {data.map((row) => (
              <tr
                key={rowKey(row)}
                className="transition-colors hover:bg-light-surface"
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
      <div className="divide-y divide-light-outline-variant/60 md:hidden">
        {data.map((row) => (
          <div key={rowKey(row)} className="bg-light-surface-container-lowest p-4">
            {mobileCardRender(row)}
          </div>
        ))}
      </div>
    </>
  );
}
