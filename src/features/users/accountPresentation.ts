import type { AdminAccount } from './types';

export const visibleAccountStatuses = ['Active', 'Inactive', 'Invited'] as const;
export function accountStatus(account: AdminAccount): typeof visibleAccountStatuses[number] {
  if (account.is_active) return 'Active';
  return ['pending', 'provider_accepted', 'accepted'].includes(account.state) ? 'Invited' : 'Inactive';
}

export const accountRole = (a: { is_system_operator?: boolean }) => a.is_system_operator === true ? "System Operator" : a.is_system_operator === false ? "Administrator" : "Role unavailable";
