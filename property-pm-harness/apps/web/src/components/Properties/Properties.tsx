import { useState } from "react";
import { List } from "../Layout/List";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { Select } from "../common/Select";
import { Badge, StatusBadge } from "../common/Badge";
import { Modal } from "../common/Modal";
import { api } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Property } from "@property-pm-harness/shared";

const STATUS_OPTIONS = [
  { value: "", label: "全ステータス" },
  { value: "active", label: "稼働中" },
  { value: "inactive", label: "非稼働" },
  { value: "maintenance", label: "メンテナンス" },
];

export function Properties() {
  const [filters, setFilters] = useState({
    page: 1,
    page_size: 20,
    search: "",
    status: "",
    area: "",
  });
  const [data, setData] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const loadProperties = async () => {
    setLoading(true);
    try {
      const response = await api.properties.list(filters);
      setData(response.data);
      setTotal(response.total);
    } catch (err) {
      console.error("Failed to load properties:", err);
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
    { key: "name", header: "物件名", render: (_: any, row: any) => (
      <div>
        <p className="font-medium text-text">{row.name}</p>
        {row.short_name && <p className="text-sm text-text-secondary">{row.short_name}</p>}
        <p className="text-sm text-text-secondary">{row.address}</p>
      </div>
    )},
    { key: "rooms", header: "部屋数", render: (value: number) => <span>{value}室</span> },
    { key: "area", header: "エリア", render: (value: string) => value || <span className="text-text-tertiary">—</span> },
    { key: "status", header: "ステータス", render: (value: string) => <StatusBadge status={value} /> },
    { key: "rent_sum", header: "賃料合計", render: (value: number) => formatCurrency(value) },
    { key: "owner", header: "オーナー", render: (_: any, row: any) => row.owner ? (
      <p className="text-sm text-text">{row.owner.name}</p>
    ) : <span className="text-text-tertiary">—</span> },
    { key: "active_tenancy", header: "入居状況", render: (_: any, row: any) => row.active_tenancy && row.active_tenancy.tenant ? (
      <p className="text-sm text-text">{row.active_tenancy.tenant.name}</p>
    ) : <span className="text-text-tertiary">空室</span> },
  ];

  return (
    <div>
      <List
        title="物件管理"
        description="物件の基本情報と入居状況を管理"
        columns={columns}
        data={data}
        keyExtractor={(row) => row.id}
        loading={loading}
        emptyMessage="物件が見つかりません"
        emptyAction={{ label: "物件登録", onClick: () => setCreateModalOpen(true) }}
        pagination={{ currentPage: filters.page, totalPages: Math.ceil(total / filters.page_size), onPageChange: handlePageChange }}
        filters={
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="物件検索..."
              value={filters.search}
              onChange={(e) => handleFilterChange("search", e.target.value)}
              className="w-64"
            />
            <Select
              options={STATUS_OPTIONS}
              value={filters.status}
              onChange={(e) => handleFilterChange("status", e.target.value)}
              className="w-40"
            />
            <Input
              placeholder="エリア"
              value={filters.area}
              onChange={(e) => handleFilterChange("area", e.target.value)}
              className="w-40"
            />
          </div>
        }
        actions={
          <Button onClick={() => setCreateModalOpen(true)}>物件登録</Button>
        }
      />

      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="物件登録"
        size="lg"
      >
        <PropertyForm onSubmit={() => {}} submitting={false} />
      </Modal>
    </div>
  );
}

function PropertyForm({ onSubmit, submitting }: { onSubmit: any; submitting: boolean }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="物件名" placeholder="サンシャインマンション" required />
        <Input label="略称" placeholder="サンシャイン" />
        <Input label="オーナーID" placeholder="owner-123" required />
        <Input label="部屋数" type="number" value="10" required />
        <Input label="住所" placeholder="東京都渋谷区1-2-3" required />
        <Input label="エリア" placeholder="渋谷区" />
        <Select label="ステータス" options={STATUS_OPTIONS.filter(o=>o.value)} value="active" onChange={() => {}} />
        <Input label="賃料合計" type="number" placeholder="1000000" required />
        <Input label="契約種別" placeholder="普通借家契約" />
      </div>
      <div>
        <label className="label">備考</label>
        <textarea className="input min-h-[80px] resize-y" rows={3} placeholder="備考欄" />
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t border-line">
        <Button type="button" variant="secondary">キャンセル</Button>
        <Button type="submit" loading={submitting}>{submitting ? "保存中..." : "保存"}</Button>
      </div>
    </form>
  );
}
