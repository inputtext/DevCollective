/**
 * Faculty access has two separate approval stages.
 * Pending INVITATIONS can be resent/revoked, but never approved by an admin.
 * Only a faculty PROFILE submitted from a verified invited account can be approved.
 * This module controls presentation only: the API enforces authorization.
 */
export type FacultyInviteStatus = 'pending' | 'accepted' | 'revoked' | 'expired';
export type FacultyApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export const inviteStatusLabel = (status: string): string => ({
  pending: 'Awaiting recipient',
  accepted: 'Registration submitted',
  revoked: 'Revoked',
  expired: 'Expired',
} as Record<string, string>)[status] || status;

export const facultyDecisionsFor = (status: string): Array<'approve' | 'reject' | 'suspend' | 'reinstate'> =>
  status === 'pending' ? ['approve', 'reject']
    : status === 'approved' ? ['suspend']
    : status === 'suspended' ? ['reinstate']
    : [];

export const invitationCanBeResent = (status: string) => status === 'pending';
