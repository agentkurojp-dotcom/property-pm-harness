import { useState } from "react";
import { List } from "../Layout/List";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { Select } from "../common/Select";
import { Badge, StatusBadge } from "../common/Badge";
import { Modal } from "../common/Modal";
import { api } from "@/lib/api";
import type { Vendor } from "@property-pm-harness/shared";

export function Vendors() {
  const [filters, setFilters] = useState({
    page: 1,
    page_size: 20,
    search: "",
    trade: "",
    area: "",
  });
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const loadVendors = async () => {
    setLoading(true);
    try {
      const response = await api.vendors.list(filters);
      setData(response.data);
      setTotal(response.total);
    } catch (err) {
      console.error("Failed to load vendors:", err);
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
    { key: "name", header: "業者名", render: (_: any, row: any) => (
      <div>
        <p className="font-medium text-text">{row.name}</p>
        <p className="text-sm text-text-secondary">{row.trade}</p>
        {row.phone && <p className="text-sm text-text-secondary">{row.phone}</p>}
      </div>
    )},
    { key: "trade", header: "業種", render: (value: string) => <Badge variant="primary">{value}</Badge> },
    { key: "area", header: "エリア", render: (value: string) => value || <span className="text-text-tertiary">—</span> },
    { key: "assigned_condo", header: "担当物件", render: (value: string) => value || <span className="text-text-tertiary">—</span> },
    { key: "rating", header: "評価", render: (value: number) => value ? (
      <div className="flex items-center gap-1">
        <span className="text-amber-500">★</span>
        <span>{value.toFixed(1)}</span>
      </div>
    ) : <span className="text-text-tertiary">—</span> },
  ];

  return (
    <div>
      <List
        title="業者管理"
        description="業者の基本情報と評価を管理"
        columns={columns}
        data={data}
        keyExtractor={(row) => row.id}
        loading={loading}
        emptyMessage="業者が見つかりません"
        emptyAction={{ label: "業者登録", onClick: () => setCreateModalOpen(true) }}
        pagination={{ currentPage: filters.page, totalPages: Math.ceil(total / filters.page_size), onPageChange: handlePageChange }}
        filters={
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="業者検索..."
              value={filters.search}
              onChange={(e) => handleFilterChange("search", e.target.value)}
              className="w-64"
            />
            <Input
              placeholder="業種"
              value={filters.trade}
              onChange={(e) => handleFilterChange("trade", e.target.value)}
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
          <Button onClick={() => setCreateModalOpen(true)}>業者登録</Button>
        }
      />

      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="業者登録"
        size="lg"
      >
        <VendorForm onSubmit={() => {}} submitting={false} />
      </Modal>
    </div>
  );
}

function VendorForm({ onSubmit, submitting }: { onSubmit: any; submitting: boolean }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="業者名" placeholder="山田設備" required />
        <Input label="業種" placeholder="水道・配管" required />
        <Input label="エリア" placeholder="東京都23区" />
        <Input label="担当物件" placeholder="サンシャインマンション" />
        <Input label="電話番号" placeholder="03-1234-5678" />
        <Input label="評価" type="number" step="0.1" min="0" max="5" value="0" />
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
