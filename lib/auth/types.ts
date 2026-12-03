export type UserRole = "user" | "admin";

export type Profile = {
  id: string;
  user_id: string;
  email: string | null;
  display_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
};
