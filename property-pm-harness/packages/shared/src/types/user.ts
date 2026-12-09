export interface User {
  id: string;
  email: string;
  name: string;
  role: "admin" | "manager" | "staff" | "viewer";
  area?: string;
  lang: string;
  avatar_url?: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserInsert {
  id?: string;
  email: string;
  name: string;
  role?: "admin" | "manager" | "staff" | "viewer";
  area?: string;
  lang?: string;
  avatar_url?: string;
  active?: boolean;
}

export interface UserUpdate {
  email?: string;
  name?: string;
  role?: "admin" | "manager" | "staff" | "viewer";
  area?: string;
  lang?: string;
  avatar_url?: string;
  active?: boolean;
}