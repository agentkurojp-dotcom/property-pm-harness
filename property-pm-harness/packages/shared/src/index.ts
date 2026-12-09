export * from "./types/user";
export * from "./types/owner";
export * from "./types/property";
export * from "./types/tenant";
export * from "./types/tenancy";
export * from "./types/flag";
export * from "./types/vendor";
export * from "./types/dispatch";
export * from "./types/slip";

// API Response types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ListParams {
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: "asc" | "desc";
  search?: string;
}

// Filter types
export interface PropertyFilters extends ListParams {
  status?: string;
  area?: string;
  owner_id?: string;
  min_rent?: number;
  max_rent?: number;
}

export interface TenantFilters extends ListParams {
  move_status?: string;
  property_id?: string;
}

export interface FlagFilters extends ListParams {
  status?: string;
  priority?: string;
  type?: string;
  property_id?: string;
  assignee_id?: string;
}

export interface VendorFilters extends ListParams {
  trade?: string;
  area?: string;
  assigned_condo?: string;
}

export interface DispatchFilters extends ListParams {
  status?: string;
  flag_id?: string;
  vendor_id?: string;
}

export interface SlipFilters extends ListParams {
  status?: string;
  tenant_id?: string;
  property_id?: string;
  billing_month?: string;
}

// UI-specific types
export interface NavItem {
  label: string;
  href: string;
  icon?: React.ReactNode;
  badge?: number;
  children?: NavItem[];
}

export interface TableColumn<T> {
  key: string;
  header: string;
  render?: (value: any, row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
  align?: "left" | "center" | "right";
}

export interface FilterOption {
  key: string;
  label: string;
  type: "select" | "date" | "text" | "number";
  options?: { value: string; label: string }[];
}

export interface PageHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
}