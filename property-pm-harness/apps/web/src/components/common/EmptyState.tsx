import { cn } from "../../lib/utils";
import { Button } from "./Button";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: "primary" | "secondary" | "ghost";
  };
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("text-center py-12 px-4", className)}>
      {icon && (
        <div className="mx-auto mb-4 text-surface-300">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-medium text-surface-900">{title}</h3>
      {description && (
        <p className="mt-1 text-surface-500 max-w-sm mx-auto">{description}</p>
      )}
      {action && (
        <div className="mt-6">
          <Button variant={action.variant || "primary"} onClick={action.onClick}>
            {action.label}
          </Button>
        </div>
      )}
    </div>
  );
}