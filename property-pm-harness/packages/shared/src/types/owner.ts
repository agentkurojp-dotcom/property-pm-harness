export interface Owner {
  id: string;
  user_id?: string;
  name: string;
  type: "individual" | "corporation";
  country: string;
  contact?: string;
  phone?: string;
  line?: string;
  tax_id?: string;
  payment_method?: string;
  wht_required: boolean;
  note?: string;
  created_at: string;
  updated_at: string;
}

export interface OwnerInsert {
  id?: string;
  user_id?: string;
  name: string;
  type?: "individual" | "corporation";
  country?: string;
  contact?: string;
  phone?: string;
  line?: string;
  tax_id?: string;
  payment_method?: string;
  wht_required?: boolean;
  note?: string;
}

export interface OwnerUpdate {
  user_id?: string;
  name?: string;
  type?: "individual" | "corporation";
  country?: string;
  contact?: string;
  phone?: string;
  line?: string;
  tax_id?: string;
  payment_method?: string;
  wht_required?: boolean;
  note?: string;
}