import type { PaginatedResponse, ListParams, PropertyFilters, TenantFilters, FlagFilters, VendorFilters, DispatchFilters, SlipFilters } from "@property-pm-harness/shared";
import type { Property, Tenant, Flag, Vendor, Dispatch, Slip } from "@property-pm-harness/shared";

const API_BASE = "/api";

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

function buildQuery(params: Record<string, any>): string {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.append(key, String(value));
    }
  });
  return searchParams.toString();
}

export const api = {
  // Health
  health: () => request<{ success: boolean; data: any }>("/health"),
  healthReady: () => request<{ success: boolean; data: any }>("/health/ready"),

  // Properties
  properties: {
    list: (params?: PropertyFilters) => 
      request<PaginatedResponse<Property>>(`/properties?${buildQuery(params as any)}`),
    get: (id: string) => 
      request<{ success: boolean; data: Property }>(`/properties/${id}`),
    create: (data: any) => 
      request<{ success: boolean; data: Property }>("/properties", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: any) => 
      request<{ success: boolean; data: Property }>(`/properties/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id: string) => 
      request<{ success: boolean }>(`/properties/${id}`, { method: "DELETE" }),
    stats: () => 
      request<{ success: boolean; data: any }>("/properties/stats/summary"),
  },

  // Tenants
  tenants: {
    list: (params?: TenantFilters) => 
      request<PaginatedResponse<Tenant>>(`/tenants?${buildQuery(params as any)}`),
    get: (id: string) => 
      request<{ success: boolean; data: Tenant }>(`/tenants/${id}`),
    create: (data: any) => 
      request<{ success: boolean; data: Tenant }>("/tenants", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: any) => 
      request<{ success: boolean; data: Tenant }>(`/tenants/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id: string) => 
      request<{ success: boolean }>(`/tenants/${id}`, { method: "DELETE" }),
    stats: () => 
      request<{ success: boolean; data: any }>("/tenants/stats/summary"),
  },

  // Flags
  flags: {
    list: (params?: FlagFilters) => 
      request<PaginatedResponse<Flag>>(`/flags?${buildQuery(params as any)}`),
    get: (id: string) => 
      request<{ success: boolean; data: Flag }>(`/flags/${id}`),
    create: (data: any) => 
      request<{ success: boolean; data: Flag }>("/flags", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: any) => 
      request<{ success: boolean; data: Flag }>(`/flags/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id: string) => 
      request<{ success: boolean }>(`/flags/${id}`, { method: "DELETE" }),
    stats: () => 
      request<{ success: boolean; data: any }>("/flags/stats/summary"),
  },

  // Vendors
  vendors: {
    list: (params?: VendorFilters) => 
      request<PaginatedResponse<Vendor>>(`/vendors?${buildQuery(params as any)}`),
    get: (id: string) => 
      request<{ success: boolean; data: Vendor }>(`/vendors/${id}`),
    create: (data: any) => 
      request<{ success: boolean; data: Vendor }>("/vendors", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: any) => 
      request<{ success: boolean; data: Vendor }>(`/vendors/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id: string) => 
      request<{ success: boolean }>(`/vendors/${id}`, { method: "DELETE" }),
    stats: () => 
      request<{ success: boolean; data: any }>("/vendors/stats/summary"),
  },

  // Dispatches
  dispatches: {
    list: (params?: DispatchFilters) => 
      request<PaginatedResponse<Dispatch>>(`/dispatches?${buildQuery(params as any)}`),
    get: (id: string) => 
      request<{ success: boolean; data: Dispatch }>(`/dispatches/${id}`),
    create: (data: any) => 
      request<{ success: boolean; data: Dispatch }>("/dispatches", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: any) => 
      request<{ success: boolean; data: Dispatch }>(`/dispatches/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id: string) => 
      request<{ success: boolean }>(`/dispatches/${id}`, { method: "DELETE" }),
    stats: () => 
      request<{ success: boolean; data: any }>("/dispatches/stats/summary"),
  },

  // Slips
  slips: {
    list: (params?: SlipFilters) => 
      request<PaginatedResponse<Slip>>(`/slips?${buildQuery(params as any)}`),
    get: (id: string) => 
      request<{ success: boolean; data: Slip }>(`/slips/${id}`),
    create: (data: any) => 
      request<{ success: boolean; data: Slip }>("/slips", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: any) => 
      request<{ success: boolean; data: Slip }>(`/slips/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id: string) => 
      request<{ success: boolean }>(`/slips/${id}`, { method: "DELETE" }),
    stats: () => 
      request<{ success: boolean; data: any }>("/slips/stats/summary"),
  },
};

export default api;
