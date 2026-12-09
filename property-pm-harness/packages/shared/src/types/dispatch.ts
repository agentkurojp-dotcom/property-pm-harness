export type DispatchStatus = "pending" | "dispatched" | "completed" | "cancelled";

export interface Dispatch {
  id: string;
  flag_id?: string;
  vendor_id?: string;
  status: DispatchStatus;
  quote?: number;
  timestamp: string;
  created_at: string;
  updated_at: string;
}

export interface DispatchInsert {
  id?: string;
  flag_id?: string;
  vendor_id?: string;
  status?: DispatchStatus;
  quote?: number;
  timestamp?: string;
}

export interface DispatchUpdate {
  flag_id?: string;
  vendor_id?: string;
  status?: DispatchStatus;
  quote?: number;
  timestamp?: string;
}