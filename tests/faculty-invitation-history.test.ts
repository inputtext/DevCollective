import test from 'node:test';
import assert from 'node:assert/strict';
import { invitationHistoryStatuses, invitationHistoryConfirmation, parseInvitationHistoryPurge } from '../server/facultyInvitationHistory';

test('revoked cleanup only targets revoked invitation rows', () => {
  assert.deepEqual(invitationHistoryStatuses('revoked'), ['revoked']);
  assert.equal(invitationHistoryConfirmation('revoked'), 'DELETE REVOKED');
});

test('completed cleanup preserves active pending invitations', () => {
  assert.deepEqual(invitationHistoryStatuses('completed'), ['revoked', 'expired', 'accepted']);
  assert.equal(invitationHistoryStatuses('completed').includes('pending'), false);
  assert.equal(invitationHistoryConfirmation('completed'), 'DELETE COMPLETED');
});

test('history deletion requires a matching typed confirmation and recognized scope', () => {
  assert.equal(parseInvitationHistoryPurge({ scope: 'revoked', confirmation: 'DELETE REVOKED' }), 'revoked');
  assert.equal(parseInvitationHistoryPurge({ scope: 'completed', confirmation: 'DELETE COMPLETED' }), 'completed');
  for (const malformed of [
    null, undefined, {}, [], {scope: 'pending', confirmation:'DELETE COMPLETED'},
    { scope:'all', confirmation:'DELETE COMPLETED' },
    { scope:'revoked', confirmation:'DELETE COMPLETED' },
    { scope:'completed', confirmation:'DELETE REVOKED' },
    { scope:'completed', confirmation:'delete completed' },
    { scope:'completed', confirmation: null },
  ]) assert.equal(parseInvitationHistoryPurge(malformed), null);
});
