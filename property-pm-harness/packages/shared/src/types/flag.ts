export type FlagType = "maintenance" | "complaint" | "inquiry" | "payment" | "contract" | "inspection" | "other";
export type FlagStatus = "open" | "in_progress" | "waiting" | "resolved" | "closed";
export type FlagPriority = "low" | "normal" | "high" | "urgent";
export type FlagSource = "line" | "email" | "phone" | "portal" | "walk_in" | "system";

export interface Flag {
  id: string;
  type: FlagType;
  title: string;
  property_id?: string;
  room?: string;
  tenant_id?: string;
  vendor_id?: string;
  assignee_id?: string;
  status: FlagStatus;
  priority: FlagPriority;
  timestamp: string;
  source: FlagSource;
  note?: string;
  created_at: string;
  updated_at: string;
}

export interface FlagInsert {
  id?: string;
  type: FlagType;
  title: string;
  property_id?: string;
  room?: string;
  tenant_id?: string;
  vendor_id?: string;
  assignee_id?: string;
  status?: FlagStatus;
  priority?: FlagPriority;
  timestamp?: string;
  source?: FlagSource;
  note?: string;
}

export interface FlagUpdate {
  type?: FlagType;
  title?: string;
  property_id?: string;
  room?: string;
  tenant_id?: string;
  vendor_id?: string;
  assignee_id?: string;
  status?: FlagStatus;
  priority?: FlagPriority;
  timestamp?: string;
  source?: FlagSource;
  note?: string;
}