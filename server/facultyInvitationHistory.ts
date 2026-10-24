/**
 * Cleanup applies to invitation HISTORY only. Pending invitations are live
 * authorization tokens and must never be deleted by the history endpoint.
 */
export type InvitationHistoryScope = 'revoked' | 'completed';

export const invitationHistoryStatuses = (scope: InvitationHistoryScope): readonly string[] =>
  scope === 'revoked' ? ['revoked'] : ['revoked', 'expired', 'accepted'];

export const invitationHistoryConfirmation = (scope: InvitationHistoryScope): string =>
  scope === 'revoked' ? 'DELETE REVOKED' : 'DELETE COMPLETED';

export function parseInvitationHistoryPurge(input: unknown): InvitationHistoryScope | null {
  if (!input || typeof input !== 'object') return null;
  const data = input as Record<string, unknown>;
  if (data.scope !== 'revoked' && data.scope !== 'completed') return null;
  return data.confirmation === invitationHistoryConfirmation(data.scope) ? data.scope : null;
}
