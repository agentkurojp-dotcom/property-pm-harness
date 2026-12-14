import { useState, useEffect } from "react";
import { Card, CardHeader } from "../common/Card";
import { Badge, PriorityBadge, StatusBadge } from "../common/Badge";
import { formatCurrency, formatRelativeTime } from "@/lib/utils";
import { api } from "@/lib/api";

export function Dashboard() {
  const [stats, setStats] = useState({
    properties: { total: 0, active: 0, inactive: 0, maintenance: 0 },
    tenants: { total: 0, current: 0 },
    flags: { total: 0, open: 0, inProgress: 0, urgent: 0 },
    dispatches: { total: 0, pending: 0, dispatched: 0, completed: 0 },
    slips: { total: 0, pending: 0, verified: 0, rejected: 0 },
    monthlyRevenue: 0,
  });
  const [recentFlags, setRecentFlags] = useState<any[]>([]);
  const [recentDispatches, setRecentDispatches] = useState<any[]>([]);
  const [pendingSlips, setPendingSlips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [
        propertiesStats,
        tenantsStats,
        flagsStats,
        dispatchesStats,
        slipsStats,
        recentFlagsData,
        recentDispatchesData,
        pendingSlipsData,
      ] = await Promise.all([
        api.properties.stats(),
        api.tenants.stats(),
        api.flags.stats(),
        api.dispatches.stats(),
        api.slips.stats(),
        api.flags.list({ page_size: 5, sort_by: "timestamp", sort_order: "desc" }),
        api.dispatches.list({ page_size: 5, sort_by: "timestamp", sort_order: "desc" }),
        api.slips.list({ status: "pending", page_size: 5 }),
      ]);

      setStats({
        properties: propertiesStats.data,
        tenants: tenantsStats.data,
        flags: flagsStats.data,
        dispatches: dispatchesStats.data,
        slips: slipsStats.data,
        monthlyRevenue: propertiesStats.data.total_monthly_rent || 0,
      });
      setRecentFlags(recentFlagsData.data || []);
      setRecentDispatches(recentDispatchesData.data || []);
      setPendingSlips(pendingSlipsData.data || []);
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <div className="h-4 bg-surface-200 rounded w-1/4 mb-2" />
              <div className="h-8 bg-surface-200 rounded w-1/2" />
            </Card>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <div className="h-4 bg-surface-200 rounded w-1/3 mb-4" />
              {[...Array(3)].map((_, j) => (
                <div key={j} className="h-10 bg-surface-200 rounded mb-2" />
              ))}
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="管理物件"
          value={stats.properties.total}
          subtitle={`${stats.properties.active} 稼働中 · ${stats.properties.inactive} 非稼働`}
          icon={<BuildingIcon />}
          trend={stats.properties.maintenance > 0 ? `${stats.properties.maintenance} メンテナンス中` : undefined}
        />
        <StatCard
          title="管理賃借人"
          value={stats.tenants.total}
          subtitle={`${stats.tenants.current} 入居中`}
          icon={<UsersIcon />}
        />
        <StatCard
          title="緊急確認待ち"
          value={stats.flags.open + stats.flags.inProgress}
          subtitle={`${stats.flags.urgent} 緊急 · ${stats.flags.total} 総計`}
          icon={<FlagIcon />}
          trend={stats.flags.urgent > 0 ? `${stats.flags.urgent} 緊急` : undefined}
        />
        <StatCard
          title="月額賃料収入"
          value={formatCurrency(stats.monthlyRevenue)}
          subtitle="想定収入"
          icon={<DollarIcon />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="最新フラグ"
            action={
              <a href="/flags" className="text-sm text-brand hover:text-brand-dark font-medium">
                全て見る
              </a>
            }
          />
          <div className="space-y-3">
            {recentFlags.length === 0 ? (
              <div className="text-center py-4 text-text-tertiary text-sm">フラグはありません</div>
            ) : (
              recentFlags.map((flag) => (
                <div key={flag.id} className="flex items-start gap-3 p-3 hover:bg-surface-50 rounded-lg transition-colors">
                  <PriorityBadge priority={flag.priority} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-text truncate">{flag.title}</p>
                    <p className="text-sm text-text-secondary truncate">{flag.note || flag.type}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <StatusBadge status={flag.status} />
                      {flag.property && (
                        <span className="text-xs text-text-tertiary">{flag.property.name}</span>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-text-tertiary whitespace-nowrap">{formatRelativeTime(flag.timestamp)}</span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="最新派遣"
            action={
              <a href="/dispatches" className="text-sm text-brand hover:text-brand-dark font-medium">
                全て見る
              </a>
            }
          />
          <div className="space-y-3">
            {recentDispatches.length === 0 ? (
              <div className="text-center py-4 text-text-tertiary text-sm">派遣はありません</div>
            ) : (
              recentDispatches.map((dispatch) => (
                <div key={dispatch.id} className="flex items-start gap-3 p-3 hover:bg-surface-50 rounded-lg transition-colors">
                  <div className="w-2 h-2 rounded-full mt-2 bg-brand" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-text truncate">{dispatch.flag?.title || '派遣'}</p>
                    <p className="text-sm text-text-secondary truncate">{dispatch.flag?.note || '詳細なし'}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <StatusBadge status={dispatch.status} />
                      {dispatch.flag?.property && (
                        <span className="text-xs text-text-tertiary">{dispatch.flag.property.name}</span>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-text-tertiary whitespace-nowrap">{formatRelativeTime(dispatch.timestamp)}</span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="入金確認待ち"
            action={
              <a href="/slips?status=pending" className="text-sm text-brand hover:text-brand-dark font-medium">
                全て見る
              </a>
            }
          />
          <div className="space-y-3">
            {pendingSlips.length === 0 ? (
              <div className="text-center py-4 text-text-tertiary text-sm">入金確認待ちはありません</div>
            ) : (
              pendingSlips.map((slip) => (
                <div key={slip.id} className="flex items-start gap-3 p-3 hover:bg-surface-50 rounded-lg transition-colors">
                  <div className="w-2 h-2 rounded-full mt-2 bg-amber-500" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-text">{formatCurrency(slip.expected_amount)}</p>
                    <p className="text-sm text-text-secondary">{slip.billing_month} · {slip.method}</p>
                    {slip.tenant && (
                      <p className="text-xs text-text-tertiary">{slip.tenant.name}</p>
                    )}
                  </div>
                  <StatusBadge status={slip.status} />
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: string;
}

function StatCard({ title, value, subtitle, icon, trend }: StatCardProps) {
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-text-secondary">{title}</p>
          <p className="text-2xl font-bold text-text mt-1">{value}</p>
          {subtitle && <p className="text-sm text-text-secondary mt-1">{subtitle}</p>}
          {trend && <p className="text-xs text-amber-600 mt-1">{trend}</p>}
        </div>
        <div className="p-3 bg-brand-soft rounded-xl text-brand">
          {icon}
        </div>
      </div>
    </Card>
  );
}

function BuildingIcon() {
  return (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  );
}

function FlagIcon() {
  return (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  );
}

function DollarIcon() {
  return (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}
