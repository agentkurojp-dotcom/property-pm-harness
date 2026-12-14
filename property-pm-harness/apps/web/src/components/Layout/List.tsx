import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Card } from "../common/Card";
import { Table } from "../common/Table";
import { Pagination } from "../common/Pagination";
import { EmptyState } from "../common/EmptyState";
import { LoadingSpinner } from "../common/LoadingSpinner";
import type { TableColumn } from "@/types";

interface ListProps<T> {
  title: string;
  description?: string;
  columns: TableColumn<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  loading?: boolean;
  emptyMessage?: string;
  emptyAction?: {
    label: string;
    onClick: () => void;
  };
  onRowClick?: (row: T) => void;
  pagination?: {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
  };
  filters?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function List<T>({
  title,
  description,
  columns,
  data,
  keyExtractor,
  loading,
  emptyMessage = "No items found",
  emptyAction,
  onRowClick,
  pagination,
  filters,
  actions,
  className,
}: ListProps<T>) {
  return (
    <Card className={className}>
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-semibold text-surface-900">{title}</h2>
          {description && <p className="text-sm text-surface-500 mt-0.5">{description}</p>}
        </div>
        <div className="flex items-center gap-2">
          {filters}
          {actions}
        </div>
      </div>
      
      <div className="border border-surface-200 rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-8">
            <LoadingSpinner size="lg" />
          </div>
        ) : data.length === 0 ? (
          <EmptyState
            title="No data available"
            description={emptyMessage}
            action={emptyAction}
          />
        ) : (
          <>
            <Table
              columns={columns}
              data={data}
              keyExtractor={keyExtractor}
              onRowClick={onRowClick}
              striped
              hoverable
            />
            {pagination && (
              <div className="px-4 py-3 border-t border-surface-200 bg-surface-50">
                <Pagination
                  currentPage={pagination.currentPage}
                  totalPages={pagination.totalPages}
                  onPageChange={pagination.onPageChange}
                />
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
}