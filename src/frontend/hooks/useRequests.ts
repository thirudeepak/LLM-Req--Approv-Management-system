"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiClientError } from "@/frontend/services/api-client";
import {
  type ListRequestsParams,
  requestsApi,
} from "@/frontend/services/request.api";
import type { PaginatedResult, RequestItem, RequestStatus } from "@/types";

const EMPTY_RESULT: PaginatedResult<RequestItem> = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 1,
  summary: {
    total: 0,
    draft: 0,
    submitted: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
  },
};

export function useRequests(initialParams: ListRequestsParams = {}) {
  const [search, setSearch] = useState(initialParams.search ?? "");
  const [status, setStatus] = useState<RequestStatus | "ALL">(
    initialParams.status ?? "ALL"
  );
  const [sortBy, setSortBy] = useState<
    "created_at" | "updated_at" | "submitted_at" | "title" | "status"
  >(initialParams.sortBy ?? "updated_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
    initialParams.sortOrder ?? "desc"
  );
  const [page, setPage] = useState(initialParams.page ?? 1);
  const pageSize = initialParams.pageSize ?? 10;

  const [data, setData] = useState<PaginatedResult<RequestItem>>(EMPTY_RESULT);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await requestsApi.list({
        search: search.trim() || undefined,
        status,
        sortBy,
        sortOrder,
        page,
        pageSize,
      });
      setData(result.data);
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Unable to load requests.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [search, status, sortBy, sortOrder, page, pageSize]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchRequests();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchRequests]);

  const handleSort = useCallback(
    (columnKey: string) => {
      const validKey = columnKey as
        | "created_at"
        | "updated_at"
        | "submitted_at"
        | "title"
        | "status";
      if (sortBy === validKey) {
        setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
      } else {
        setSortBy(validKey);
        setSortOrder("desc");
      }
      setPage(1);
    },
    [sortBy]
  );

  const updateSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const updateStatus = useCallback((value: RequestStatus | "ALL") => {
    setStatus(value);
    setPage(1);
  }, []);

  return {
    data,
    isLoading,
    error,
    search,
    setSearch: updateSearch,
    status,
    setStatus: updateStatus,
    sortBy,
    sortOrder,
    handleSort,
    page,
    setPage,
    refresh: fetchRequests,
  };
}
