export interface Tenancy {
  id: string;
  tenant_id: string;
  property_id: string;
  room: string;
  rent: number;
  start_date: string;
  end_date?: string;
  bill_split: number;
  status: "active" | "ended" | "pending";
  created_at: string;
  updated_at: string;
}

export interface TenancyInsert {
  id?: string;
  tenant_id: string;
  property_id: string;
  room: string;
  rent: number;
  start_date: string;
  end_date?: string;
  bill_split?: number;
  status?: "active" | "ended" | "pending";
}

export interface TenancyUpdate {
  tenant_id?: string;
  property_id?: string;
  room?: string;
  rent?: number;
  start_date?: string;
  end_date?: string;
  bill_split?: number;
  status?: "active" | "ended" | "pending";
}