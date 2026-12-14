import { useState, useEffect, useCallback } from "react";
import type { PaginatedResponse, ListParams } from "@property-pm-harness/shared";

export function useApi<T>(
  fetcher: (params?: ListParams) => Promise<PaginatedResponse<T>>,
  initialParams?: ListParams
) {
  const [data, setData] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(initialParams?.page || 1);
  const [pageSize, setPageSize] = useState(initialParams?.page_size || 20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useState<ListParams>(initialParams || {});

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher({ ...params, page, page_size: pageSize });
      setData(result.data);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch data");
    } finally {
      setLoading(false);
    }
  }, [fetcher, params, page, pageSize]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const refetch = useCallback(() => {
    fetchData();
  }, [fetchData]);

  const goToPage = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const changePageSize = useCallback((newPageSize: number) => {
    setPageSize(newPageSize);
    setPage(1);
  }, []);

  const updateParams = useCallback((newParams: Partial<ListParams>) => {
    setParams((prev) => ({ ...prev, ...newParams }));
    setPage(1);
  }, []);

  return {
    data,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
    loading,
    error,
    refetch,
    goToPage,
    changePageSize,
    updateParams,
    setParams,
  };
}

export function useMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>
) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(
    async (variables: TVariables): Promise<TData | null> => {
      setLoading(true);
      setError(null);
      try {
        const result = await mutationFn(variables);
        return result;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Mutation failed");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [mutationFn]
  );

  return { mutate, loading, error };
}