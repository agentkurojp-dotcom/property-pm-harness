import { useState } from "react";
import { List } from "../Layout/List";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { Select } from "../common/Select";
import { Badge, StatusBadge } from "../common/Badge";
import { Modal } from "../common/Modal";
import { api } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Tenant } from "@property-pm-harness/shared";

const MOVE_STATUS_OPTIONS = [
  { value: "", label: "全ステータス" },
  { value: "current", label: "入居中" },
  { value: "moving_in", label: "入居予定" },
  { value: "moving_out", label: "退去予定" },
  { value: "moved_out", label: "退去済" },
];

export function Tenants() {
  const [filters, setFilters] = useState({
    page: 1,
    page_size: 20,
    search: "",
    move_status: "",
  });
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const loadTenants = async () => {
    setLoading(true);
    try {
      const response = await api.tenants.list(filters);
      setData(response.data);
      setTotal(response.total);
    } catch (err) {
      console.error("Failed to load tenants:", err);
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
    { key: "name", header: "氏名", render: (_: any, row: any) => (
      <div>
        <p className="font-medium text-text">{row.name}</p>
        <p className="text-sm text-text-secondary">{row.type === 'corporation' ? '法人' : '個人'}</p>
        {row.corporation && <p className="text-sm text-text-secondary">{row.corporation}</p>}
        {row.phone && <p className="text-sm text-text-secondary">{row.phone}</p>}
        {row.line_id && <p className="text-sm text-text-secondary">LINE: {row.line_id}</p>}
      </div>
    )},
    { key: "nationality", header: "国籍", render: (value: string) => value || <span className="text-text-tertiary">—</span> },
    { key: "language", header: "言語", render: (value: string) => value || <span className="text-text-tertiary">—</span> },
    { key: "move_status", header: "入居状況", render: (value: string) => <Badge variant="primary">{value}</Badge> },
    { key: "active_tenancy", header: "物件・部屋", render: (_: any, row: any) => row.active_tenancy && row.active_tenancy.property ? (
      <div>
        <p className="text-sm text-text">{row.active_tenancy.property.name}</p>
        {row.active_tenancy.room && <p className="text-xs text-text-secondary">部屋 {row.active_tenancy.room}</p>}
      </div>
    ) : <span className="text-text-tertiary">契約なし</span> },
    { key: "rent", header: "賃料", render: (_: any, row: any) => row.active_tenancy ? formatCurrency(row.active_tenancy.rent) : <span className="text-text-tertiary">—</span> },
    { key: "next_move", header: "次回移動", render: (value: string) => value ? formatDate(value) : <span className="text-text-tertiary">—</span> },
  ];

  return (
    <div>
      <List
        title="賃借人管理"
        description="賃借人の基本情報と契約状況を管理"
        columns={columns}
        data={data}
        keyExtractor={(row) => row.id}
        loading={loading}
        emptyMessage="賃借人が見つかりません"
        emptyAction={{ label: "賃借人登録", onClick: () => setCreateModalOpen(true) }}
        pagination={{ currentPage: filters.page, totalPages: Math.ceil(total / filters.page_size), onPageChange: handlePageChange }}
        filters={
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="賃借人検索..."
              value={filters.search}
              onChange={(e) => handleFilterChange("search", e.target.value)}
              className="w-64"
            />
            <Select
              options={MOVE_STATUS_OPTIONS}
              value={filters.move_status}
              onChange={(e) => handleFilterChange("move_status", e.target.value)}
              className="w-48"
            />
          </div>
        }
        actions={
          <Button onClick={() => setCreateModalOpen(true)}>賃借人登録</Button>
        }
      />

      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="賃借人登録"
        size="lg"
      >
        <TenantForm onSubmit={() => {}} submitting={false} />
      </Modal>
    </div>
  );
}

function TenantForm({ onSubmit, submitting }: { onSubmit: any; submitting: boolean }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="氏名" placeholder="山田太郎" required />
        <Select label="種別" options={[{value:"individual",label:"個人"},{value:"corporation",label:"法人"}]} value="individual" onChange={() => {}} />
        <Input label="法人名" placeholder="株式会社サンプル" />
        <Input label="国籍" placeholder="日本" />
        <Input label="言語" placeholder="ja" />
        <Input label="LINE ID" placeholder="yamada_taro" />
        <Input label="電話番号" placeholder="090-1234-5678" />
        <Select label="入居状況" options={MOVE_STATUS_OPTIONS.filter(o=>o.value)} value="current" onChange={() => {}} />
        <Input label="次回移動予定日" type="date" />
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
