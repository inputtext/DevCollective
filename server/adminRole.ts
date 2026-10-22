/**
 * Keep the persisted admin role aligned with the verified Clerk email allowlist.
 * Historical admin roles are demoted on the next authenticated profile sync if
 * their identity is no longer allowlisted; all other role transitions remain
 * owned by the separate faculty/mentor approval flows.
 */
export function synchronizedAdminRole(currentRole: string, isAllowlistedAdmin: boolean): string {
  if (isAllowlistedAdmin) return 'admin';
  if (currentRole === 'admin') return 'student';
  return currentRole;
}
