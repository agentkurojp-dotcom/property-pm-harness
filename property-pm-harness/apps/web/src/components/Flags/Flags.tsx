import { useState } from "react";
import { List } from "../Layout/List";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { Select } from "../common/Select";
import { Badge, PriorityBadge, StatusBadge } from "../common/Badge";
import { Modal } from "../common/Modal";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { Flag } from "@property-pm-harness/shared";

const STATUS_OPTIONS = [
  { value: "", label: "全ステータス" },
  { value: "open", label: "オープン" },
  { value: "in_progress", label: "対応中" },
  { value: "waiting", label: "保留" },
  { value: "resolved", label: "解決済" },
  { value: "closed", label: "クローズ" },
];

const PRIORITY_OPTIONS = [
  { value: "", label: "全優先度" },
  { value: "low", label: "低" },
  { value: "normal", label: "通常" },
  { value: "high", label: "高" },
  { value: "urgent", label: "緊急" },
];

const TYPE_OPTIONS = [
  { value: "", label: "全タイプ" },
  { value: "maintenance", label: "メンテナンス" },
  { value: "complaint", label: "クレーム" },
  { value: "inquiry", label: "問い合わせ" },
  { value: "payment", label: "支払い" },
  { value: "contract", label: "契約" },
  { value: "inspection", label: "点検" },
  { value: "other", label: "その他" },
];

const SOURCE_OPTIONS = [
  { value: "portal", label: "ポータル" },
  { value: "line", label: "LINE" },
  { value: "email", label: "メール" },
  { value: "phone", label: "電話" },
  { value: "walk_in", label: "来店" },
  { value: "system", label: "システム" },
];

export function Flags() {
  const [filters, setFilters] = useState({
    page: 1,
    page_size: 20,
    search: "",
    status: "",
    priority: "",
    type: "",
  });
  const [data, setData] = useState<Flag[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedFlag, setSelectedFlag] = useState<Flag | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    type: "maintenance",
    priority: "normal",
    status: "open",
    property_id: "",
    room: "",
    tenant_id: "",
    vendor_id: "",
    assignee_id: "",
    source: "portal",
    note: "",
  });

  const loadFlags = async () => {
    setLoading(true);
    try {
      const response = await api.flags.list(filters);
      setData(response.data);
      setTotal(response.total);
    } catch (err) {
      console.error("Failed to load flags:", err);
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

  const handleCreate = async () => {
    try {
      await api.flags.create(formData);
      setCreateModalOpen(false);
      resetForm();
      loadFlags();
    } catch (err) {
      console.error("Failed to create flag:", err);
    }
  };

  const handleUpdate = async () => {
    if (!selectedFlag) return;
    try {
      await api.flags.update(selectedFlag.id, formData);
      setEditModalOpen(false);
      resetForm();
      loadFlags();
    } catch (err) {
      console.error("Failed to update flag:", err);
    }
  };

  const handleEdit = (flag: Flag) => {
    setSelectedFlag(flag);
    setFormData({
      title: flag.title,
      type: flag.type,
      priority: flag.priority,
      status: flag.status,
      property_id: flag.property_id || "",
      room: flag.room || "",
      tenant_id: flag.tenant_id || "",
      vendor_id: flag.vendor_id || "",
      assignee_id: flag.assignee_id || "",
      source: flag.source,
      note: flag.note || "",
    });
    setEditModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("このフラグを削除してもよろしいですか？")) return;
    try {
      await api.flags.delete(id);
      loadFlags();
    } catch (err) {
      console.error("Failed to delete flag:", err);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      type: "maintenance",
      priority: "normal",
      status: "open",
      property_id: "",
      room: "",
      tenant_id: "",
      vendor_id: "",
      assignee_id: "",
      source: "portal",
      note: "",
    });
    setSelectedFlag(null);
  };

  const columns = [
    { key: "type", header: "タイプ", render: (value: string) => <Badge variant="primary">{value}</Badge> },
    { key: "title", header: "タイトル", render: (value: string, row: any) => (
      <div>
        <p className="font-medium text-text">{value}</p>
        <p className="text-sm text-text-secondary truncate max-w-xs">{row.note}</p>
      </div>
    )},
    { key: "priority", header: "優先度", render: (value: string) => <PriorityBadge priority={value} /> },
    { key: "status", header: "ステータス", render: (value: string) => <StatusBadge status={value} /> },
    { key: "property", header: "物件", render: (_: any, row: any) => {
      if (row.property) {
        return (
          <div>
            <p className="font-medium text-text">{row.property.name}</p>
            {row.room && <p className="text-sm text-text-secondary">部屋 {row.room}</p>}
          </div>
        );
      }
      return <span className="text-text-tertiary">—</span>;
    }},
    { key: "tenant", header: "賃借人", render: (_: any, row: any) => {
      if (row.tenant) {
        return <p className="text-sm text-text">{row.tenant.name}</p>;
      }
      return <span className="text-text-tertiary">—</span>;
    }},
    { key: "assignee", header: "担当", render: (_: any, row: any) => {
      if (row.assignee) {
        return <p className="text-sm text-text">{row.assignee.name}</p>;
      }
      return <span className="text-text-tertiary">未割当</span>;
    }},
    { key: "timestamp", header: "発生日時", render: (value: string) => formatDate(value) },
    { key: "source", header: "経路", render: (value: string) => <Badge variant="gray">{value}</Badge> },
  ];

  return (
    <div>
      <List
        title="フラグ管理"
        description="問い合わせ・クレーム・メンテナンス等のフラグを管理"
        columns={columns}
        data={data}
        keyExtractor={(row) => row.id}
        loading={loading}
        emptyMessage="フラグが見つかりません"
        emptyAction={{ label: "フラグ作成", onClick: () => setCreateModalOpen(true) }}
        pagination={{ currentPage: filters.page, totalPages: Math.ceil(total / filters.page_size), onPageChange: handlePageChange }}
        filters={
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="フラグ検索..."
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
              options={PRIORITY_OPTIONS}
              value={filters.priority}
              onChange={(e) => handleFilterChange("priority", e.target.value)}
              className="w-40"
            />
            <Select
              options={TYPE_OPTIONS}
              value={filters.type}
              onChange={(e) => handleFilterChange("type", e.target.value)}
              className="w-40"
            />
          </div>
        }
        actions={
          <Button onClick={() => setCreateModalOpen(true)}>フラグ作成</Button>
        }
      />

      <Modal
        isOpen={createModalOpen}
        onClose={() => { setCreateModalOpen(false); resetForm(); }}
        title="フラグ作成"
        size="lg"
      >
        <FlagForm
          data={formData}
          onChange={setFormData}
          onSubmit={handleCreate}
          submitting={false}
        />
      </Modal>

      <Modal
        isOpen={editModalOpen}
        onClose={() => { setEditModalOpen(false); resetForm(); }}
        title="フラグ編集"
        size="lg"
      >
        <FlagForm
          data={formData}
          onChange={setFormData}
          onSubmit={handleUpdate}
          submitting={false}
        />
      </Modal>
    </div>
  );
}

function FlagForm({ data, onChange, onSubmit, submitting }: { data: any; onChange: any; onSubmit: any; submitting: boolean }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="タイトル"
          value={data.title}
          onChange={(e) => onChange({ ...data, title: e.target.value })}
          required
        />
        <Select
          label="タイプ"
          options={TYPE_OPTIONS.filter(o => o.value)}
          value={data.type}
          onChange={(e) => onChange({ ...data, type: e.target.value })}
        />
        <Select
          label="優先度"
          options={PRIORITY_OPTIONS.filter(o => o.value)}
          value={data.priority}
          onChange={(e) => onChange({ ...data, priority: e.target.value })}
        />
        <Select
          label="ステータス"
          options={STATUS_OPTIONS.filter(o => o.value)}
          value={data.status}
          onChange={(e) => onChange({ ...data, status: e.target.value })}
        />
        <Input
          label="物件ID"
          value={data.property_id}
          onChange={(e) => onChange({ ...data, property_id: e.target.value })}
          placeholder="任意"
        />
        <Input
          label="部屋番号"
          value={data.room}
          onChange={(e) => onChange({ ...data, room: e.target.value })}
          placeholder="任意"
        />
        <Input
          label="賃借人ID"
          value={data.tenant_id}
          onChange={(e) => onChange({ ...data, tenant_id: e.target.value })}
          placeholder="任意"
        />
        <Input
          label="業者ID"
          value={data.vendor_id}
          onChange={(e) => onChange({ ...data, vendor_id: e.target.value })}
          placeholder="任意"
        />
        <Input
          label="担当者ID"
          value={data.assignee_id}
          onChange={(e) => onChange({ ...data, assignee_id: e.target.value })}
          placeholder="任意"
        />
        <Select
          label="経路"
          options={SOURCE_OPTIONS}
          value={data.source}
          onChange={(e) => onChange({ ...data, source: e.target.value })}
        />
      </div>
      <div>
        <label className="label">備考</label>
        <textarea
          value={data.note}
          onChange={(e) => onChange({ ...data, note: e.target.value })}
          className="input min-h-[100px] resize-y"
          rows={4}
        />
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t border-line">
        <Button type="button" variant="secondary" onClick={onSubmit}>キャンセル</Button>
        <Button type="submit" loading={submitting}>{submitting ? "保存中..." : "保存"}</Button>
      </div>
    </form>
  );
}
