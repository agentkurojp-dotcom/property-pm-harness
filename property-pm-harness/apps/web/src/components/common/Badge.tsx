import { cn } from "../../lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "primary" | "success" | "warning" | "danger" | "gray";
  className?: string;
}

export function Badge({ children, variant = "gray", className }: BadgeProps) {
  const variants = {
    primary: "bg-primary-100 text-primary-800",
    success: "bg-green-100 text-green-800",
    warning: "bg-yellow-100 text-yellow-800",
    danger: "bg-red-100 text-red-800",
    gray: "bg-surface-100 text-surface-700",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const variants: Record<string, "primary" | "success" | "warning" | "danger" | "gray"> = {
    low: "gray",
    medium: "primary",
    high: "warning",
    urgent: "danger",
    emergency: "danger",
  };

  return <Badge variant={variants[priority] || "gray"}>{priority}</Badge>;
}

export function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, "primary" | "success" | "warning" | "danger" | "gray"> = {
    open: "primary",
    in_progress: "warning",
    resolved: "success",
    closed: "gray",
    pending: "gray",
    assigned: "primary",
    en_route: "primary",
    completed: "success",
    cancelled: "danger",
    requires_followup: "warning",
    active: "success",
    expired: "gray",
    terminated: "danger",
    vacant: "gray",
    occupied: "success",
    maintenance: "warning",
    off_market: "danger",
    paid: "success",
    partial: "warning",
    overdue: "danger",
    refunded: "primary",
  };

  return <Badge variant={variants[status] || "gray"}>{status.replace(/_/g, " ")}</Badge>;
}