import { useState } from "react";
import { List } from "../Layout/List";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { Select } from "../common/Select";
import { Badge, StatusBadge } from "../common/Badge";
import { Modal } from "../common/Modal";
import { api } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Slip } from "@property-pm-harness/shared";

const STATUS_OPTIONS = [
  { value: "", label: "全ステータス" },
  { value: "pending", label: "確認待ち" },
  { value: "verified", label: "確認済" },
  { value: "rejected", label: "差戻し" },
  { value: "cancelled", label: "キャンセル" },
];

const METHOD_OPTIONS = [
  { value: "", label: "全方法" },
  { value: "cash", label: "現金" },
  { value: "transfer", label: "振込" },
  { value: "card", label: "カード" },
  { value: "other", label: "その他" },
];

export function Slips() {
  const [filters, setFilters] = useState({
    page: 1,
    page_size: 20,
    search: "",
    status: "",
    method: "",
  });
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const loadSlips = async () => {
    setLoading(true);
    try {
      const response = await api.slips.list(filters);
      setData(response.data);
      setTotal(response.total);
    } catch (err) {
      console.error("Failed to load slips:", err);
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
    { key: "billing_month", header: "請求月", render: (value: string) => value },
    { key: "method", header: "支払方法", render: (value: string) => <Badge variant="primary">{value}</Badge> },
    { key: "expected_amount", header: "請求額", render: (value: number) => formatCurrency(value) },
    { key: "paid_amount", header: "入金額", render: (value: number, row: any) => formatCurrency(value) + ` / ` + formatCurrency(row.expected_amount) },
    { key: "status", header: "ステータス", render: (value: string) => <StatusBadge status={value} /> },
    { key: "tenant", header: "賃借人", render: (_: any, row: any) => row.tenant ? (
      <p className="text-sm text-text">{row.tenant.name}</p>
    ) : <span className="text-text-tertiary">—</span> },
    { key: "property", header: "物件", render: (_: any, row: any) => row.property ? (
      <p className="text-sm text-text">{row.property.name}</p>
    ) : <span className="text-text-tertiary">—</span> },
    { key: "room", header: "部屋", render: (value: string) => value },
    { key: "payer_name", header: "入金者名", render: (value: string) => value || <span className="text-text-tertiary">—</span> },
    { key: "slip_verification", header: "明細確認", render: (value: string) => value ? (
      <Badge variant="success">確認済</Badge>
    ) : <Badge variant="gray">未確認</Badge> },
  ];

  return (
    <div>
      <List
        title="入金管理"
        description="賃料・各種費用の入金確認と明細管理"
        columns={columns}
        data={data}
        keyExtractor={(row) => row.id}
        loading={loading}
        emptyMessage="入金データが見つかりません"
        emptyAction={{ label: "入金登録", onClick: () => setCreateModalOpen(true) }}
        pagination={{ currentPage: filters.page, totalPages: Math.ceil(total / filters.page_size), onPageChange: handlePageChange }}
        filters={
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="検索..."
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
            <Select
              options={METHOD_OPTIONS}
              value={filters.method}
              onChange={(e) => handleFilterChange("method", e.target.value)}
              className="w-40"
            />
          </div>
        }
        actions={
          <Button onClick={() => setCreateModalOpen(true)}>入金登録</Button>
        }
      />

      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="入金登録"
        size="lg"
      >
        <SlipForm onSubmit={() => {}} submitting={false} />
      </Modal>
    </div>
  );
}

function SlipForm({ onSubmit, submitting }: { onSubmit: any; submitting: boolean }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="支払方法" options={METHOD_OPTIONS.filter(o=>o.value)} value="transfer" onChange={() => {}} />
        <Input label="賃借人ID" placeholder="tenant-123" required />
        <Input label="物件ID" placeholder="property-123" required />
        <Input label="部屋番号" placeholder="101" required />
        <Input label="請求月" placeholder="2024-01" required />
        <Input label="請求額" type="number" placeholder="150000" required />
        <Input label="入金額" type="number" placeholder="150000" />
        <Input label="入金者名" placeholder="山田太郎" />
        <Input label="明細確認コード" placeholder="S202401001" />
      </div>
      <div>
        <label className="label">AI解析結果</label>
        <textarea className="input min-h-[80px] resize-y" rows={3} placeholder="自動入力されます" readOnly />
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t border-line">
        <Button type="button" variant="secondary">キャンセル</Button>
        <Button type="submit" loading={submitting}>{submitting ? "保存中..." : "保存"}</Button>
      </div>
    </form>
  );
}
