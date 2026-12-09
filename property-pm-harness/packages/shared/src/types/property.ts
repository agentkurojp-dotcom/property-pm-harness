export interface Property {
  id: string;
  name: string;
  short_name?: string;
  owner_id: string;
  rooms: number;
  address: string;
  area?: string;
  status: "active" | "inactive" | "maintenance";
  rent_sum: number;
  contract_type?: string;
  note?: string;
  created_at: string;
  updated_at: string;
}

export interface PropertyInsert {
  id?: string;
  name: string;
  short_name?: string;
  owner_id: string;
  rooms?: number;
  address: string;
  area?: string;
  status?: "active" | "inactive" | "maintenance";
  rent_sum?: number;
  contract_type?: string;
  note?: string;
}

export interface PropertyUpdate {
  name?: string;
  short_name?: string;
  owner_id?: string;
  rooms?: number;
  address?: string;
  area?: string;
  status?: "active" | "inactive" | "maintenance";
  rent_sum?: number;
  contract_type?: string;
  note?: string;
}