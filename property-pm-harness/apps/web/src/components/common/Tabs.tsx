import { cn } from "../../lib/utils";

interface Tab {
  id: string;
  label: string;
  count?: number;
  disabled?: boolean;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (tabId: string) => void;
  className?: string;
  variant?: "default" | "pills" | "underline";
}

export function Tabs({ tabs, activeTab, onChange, className, variant = "default" }: TabsProps) {
  const variants = {
    default: "border-b border-surface-200",
    pills: "gap-1",
    underline: "border-b border-surface-200",
  };

  const tabVariants = {
    default: (active: boolean) => cn(
      "px-4 py-3 text-sm font-medium border-b-2 transition-colors",
      active ? "border-primary-600 text-primary-600" : "border-transparent text-surface-500 hover:text-surface-700 hover:border-surface-300"
    ),
    pills: (active: boolean) => cn(
      "px-4 py-2 text-sm font-medium rounded-lg transition-colors",
      active ? "bg-primary-600 text-white" : "text-surface-600 hover:bg-surface-100 hover:text-surface-900"
    ),
    underline: (active: boolean) => cn(
      "px-4 py-3 text-sm font-medium border-b-2 transition-colors",
      active ? "border-primary-600 text-primary-600" : "border-transparent text-surface-500 hover:text-surface-700"
    ),
  };

  return (
    <div className={cn("flex", variants[variant], className)} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={activeTab === tab.id}
          aria-controls={`${tab.id}-panel`}
          id={`${tab.id}-tab`}
          onClick={() => !tab.disabled && onChange(tab.id)}
          disabled={tab.disabled}
          className={cn(
            tabVariants[variant](activeTab === tab.id),
            tab.disabled && "opacity-50 cursor-not-allowed"
          )}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className={cn(
              "ml-2 px-1.5 py-0.5 text-xs font-medium rounded-full",
              activeTab === tab.id
                ? variant === "pills" ? "bg-white/20 text-white" : "bg-primary-100 text-primary-800"
                : "bg-surface-100 text-surface-600"
            )}>
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

interface TabPanelProps {
  id: string;
  active: boolean;
  children: React.ReactNode;
  className?: string;
}

export function TabPanel({ id, active, children, className }: TabPanelProps) {
  if (!active) return null;
  
  return (
    <div 
      role="tabpanel" 
      id={`${id}-panel`} 
      aria-labelledby={`${id}-tab`}
      className={cn("mt-4", className)}
    >
      {children}
    </div>
  );
}
