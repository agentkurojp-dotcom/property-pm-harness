import { useState } from "react";
import { List } from "../Layout/List";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { Select } from "../common/Select";
import { Badge, PriorityBadge, StatusBadge } from "../common/Badge";
import { Modal } from "../common/Modal";
import { api } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Dispatch } from "@property-pm-harness/shared";

const STATUS_OPTIONS = [
  { value: "", label: "全ステータス" },
  { value: "pending", label: "依頼待ち" },
  { value: "dispatched", label: "派遣済" },
  { value: "completed", label: "完了" },
  { value: "cancelled", label: "キャンセル" },
];

export function Dispatches() {
  const [filters, setFilters] = useState({
    page: 1,
    page_size: 20,
    search: "",
    status: "",
  });
  const [data, setData] = useState<Dispatch[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const loadDispatches = async () => {
    setLoading(true);
    try {
      const response = await api.dispatches.list(filters);
      setData(response.data);
      setTotal(response.total);
    } catch (err) {
      console.error("Failed to load dispatches:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };

  const columns = [
    { key: "flag", header: "フラグ", render: (_: any, row: any) => (
      <div>
        <p className="font-medium text-text">{row.flag?.title || 'フラグなし'}</p>
        <p className="text-sm text-text-secondary truncate max-w-xs">{row.flag?.note || '詳細なし'}</p>
      </div>
    )},
    { key: "status", header: "ステータス", render: (value: string) => <StatusBadge status={value} /> },
    { key: "flag", header: "物件", render: (_: any, row: any) => row.flag?.property ? (
      <p className="text-sm text-text">{row.flag.property.name}</p>
    ) : <span className="text-text-tertiary">—</span> },
    { key: "vendor", header: "業者", render: (_: any, row: any) => row.vendor ? (
      <p className="text-sm text-text">{row.vendor.name}</p>
    ) : <span className="text-text-tertiary">未割当</span> },
    { key: "quote", header: "見積額", render: (value: number) => value ? formatCurrency(value) : <span className="text-text-tertiary">—</span> },
    { key: "timestamp", header: "依頼日時", render: (value: string) => formatDate(value) },
  ];

  return (
    <div>
      <List
        title="派遣管理"
        description="業者への作業依頼と進捗を管理"
        columns={columns}
        data={data}
        keyExtractor={(row) => row.id}
        loading={loading}
        emptyMessage="派遣が見つかりません"
        emptyAction={{ label: "派遣作成", onClick: () => setCreateModalOpen(true) }}
        pagination={{ currentPage: filters.page, totalPages: Math.ceil(total / filters.page_size), onPageChange: handlePageChange }}
        filters={
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="派遣検索..."
              value={filters.search}
              onChange={(e) => handleFilterChange("search", e.target.value)}
              className="w-64"
            />
            <Select
              options={STATUS_OPTIONS}
              value={filters.status}
              onChange={(e) => handleFilterChange("status", e.target.value)}
              className="w-48"
            />
          </div>
        }
        actions={
          <Button onClick={() => setCreateModalOpen(true)}>派遣作成</Button>
        }
      />

      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="派遣作成"
        size="lg"
      >
        <DispatchForm onSubmit={() => {}} submitting={false} />
      </Modal>
    </div>
  );
}

function DispatchForm({ onSubmit, submitting }: { onSubmit: any; submitting: boolean }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="フラグID" placeholder="flag-123" required />
        <Select label="ステータス" options={STATUS_OPTIONS.filter(o=>o.value)} value="pending" onChange={() => {}} />
        <Input label="業者ID" placeholder="vendor-456 (任意)" />
        <Input label="見積額" type="number" placeholder="15000" />
        <Input label="依頼日時" type="datetime-local" />
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t border-line">
        <Button type="button" variant="secondary">キャンセル</Button>
        <Button type="submit" loading={submitting}>{submitting ? "保存中..." : "保存"}</Button>
      </div>
    </form>
  );
}
