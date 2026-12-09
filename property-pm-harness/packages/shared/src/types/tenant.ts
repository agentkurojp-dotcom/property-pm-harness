export interface Tenant {
  id: string;
  name: string;
  type: "individual" | "corporation";
  corporation?: string;
  nationality: string;
  language: string;
  line_id?: string;
  phone?: string;
  move_status: "current" | "moving_in" | "moving_out" | "moved_out";
  next_move?: string;
  note?: string;
  created_at: string;
  updated_at: string;
}

export interface TenantInsert {
  id?: string;
  name: string;
  type?: "individual" | "corporation";
  corporation?: string;
  nationality?: string;
  language?: string;
  line_id?: string;
  phone?: string;
  move_status?: "current" | "moving_in" | "moving_out" | "moved_out";
  next_move?: string;
  note?: string;
}

export interface TenantUpdate {
  name?: string;
  type?: "individual" | "corporation";
  corporation?: string;
  nationality?: string;
  language?: string;
  line_id?: string;
  phone?: string;
  move_status?: "current" | "moving_in" | "moving_out" | "moved_out";
  next_move?: string;
  note?: string;
}