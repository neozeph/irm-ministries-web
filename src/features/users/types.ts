export const accountStates = ["active", "inactive", "deactivated", "pending", "provider_accepted", "accepted", "cancelled", "expired", "failed", "reconciliation"] as const;
export type AccountState = typeof accountStates[number];
export interface AdminAccount {
  id: string;
  username: string | null;
  is_system_operator?: boolean;
  can_delete?: boolean;
  is_active: boolean;
  state: AccountState;
  invitation_id: string | null;
  invitation_revision: string | null;
  last_operation?: "pending" | "succeeded" | "failed" | "reconciliation" | null;
  created_at: string;
  updated_at: string;
}
export interface AccountPage { rows: AdminAccount[]; total: number; page: number; operator: boolean }
export interface AccountFilters { search: string; status: string; page: number }
export interface AccountCommand {
  id: string;
  command: "invite" | "reissue" | "renew" | "resend" | "cancel" | "activate" | "deactivate" | "delete";
  target?: string;
  revision?: string;
  email?: string;
  reason?: string;
  confirmation?: string;
}
export interface UsersRepository {
  list(filters: AccountFilters): Promise<AccountPage>;
  command(command: AccountCommand): Promise<"succeeded" | "failed" | "reconciliation">;
}
