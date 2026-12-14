import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Card } from "../common/Card";
import { Button } from "../common/Button";

interface DetailProps {
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
  backHref?: string;
  backLabel?: string;
  className?: string;
  style?: React.CSSProperties;
}

export function Detail({ title, description, children, actions, backHref, backLabel = "Back", className, style }: DetailProps) {
  return (
    <Card className={className} style={style}>
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          {backHref && (
            <a
              href={backHref}
              className="inline-flex items-center gap-1 text-sm text-surface-500 hover:text-surface-700 mb-2 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              {backLabel}
            </a>
          )}
          <h1 className="text-2xl font-bold text-surface-900">{title}</h1>
          {description && <p className="text-surface-500 mt-1">{description}</p>}
        </div>
        {actions && <div className="flex-shrink-0">{actions}</div>}
      </div>
      {children}
    </Card>
  );
}

interface DetailSectionProps {
  title: string;
  children: ReactNode;
  className?: string;
}

export function DetailSection({ title, children, className }: DetailSectionProps) {
  return (
    <div className={cn("mb-6", className)}>
      <h3 className="text-sm font-semibold text-surface-900 uppercase tracking-wider text-primary-600 mb-3">{title}</h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

interface DetailRowProps {
  label: string;
  value: ReactNode;
  className?: string;
}

export function DetailRow({ label, value, className }: DetailRowProps) {
  return (
    <div className={cn("flex flex-col sm:flex-row sm:items-center gap-2", className)}>
      <dt className="text-sm text-surface-500 w-full sm:w-40 flex-shrink-0">{label}</dt>
      <dd className="text-sm text-surface-900 font-medium">{value}</dd>
    </div>
  );
}

interface DetailGridProps {
  children: ReactNode;
  columns?: 1 | 2 | 3 | 4;
  className?: string;
}

export function DetailGrid({ children, columns = 2, className }: DetailGridProps) {
  return (
    <div className={cn(`grid gap-4 sm:grid-cols-${columns}`, className)}>
      {children}
    </div>
  );
}