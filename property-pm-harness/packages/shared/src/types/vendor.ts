export interface Vendor {
  id: string;
  name: string;
  trade: string;
  area?: string;
  assigned_condo?: string;
  phone?: string;
  rating: number;
  note?: string;
  created_at: string;
  updated_at: string;
}

export interface VendorInsert {
  id?: string;
  name: string;
  trade: string;
  area?: string;
  assigned_condo?: string;
  phone?: string;
  rating?: number;
  note?: string;
}

export interface VendorUpdate {
  name?: string;
  trade?: string;
  area?: string;
  assigned_condo?: string;
  phone?: string;
  rating?: number;
  note?: string;
}