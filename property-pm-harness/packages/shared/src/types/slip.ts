export type SlipStatus = "pending" | "verified" | "rejected" | "cancelled";
export type SlipMethod = "cash" | "transfer" | "card" | "other";

export interface Slip {
  id: string;
  tenant_id: string;
  property_id: string;
  room: string;
  billing_month: string;
  expected_amount: number;
  method: SlipMethod;
  paid_amount: number;
  payer_name?: string;
  ref_code?: string;
  slip_verification?: string;
  status: SlipStatus;
  ai_analysis?: Record<string, any>;
  chat_history?: any[];
  tawi_status?: string;
  tawi_note?: string;
  created_at: string;
  updated_at: string;
}

export interface SlipInsert {
  id?: string;
  tenant_id: string;
  property_id: string;
  room: string;
  billing_month: string;
  expected_amount: number;
  method: SlipMethod;
  paid_amount?: number;
  payer_name?: string;
  ref_code?: string;
  slip_verification?: string;
  status?: SlipStatus;
  ai_analysis?: Record<string, any>;
  chat_history?: any[];
  tawi_status?: string;
  tawi_note?: string;
}

export interface SlipUpdate {
  tenant_id?: string;
  property_id?: string;
  room?: string;
  billing_month?: string;
  expected_amount?: number;
  method?: SlipMethod;
  paid_amount?: number;
  payer_name?: string;
  ref_code?: string;
  slip_verification?: string;
  status?: SlipStatus;
  ai_analysis?: Record<string, any>;
  chat_history?: any[];
  tawi_status?: string;
  tawi_note?: string;
}